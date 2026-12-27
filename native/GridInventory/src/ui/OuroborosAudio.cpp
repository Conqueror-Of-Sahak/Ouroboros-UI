// CommonLib publishes Windows 7 as its minimum. This translation unit uses
// the user's Windows 10/11 XAudio2.9 SDK API and deliberately skips the shared
// PCH, so the platform version is set before any Windows header is parsed.
#ifdef WINVER
#undef WINVER
#endif
#ifdef _WIN32_WINNT
#undef _WIN32_WINNT
#endif
#define WINVER 0x0A00
#define _WIN32_WINNT 0x0A00
#include "PCH.h"
#include "OuroborosAudio.h"
#include "OuroborosAudioRules.h"
#include <RE/B/BSMusicManager.h>
#include <RE/B/BSIMusicType.h>
#include <xaudio2.h>
#include <objbase.h>
#include <algorithm>
#include <array>
#include <atomic>
#include <deque>
#include <cstring>
#include <filesystem>
#include <fstream>
#include <memory>
#include <mutex>
#include <thread>
#include <unordered_map>
#include <vector>

namespace FUI::OuroborosAudio {
namespace {
constexpr auto Ini = ".\\Data\\SKSE\\Plugins\\OuroborosButtonSounds.ini";
constexpr auto DefaultClick = "Sound/FX/OuroborosUI/Buttons/default.wav";
constexpr auto LoadCue = "Sound/FX/OuroborosUI/Events/load_save.wav";
constexpr auto TitleMusic = "Music/OuroborosUI/title_screen.wav";
constexpr auto MenuMusic = TitleMusic;
constexpr std::size_t MaxCache = 96 * 1024 * 1024;
struct Sound { std::vector<std::uint8_t> bytes; OuroborosAudioRules::Wave wave; };
enum class Kind { Click, Load, Quest, StartMusic };
struct Command { Kind kind; std::string cue; std::uint64_t epoch{}; };
struct Channel {
    IXAudio2SourceVoice* voice{};
    std::shared_ptr<Sound> sound;
    void Clear() {
        // DestroyVoice waits for the audio engine to finish using this buffer.
        // This is worker-only, never a game/render or XAudio callback thread.
        if (voice) { voice->DestroyVoice(); voice = nullptr; }
        sound.reset();
    }
};
struct Service;
struct MusicCallback final : IXAudio2VoiceCallback {
    explicit MusicCallback(Service* s) : owner(s) {}
    Service* owner;
    void STDMETHODCALLTYPE OnVoiceProcessingPassStart(UINT32) override {}
    void STDMETHODCALLTYPE OnVoiceProcessingPassEnd() override {}
    void STDMETHODCALLTYPE OnStreamEnd() override {}
    void STDMETHODCALLTYPE OnBufferStart(void*) override {}
    void STDMETHODCALLTYPE OnLoopEnd(void*) override {}
    void STDMETHODCALLTYPE OnBufferEnd(void* context) override;
    void STDMETHODCALLTYPE OnVoiceError(void* context, HRESULT) override;
};
struct Service {
    std::mutex mutex;
    HANDLE wake{CreateEventW(nullptr,FALSE,TRUE,nullptr)};
    OuroborosAudioRules::Transport state;
    OuroborosAudioRules::ClickGate clicks;
    std::deque<Command> commands;
    bool dirty{true};
    std::atomic<bool> initialized{false}, usable{false}, failed{false};
    std::atomic<std::uint64_t> ended{0}, voiceError{0};
    OuroborosAudioRules::TitleClock titleClock;
    std::uint64_t clockEpoch{};
    std::atomic<bool> clickEnabled{false};
    bool loadEnabled{}, musicEnabled{}, loop{}, logMissing{}, titleEnabled{}, titleLoop{}, questEnabled{};
    float clickVolume{}, loadVolume{}, musicVolume{}, titleVolume{}, questVolume{};
    // Published before usable=true; immutable afterwards, safe for UI lookup.
    std::unordered_map<std::string,std::string> questFiles;
    // Everything below is worker-owned except pausedVanilla (game task only).
    IXAudio2* engine{};
    IXAudio2MasteringVoice* master{};
    std::array<Channel,4> clickVoices;
    std::array<Channel,4> questVoices;
    std::size_t nextQuest{};
    std::size_t nextClick{}, cacheBytes{};
    Channel loadVoice, musicVoice;
    MusicCallback musicCallback{this};
    std::unordered_map<std::string,std::shared_ptr<Sound>> cache;
    std::uint64_t musicEpoch{}, attemptedEpoch{};
    std::uint32_t musicOffset{};
    bool musicStarted{};
    RE::BSIMusicType* pausedVanilla{};

    OuroborosAudioRules::Transport Snapshot() {
        std::lock_guard lock(mutex); return state;
    }
    void PublishClock(std::uint64_t epoch, OuroborosAudioRules::TitleClock value) {
        std::lock_guard lock(mutex);
        if (state.Current(epoch) && state.title) { titleClock = value; clockEpoch = epoch; }
    }
    void PollClock() {
        if (!musicEpoch || !musicStarted || !musicVoice.voice || !musicVoice.sound) return;
        const auto s = Snapshot();
        if (!s.title || !s.Current(musicEpoch)) return;
        XAUDIO2_VOICE_STATE cursor{};
        musicVoice.voice->GetState(&cursor); // Include SamplesPlayed: the soundtrack owns visual time.
        PublishClock(musicEpoch,OuroborosAudioRules::SampleClock(musicVoice.sound->wave,
            musicOffset,cursor.SamplesPlayed,cursor.BuffersQueued == 0));
    }
    // Auto-reset event avoids the lost-wakeup race of notifying a condition
    // variable from a lock-free XAudio callback. No engine callback takes mutex.
    void Signal() { if (wake) SetEvent(wake); }
    void RestoreVanilla() {
        if (Snapshot().loading) return; // Do not resume the old title during a save load.
        auto* manager = RE::BSMusicManager::GetSingleton();
        // Never dereference a retained type unless the current manager still owns it.
        if (pausedVanilla && manager && manager->current == pausedVanilla &&
            manager->current->typeStatus.any(RE::BSIMusicType::MUSIC_STATUS::kPaused))
            manager->current->DoPlay();
        pausedVanilla = nullptr;
    }
    void QueueRestore() {
        if (auto* tasks = SKSE::GetTaskInterface()) tasks->AddTask([this] {
            // A newer ready menu owns the pause now; a stale stop cannot undo it.
            if (!Snapshot().WantsMusic()) RestoreVanilla();
        });
    }
    void RestoreFailedMusic(std::uint64_t epoch) {
        if (auto* tasks = SKSE::GetTaskInterface()) tasks->AddTask([this,epoch] {
            const auto s = Snapshot();
            if (s.generation == epoch || !s.WantsMusic()) RestoreVanilla();
        });
    }
    void PauseThenStart(std::uint64_t epoch) {
        if (auto* tasks = SKSE::GetTaskInterface()) tasks->AddTask([this,epoch] {
            auto* ui = RE::UI::GetSingleton();
            if (!Snapshot().Current(epoch) || !ui || !ui->IsMenuOpen("Main Menu")) return;
            auto* manager = RE::BSMusicManager::GetSingleton();
            if (manager && manager->current && manager->current->typeStatus.any(RE::BSIMusicType::MUSIC_STATUS::kPlaying)) {
                pausedVanilla = manager->current;
                manager->current->DoPause();
            }
            bool queued = false;
            {
                std::lock_guard lock(mutex);
                if (state.Current(epoch)) { commands.push_front({Kind::StartMusic,{},epoch}); queued = true; }
            }
            if (queued) Signal(); else RestoreVanilla();
        });
    }
    std::shared_ptr<Sound> Read(const std::string& relative) {
        if (const auto found = cache.find(relative); found != cache.end()) return found->second;
        if (cache.size() >= 128) return {}; // Bound even missing user-defined cue keys.
        const auto path = std::filesystem::path(L"Data") / relative;
        std::error_code error;
        const auto size = std::filesystem::file_size(path,error);
        std::shared_ptr<Sound> result;
        if (!error && size >= 44 && size <= OuroborosAudioRules::MaxWaveBytes && size <= MaxCache - cacheBytes) {
            auto candidate = std::make_shared<Sound>();
            candidate->bytes.resize(static_cast<std::size_t>(size));
            std::ifstream input(path,std::ios::binary);
            if (input.read(reinterpret_cast<char*>(candidate->bytes.data()),static_cast<std::streamsize>(size))) {
                if (auto wave = OuroborosAudioRules::ParseWave(candidate->bytes)) {
                    candidate->wave = *wave; result = std::move(candidate); cacheBytes += size;
                } else SKSE::log::warn("[OuroborosAudio] Invalid PCM WAV: {}",relative);
            }
        }
        if (!result && logMissing) SKSE::log::info("[OuroborosAudio] Unavailable: {}",relative);
        cache.emplace(relative,result); return result;
    }
    bool Prepare(Channel& channel, const std::shared_ptr<Sound>& sound, float volume, bool repeat = false, std::uint64_t epoch = 0, std::uint32_t begin = 0) {
        channel.Clear();
        if (!engine || !sound) return false;
        WAVEFORMATEX format{};
        format.wFormatTag = WAVE_FORMAT_PCM; format.nChannels = sound->wave.channels;
        format.nSamplesPerSec = sound->wave.sampleRate; format.wBitsPerSample = 16;
        format.nBlockAlign = sound->wave.blockAlign; format.nAvgBytesPerSec = format.nSamplesPerSec * format.nBlockAlign;
        if (FAILED(engine->CreateSourceVoice(&channel.voice,&format,0,2.0f,epoch ? &musicCallback : nullptr))) return false;
        channel.sound = sound; // Kept alive until DestroyVoice, including interrupted playback.
        XAUDIO2_BUFFER buffer{};
        buffer.AudioBytes = sound->wave.bytes; buffer.pAudioData = sound->bytes.data() + sound->wave.offset;
        buffer.Flags = XAUDIO2_END_OF_STREAM;
        buffer.PlayBegin = begin;
        buffer.PlayLength = sound->wave.bytes / sound->wave.blockAlign - begin;
        buffer.pContext = reinterpret_cast<void*>(static_cast<std::uintptr_t>(epoch));
        if (repeat) { buffer.LoopCount = XAUDIO2_LOOP_INFINITE; buffer.LoopBegin = begin; buffer.LoopLength = buffer.PlayLength; }
        if (FAILED(channel.voice->SetVolume(volume)) || FAILED(channel.voice->SubmitSourceBuffer(&buffer))) {
            channel.Clear(); return false;
        }
        return true;
    }
    void OneShot(Channel& channel, const std::shared_ptr<Sound>& sound, float volume) {
        if (Prepare(channel,sound,volume) && FAILED(channel.voice->Start())) channel.Clear();
    }
    void PrecacheQuests() {
        if (!questEnabled) return;
        std::unordered_map<std::string,std::string> files;
        for (const auto& entry : OuroborosAudioRules::QuestAliases)
            files.emplace(OuroborosAudioRules::QuestKey(entry.soundID),entry.file);
        std::array<char,16384> entries{};
        const auto length = GetPrivateProfileSectionA("QuestSoundFiles",entries.data(),static_cast<DWORD>(entries.size()),Ini);
        if (length < entries.size()-2) {
            for (const char* p=entries.data();*p;p+=std::strlen(p)+1) {
                const std::string_view line(p); const auto equals=line.find('=');
                if (equals==std::string_view::npos) continue;
                auto id=OuroborosAudioRules::QuestKey(line.substr(0,equals));
                auto file=OuroborosAudioRules::QuestKey(line.substr(equals+1));
                if (!id.empty() && (files.contains(id) || files.size()<32)) files[id]=std::move(file);
            }
        } else SKSE::log::warn("[OuroborosAudio] QuestSoundFiles section too large; using defaults");
        Channel probe;
        for (const auto& [id,file] : files) {
            if (file.empty()) continue;
            const auto path="Sound/FX/OuroborosUI/Quests/"+file+".wav";
            // Validate both the bytes and voice format before silencing vanilla.
            if (Prepare(probe,Read(path),questVolume)) questFiles.emplace(id,path);
            probe.Clear();
        }
        SKSE::log::info("[OuroborosAudio] {} quest sound overrides ready",questFiles.size());
    }
    void Run() {
        const auto com = CoInitializeEx(nullptr,COINIT_MULTITHREADED);
        struct COMScope { HRESULT status; ~COMScope() { if (SUCCEEDED(status)) CoUninitialize(); } } scope{com};
        if (!wake || FAILED(com) || FAILED(XAudio2Create(&engine,0,XAUDIO2_DEFAULT_PROCESSOR)) ||
            FAILED(engine->CreateMasteringVoice(&master))) {
            SKSE::log::warn("[OuroborosAudio] XAudio2 unavailable; vanilla audio remains active");
            if (engine) { engine->Release(); engine = nullptr; }
            failed.store(true); return;
        }
        // Decode once, off the UI thread. No compressed codec dependencies in game.
        if (clickEnabled) Read(DefaultClick);
        if (loadEnabled) Read(LoadCue);
        if (musicEnabled) Read(MenuMusic);
        if (titleEnabled) Read(TitleMusic);
        PrecacheQuests();
        usable.store(true);
        SKSE::log::info("[OuroborosAudio] Ready: independent click, load and main-menu channels");
        bool previouslyTitle=false;
        for (;;) {
            Command command{}; bool hasCommand = false, hasWork = false;
            OuroborosAudioRules::Transport snapshot;
            {
                std::lock_guard lock(mutex);
                hasWork = dirty || !commands.empty() || ended.load() != 0;
                dirty = false; snapshot = state;
                if (!commands.empty()) { command = std::move(commands.front()); commands.pop_front(); hasCommand = true; }
            }
            if(previouslyTitle&&!snapshot.title&&snapshot.WantsMusic()&&!musicEpoch)attemptedEpoch=0;
            previouslyTitle=snapshot.title;
            PollClock();
            if (!hasWork) { WaitForSingleObject(wake,snapshot.title && musicEpoch ? 16 : INFINITE); continue; }
            if (musicEpoch && !snapshot.Current(musicEpoch)) {
                musicVoice.Clear(); musicEpoch = 0; musicStarted = false; QueueRestore();
            }
            const auto completed = ended.exchange(0);
            if (completed && completed == musicEpoch) {
                const bool error = voiceError.exchange(0) == completed;
                if (snapshot.title && musicVoice.sound) PublishClock(completed,error ? OuroborosAudioRules::TitleClock{} :
                    OuroborosAudioRules::SampleClock(musicVoice.sound->wave,0,0,true));
                musicVoice.Clear(); musicEpoch = 0; musicStarted = false;
                // A normal one-shot title ending stays quiet until the user enters the menu.
                if (!error && !snapshot.title && snapshot.WantsMusic() && musicEnabled && loop) attemptedEpoch=0;
                else if (error || !snapshot.title) RestoreFailedMusic(completed);
            }
            if (snapshot.WantsMusic() && attemptedEpoch != snapshot.generation) {
                attemptedEpoch = snapshot.generation;
                const bool enabled = snapshot.title ? titleEnabled : musicEnabled;
                const auto sound = enabled ? Read(snapshot.title ? TitleMusic : MenuMusic) : nullptr;
                musicOffset = sound && snapshot.title ? OuroborosAudioRules::StartFrame(sound->wave,snapshot.titleSeekMs) : 0;
                musicStarted = false;
                if (enabled && Prepare(musicVoice,sound,snapshot.title ? titleVolume : musicVolume,
                    snapshot.title ? titleLoop : loop,snapshot.generation,musicOffset)) {
                    musicEpoch = snapshot.generation; PauseThenStart(musicEpoch);
                } else { PublishClock(snapshot.generation,{}); RestoreFailedMusic(snapshot.generation); }
            }
            if (!hasCommand) continue;
            if (command.kind == Kind::StartMusic) {
                if (musicEpoch == command.epoch && Snapshot().Current(command.epoch) && musicVoice.voice) {
                    if (FAILED(musicVoice.voice->Start())) {
                        musicVoice.Clear(); musicEpoch = 0; musicStarted = false;
                        PublishClock(command.epoch,{}); RestoreFailedMusic(command.epoch);
                    } else { musicStarted = true; PollClock();
                        SKSE::log::info("[OuroborosAudio] {} music started",Snapshot().title ? "Title screen" : "Main menu"); }

                }
            } else if (command.kind == Kind::Load) {
                // Already accepted once at kPreLoadGame. A very fast load must
                // not suppress the cue merely because kPostLoadGame arrived.
                if (loadEnabled) { OneShot(loadVoice,Read(LoadCue),loadVolume); SKSE::log::info("[OuroborosAudio] Save loading: Kold Glas"); }
            } else if (command.kind == Kind::Quest) {
                OneShot(questVoices[nextQuest++ % questVoices.size()],Read(command.cue),questVolume);
            } else if (clickEnabled) {
                auto sound = Read("Sound/FX/OuroborosUI/Buttons/" + command.cue + ".wav");
                if (!sound) sound = Read(DefaultClick);
                OneShot(clickVoices[nextClick++ % clickVoices.size()],sound,clickVolume);
            }
        }
    }
};
void MusicCallback::OnBufferEnd(void* context) {
    owner->ended.store(static_cast<std::uint64_t>(reinterpret_cast<std::uintptr_t>(context))); owner->Signal();
}
void MusicCallback::OnVoiceError(void* context, HRESULT) {
    owner->voiceError.store(static_cast<std::uint64_t>(reinterpret_cast<std::uintptr_t>(context)));
    OnBufferEnd(context);
}
Service& Audio() {
    // SKSE plugins live for the process. No static thread destructor or joining
    // from DllMain (loader-lock deadlock); the OS tears down this idle worker.
    static auto* service = new Service(); return *service;
}
float Volume(const char* section) {
    return static_cast<float>((std::clamp)(static_cast<int>(GetPrivateProfileIntA(section,"VolumePercent",100,Ini)),0,100)) / 100.0f;
}
}
void Initialize() {
    auto& a = Audio();
    if (a.initialized.exchange(true)) return;
    a.clickEnabled = GetPrivateProfileIntA("Sounds","Enabled",0,Ini) != 0;
    a.loadEnabled = GetPrivateProfileIntA("Loading","Enabled",1,Ini) != 0;
    a.musicEnabled = GetPrivateProfileIntA("Music","Enabled",1,Ini) != 0;
    a.titleEnabled = GetPrivateProfileIntA("TitleScreenMusic","Enabled",1,Ini) != 0;
    a.titleLoop = GetPrivateProfileIntA("TitleScreenMusic","Loop",0,Ini) != 0;
    a.titleVolume = Volume("TitleScreenMusic");
    a.questEnabled = GetPrivateProfileIntA("Quests","Enabled",1,Ini) != 0;
    a.questVolume = Volume("Quests");
    a.loop = GetPrivateProfileIntA("Music","Loop",1,Ini) != 0;
    a.logMissing = GetPrivateProfileIntA("Sounds","LogMissing",0,Ini) != 0;
    a.clickVolume = Volume("Sounds"); a.loadVolume = Volume("Loading"); a.musicVolume = Volume("Music");
    try { std::thread([&a] {
        try { a.Run(); }
        catch (const std::exception& e) {
            a.usable.store(false); a.failed.store(true);
            for (auto& voice : a.clickVoices) voice.Clear();
            for (auto& voice : a.questVoices) voice.Clear();
            a.loadVoice.Clear(); a.musicVoice.Clear();
            if (a.master) { a.master->DestroyVoice(); a.master = nullptr; }
            if (a.engine) { a.engine->Release(); a.engine = nullptr; }
            a.RestoreFailedMusic(a.Snapshot().generation);
            SKSE::log::warn("[OuroborosAudio] Playback disabled after worker error: {}",e.what());
        }
    }).detach(); }
    catch (const std::exception& e) { a.failed.store(true); SKSE::log::warn("[OuroborosAudio] Worker unavailable: {}",e.what()); }
}
void MainMenu(bool opening) {
    auto& a = Audio(); { std::lock_guard lock(a.mutex); if (a.state.Open(opening)) a.dirty = true; } a.Signal();
}
void PreLoadGame() {
    auto& a = Audio();
    { std::lock_guard lock(a.mutex);
      if (!a.state.BeginLoad()) return;
      a.commands.clear(); a.commands.push_back({Kind::Load,{},{}}); a.dirty = true; }
    a.Signal();
}
void PostLoadGame(bool success) {
    auto* ui = RE::UI::GetSingleton();
    auto& a = Audio();
    { std::lock_guard lock(a.mutex); a.state.EndLoad(success,ui && ui->IsMenuOpen("Main Menu")); a.dirty = true; }
    a.QueueRestore(); a.Signal();
}
void NewGame() {
    auto& a = Audio(); { std::lock_guard lock(a.mutex); a.state.NewGame(); a.commands.clear(); a.dirty = true; }
    a.QueueRestore(); a.Signal();
}
bool Click(const char* cue) {
    if (!cue) return false;
    const std::string_view key(cue,strnlen_s(cue,97));
    auto& a = Audio();
    if (!OuroborosAudioRules::ValidCue(key)) return false;
    if (!a.clickEnabled.load()) return true; // Muted is handled: suppress legacy fallback clicks.
    if (!a.usable.load()) return false;
    { std::lock_guard lock(a.mutex);
      // A duplicate was already handled. Report success so legacy Sfx wrappers
      // do not add a vanilla fallback on top of the accepted custom click.
      if (a.commands.size() >= 32 || !a.clicks.Accept(key,GetTickCount64())) return true;
      a.commands.push_back({Kind::Click,std::string(key),{}}); }
    a.Signal(); return true;
}
bool Quest(const char* soundID) {
    if (!soundID) return false;
    auto& a=Audio();
    if (!a.usable.load() || !a.questEnabled) return false;
    const auto key=OuroborosAudioRules::QuestKey(std::string_view(soundID,strnlen_s(soundID,97)));
    const auto found=a.questFiles.find(key);
    if (found==a.questFiles.end()) return false;
    { std::lock_guard lock(a.mutex);
      if (a.state.loading || a.commands.size()>=32) return false;
      a.commands.push_back({Kind::Quest,found->second,{}}); }
    a.Signal();return true;
}
bool TitleScreen(bool active) {
    auto& a = Audio();
    if (!a.initialized.load()) return false;
    { std::lock_guard lock(a.mutex);
      if (!a.state.mainOpen || a.state.loading) return false;
      if (!active && a.musicEnabled && a.state.ContinueTitleInMenu()) a.dirty=true;
      else if (a.state.Title(active)) a.dirty = true; }
    a.Signal(); return true;
}
OuroborosAudioRules::TitleClock ReadTitleClock() {
    auto& a = Audio();
    std::lock_guard lock(a.mutex);
    if (!a.initialized.load() || a.failed.load() || !a.titleEnabled || !a.state.title || !a.state.WantsMusic()) return {};
    if (a.clockEpoch != a.state.generation) return {OuroborosAudioRules::Waiting,a.state.titleSeekMs,0};
    return a.titleClock;
}
bool SeekTitle(std::uint32_t ms) {
    auto& a = Audio();
    if (!a.usable.load() || !a.titleEnabled) return false;
    { std::lock_guard lock(a.mutex);
      if (a.clockEpoch == a.state.generation && a.titleClock.status == OuroborosAudioRules::Unavailable) return false;
      if (!a.state.SeekTitle(ms)) return false;
      a.dirty = true; }
    a.Signal(); return true;
}
bool Ready() {
    auto& a = Audio();
    if (!a.initialized.load()) return false;
    { std::lock_guard lock(a.mutex);
      if (!a.state.mainOpen || a.state.loading || a.state.title) return false;
      if (a.state.Ready()) a.dirty = true; }
    a.Signal(); return true;
}
}
// Both native DLLs and Scaleform route to this one owner, so no duplicate
// mixer instances or process-global PlaySound stream can interrupt the music.
extern "C" __declspec(dllexport) BOOL WINAPI OuroborosUI_PlaySoundV1(const char* cue) {
    return FUI::OuroborosAudio::Click(cue) ? TRUE : FALSE;
}
extern "C" __declspec(dllexport) BOOL WINAPI OuroborosUI_QuestSoundV1(const char* soundID) {
    return FUI::OuroborosAudio::Quest(soundID) ? TRUE : FALSE;
}
extern "C" __declspec(dllexport) BOOL WINAPI OuroborosUI_MainMenuReadyV1() {
    return FUI::OuroborosAudio::Ready() ? TRUE : FALSE;
}

extern "C" __declspec(dllexport) BOOL WINAPI OuroborosUI_TitleScreenV1(BOOL active) {
    return FUI::OuroborosAudio::TitleScreen(active != FALSE) ? TRUE : FALSE;
}

extern "C" __declspec(dllexport) BOOL WINAPI OuroborosUI_TitleClockV1(FUI::OuroborosAudioRules::TitleClock* out, std::uint32_t bytes) {
    if (!out || bytes != sizeof(*out)) return FALSE;
    *out = FUI::OuroborosAudio::ReadTitleClock(); return TRUE;
}
extern "C" __declspec(dllexport) BOOL WINAPI OuroborosUI_SeekTitleV1(std::uint32_t ms) {
    return FUI::OuroborosAudio::SeekTitle(ms) ? TRUE : FALSE;
}

extern "C" __declspec(dllexport) BOOL WINAPI OuroborosUI_ButtonSoundsV1(int mode) {
    auto& service=FUI::OuroborosAudio::Audio();
    if(mode==0||mode==1){
        service.clickEnabled.store(mode==1);
        WritePrivateProfileStringA("Sounds","Enabled",mode?"1":"0",FUI::OuroborosAudio::Ini);
    }
    return service.clickEnabled.load()?TRUE:FALSE;
}
