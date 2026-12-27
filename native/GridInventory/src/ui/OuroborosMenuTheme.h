#pragma once
#include <RE/Skyrim.h>
#include <SKSE/SKSE.h>
#include <Windows.h>
#include <Xinput.h>
#include <algorithm>
#include <cctype>
#include <string>
#include <string_view>
// Also included by OuroborosDialogue, which has no GridInventory include root.
#include "OuroborosXPState.h"
#include "OuroborosThemeRules.h"
#include "OuroborosButtonAudio.h"
#include "OuroborosQuestTypes.h"
#include "OuroborosQuestNoticeView.h"
#include "OuroborosSurfaceSettings.h"
#include "OuroborosBookCoverSettings.h"
#include "OuroborosFogSettings.h"

namespace FUI::OuroborosMenuTheme {
inline auto& xpSnapshot = OuroborosXPState::playerXP;

inline void ResetXPSession(bool ready = false) {
    xpSnapshot.Reset(ready);
}

// Called only by the existing game-thread PlayerCharacter::Update hook.
// During ordinary travel the last pair is still this session's XP; during a
// save load ResetXPSession blocks publication until the new session is ready.
inline void CaptureXP(RE::PlayerCharacter* player, std::uint64_t generation) {
    if (!generation || generation != xpSnapshot.BeginCapture()) return;
    auto* ui = RE::UI::GetSingleton();
    if (!ui || ui->IsMenuOpen("Loading Menu") || ui->IsMenuOpen("Main Menu")) return;
    const auto* skills = player ? player->GetInfoRuntimeData().skills : nullptr;
    const auto* data = skills ? skills->data : nullptr;
    if (data) xpSnapshot.Publish(generation, data->xp, data->levelThreshold);
    else xpSnapshot.Publish(generation, -1, 0);
}

inline void CaptureXP(RE::PlayerCharacter* player) {
    CaptureXP(player, xpSnapshot.BeginCapture());
}

inline void QueueXPCapture() {
    const auto generation = xpSnapshot.BeginCapture();
    if (!generation) return;
    if (auto* tasks = SKSE::GetTaskInterface()) tasks->AddTask([generation] {
        // A menu-open request queued before a save transition must not read
        // or publish the next session's player under an old request.
        if (generation != xpSnapshot.BeginCapture()) return;
        CaptureXP(RE::PlayerCharacter::GetSingleton(), generation);
    });
}

class ReadXP final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        if (!args.retVal || !args.movie) return;
        // This UI callback never queries the player or retains movie handles.
        const auto totals = xpSnapshot.Read();
        args.movie->CreateObject(args.retVal);
        args.retVal->SetMember("valid", RE::GFxValue(totals.valid));
        if (totals.valid) {
            args.retVal->SetMember("current", RE::GFxValue(totals.current));
            args.retVal->SetMember("required", RE::GFxValue(totals.required));
        }
    }
};

inline void BindXPReader(RE::GFxMovieView* movie, RE::GFxValue& root) {
    // This header is also built into the independent Dialogue plugin.
    // Read once at movie attachment so both plugins honor the same game INI.
    char contact[16]{};
    GetPrivateProfileStringA("Lighting","ContactShadows","Soft",contact,sizeof(contact),
        ".\\Data\\SKSE\\Plugins\\OuroborosInventoryArt.ini");
    const int depth=_stricmp(contact,"Off")==0?0:_stricmp(contact,"Deep")==0?2:1;
    root.SetMember("__OuroborosContactDepth50",RE::GFxValue(double(depth)));
    root.SetMember("__OuroborosSurfaceAlpha",RE::GFxValue(double(OuroborosSurfaceSettings::Opacity()*100)));
    const auto& cover=OuroborosBookCoverSettings::Selected();
    root.SetMember("__OuroborosBookCoverTheme",RE::GFxValue(cover.id.data()));
    root.SetMember("__OuroborosBookCoverPath",RE::GFxValue(OuroborosBookCoverSettings::ImagePath()));
    root.SetMember("__OuroborosBookCoverBrightness",RE::GFxValue(double(OuroborosBookCoverStyles::Brightness*100)));
    root.SetMember("__OuroborosBookCoverVersion",RE::GFxValue(double(3)));
    root.SetMember("__OuroborosFogWhite",RE::GFxValue(false));
    RE::GFxValue reader;
    if (root.GetMember("__OuroborosReadXP", &reader) && !reader.IsUndefined()) return;
    auto* handler = new ReadXP();
    movie->CreateFunction(&reader, handler);
    handler->Release(); // The function owns its handler for this movie's life.
    root.SetMember("__OuroborosReadXP", reader);
}

class ReadQuestType final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        if(args.retVal)args.retVal->SetNumber(args.argCount && args.args && args.args[0].IsString()?
            OuroborosQuestTypes::Find(args.args[0].GetString()):0);
    }
};
inline void BindQuestTypes(RE::GFxMovieView* movie,RE::GFxValue& root) {
    OuroborosQuestTypes::Queue();
    RE::GFxValue reader;
    if(root.GetMember("__OuroborosQuestType",&reader)&&!reader.IsUndefined())return;
    auto* handler=new ReadQuestType();movie->CreateFunction(&reader,handler);handler->Release();
    root.SetMember("__OuroborosQuestType",reader);
}

class ButtonSound final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        bool played=false;
        if(args.argCount && args.args && args.args[0].IsString()) {
            const char* cue=args.args[0].GetString();
            if(cue)played=OuroborosButtonAudio::Play(cue);
        }
        if(args.retVal)args.retVal->SetBoolean(played);
    }
};
class ButtonSoundSetting final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        const int mode=args.argCount && args.args && args.args[0].IsBool()?(args.args[0].GetBool()?1:0):-1;
        const bool enabled=OuroborosButtonAudio::ButtonSounds(mode);
        if(args.retVal)args.retVal->SetBoolean(enabled);
    }
};
inline void BindButtonSound(RE::GFxMovieView* movie, RE::GFxValue& root) {
    RE::GFxValue callback;
    if(root.GetMember("__OuroborosButtonSound", &callback) && !callback.IsUndefined())return;
    auto* handler=new ButtonSound();movie->CreateFunction(&callback,handler);handler->Release();
    root.SetMember("__OuroborosButtonSound",callback);
    auto* settings=new ButtonSoundSetting();movie->CreateFunction(&callback,settings);settings->Release();
    root.SetMember("__OuroborosButtonSoundsSetting",callback);
}

class QuestSound final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        const bool played=args.argCount && args.args && args.args[0].IsString() &&
            OuroborosButtonAudio::QuestSound(args.args[0].GetString());
        if(args.retVal)args.retVal->SetBoolean(played);
    }
};
inline void BindQuestSound(RE::GFxMovieView* movie, RE::GFxValue& root) {
    RE::GFxValue callback;
    if(root.GetMember("__OuroborosQuestSound",&callback)&&!callback.IsUndefined())return;
    auto* handler=new QuestSound();movie->CreateFunction(&callback,handler);handler->Release();
    root.SetMember("__OuroborosQuestSound",callback);
}

class TitleScreen final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        const bool accepted=args.argCount && args.args && args.args[0].IsBool() &&
            OuroborosButtonAudio::TitleScreen(args.args[0].GetBool());
        if(args.retVal)args.retVal->SetBoolean(accepted);
    }
};
class ReadTitleClock final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        if(!args.retVal || !args.movie)return;
        const auto clock=OuroborosButtonAudio::ReadTitleClock();
        args.movie->CreateObject(args.retVal);
        args.retVal->SetMember("status",RE::GFxValue(double(clock.status)));
        args.retVal->SetMember("ms",RE::GFxValue(double(clock.ms)));
        args.retVal->SetMember("duration",RE::GFxValue(double(clock.duration)));
    }
};
class SeekTitle final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        bool accepted=false;
        if(args.argCount && args.args && args.args[0].IsNumber()) {
            const double ms=args.args[0].GetNumber();
            if(ms>=0 && ms<=4000000)accepted=OuroborosButtonAudio::SeekTitle(static_cast<std::uint32_t>(ms));
        }
        if(args.retVal)args.retVal->SetBoolean(accepted);
    }
};
// Title-only connection check. This never changes the menus' last-input
// device, cursor ownership or action bindings. Poll disconnected pads at 4 Hz.
class TitleGamepadConnected final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        static const auto query = []() -> decltype(&XInputGetState) {
            for (const auto* name : {L"xinput1_4.dll", L"xinput1_3.dll", L"xinput9_1_0.dll"}) {
                if (auto module = LoadLibraryExW(name, nullptr, LOAD_LIBRARY_SEARCH_SYSTEM32)) {
                    if (auto proc = GetProcAddress(module, "XInputGetState"))
                        return reinterpret_cast<decltype(&XInputGetState)>(proc);
                    FreeLibrary(module);
                }
            }
            return nullptr;
        }();
        static ULONGLONG next = 0;
        static bool connected = false;
        const auto now = GetTickCount64();
        if (now >= next) {
            next = now + 250;
            connected = false;
            if (query) for (DWORD i = 0; i < XUSER_MAX_COUNT; ++i) {
                XINPUT_STATE state{};
                if (query(i, &state) == ERROR_SUCCESS) { connected = true; break; }
            }
        }
        auto* input = RE::BSInputDeviceManager::GetSingleton();
        if (args.retVal) args.retVal->SetBoolean(connected && input && input->IsGamepadEnabled());
    }
};
inline void BindTitleScreen(RE::GFxMovieView* movie, RE::GFxValue& root) {
    RE::GFxValue callback;
    if(root.GetMember("__OuroborosTitleScreen",&callback)&&!callback.IsUndefined())return;
    auto* handler=new TitleScreen();movie->CreateFunction(&callback,handler);handler->Release();
    root.SetMember("__OuroborosTitleScreen",callback);
    auto* clock=new ReadTitleClock();movie->CreateFunction(&callback,clock);clock->Release();
    root.SetMember("__OuroborosReadTitleClock",callback);
    auto* seek=new SeekTitle();movie->CreateFunction(&callback,seek);seek->Release();
    root.SetMember("__OuroborosSeekTitle",callback);
    auto* pad=new TitleGamepadConnected();movie->CreateFunction(&callback,pad);pad->Release();
    root.SetMember("__OuroborosTitleGamepadConnected",callback);
}

class MainMenuReady final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        const bool accepted=OuroborosButtonAudio::MainMenuReady();
        if(args.retVal)args.retVal->SetBoolean(accepted);
    }
};
inline void BindMainMenuReady(RE::GFxMovieView* movie, RE::GFxValue& root) {
    RE::GFxValue callback;
    if(root.GetMember("__OuroborosMainMenuReady",&callback)&&!callback.IsUndefined())return;
    auto* handler=new MainMenuReady();movie->CreateFunction(&callback,handler);handler->Release();
    root.SetMember("__OuroborosMainMenuReady",callback);
}

class MenuDiagnostic final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        if (lines_ >= 64 || args.argCount < 1 || !args.args || !args.args[0].IsString()) return;
        const char* value = args.args[0].GetString();
        if (!value) return;
        // Bounded, single-line metadata from this movie only. Never log menu
        // labels, quest/save text, or run an additional UI traversal here.
        std::string line;
        for (std::size_t i = 0; i < 768 && value[i]; ++i) {
            const auto c = static_cast<unsigned char>(value[i]);
            line.push_back(c < 32 || c == 127 ? ' ' : static_cast<char>(c));
        }
        ++lines_;
        SKSE::log::info("Ouroboros menu diagnostic: {}", line);
    }
private:
    unsigned lines_{0};
};

inline void BindMenuDiagnostic(RE::GFxMovieView* movie, RE::GFxValue& root, const char* kind) {
    if (std::string_view(kind) != "quest_journal") return;
    static const bool enabled = GetPrivateProfileIntA("MenuTheme", "Diagnostics", 0,
        ".\\Data\\SKSE\\Plugins\\OuroborosUI.ini") != 0;
    if (!enabled) return;
    RE::GFxValue callback;
    if (root.GetMember("__OuroborosThemeDiagnostic", &callback) && !callback.IsUndefined()) return;
    auto* handler = new MenuDiagnostic();
    movie->CreateFunction(&callback, handler);
    handler->Release();
    root.SetMember("__OuroborosThemeDiagnostic", callback);
}

inline const char* MenuKind(std::string_view menu) {
    if (menu == "Journal Menu") return "quest_journal";
    if (menu == "MapMenu") return "mapmenu";
    if (menu == "HUD Menu") return "hudmenu";
    if (menu == "Dialogue Menu") return "dialoguemenu";
    if (menu == "Loading Menu") return "loadingmenu";
    if (menu == "Main Menu") return "startmenu";
    if (menu == "LevelUp Menu") return "levelupmenu";
    if (menu == "MessageBoxMenu") return "messagebox";
    if (menu == "Tutorial Menu") return "tutorialmenu";
    if (menu == "Quantity Menu") return "quantitymenu";
    if (menu == "TextEntry Menu") return "textentrymenu";
    return nullptr;
}

// This callback belongs to the current movie and stores no engine/movie
// pointer across frames. Hidden clips still receive onEnterFrame in AS2.
class FirstPaint final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        if(!args.movie)return;
        RE::GFxValue root,ready,start,gate,visible;
        if(!args.movie->GetVariable(&root,"_root") || !root.IsDisplayObject())return;
        if(!root.GetMember("__OuroborosGateStart",&start) || !start.IsNumber())return;
        RE::GFxValue kind;
        const bool journal=root.GetMember("__OuroborosMenuKind",&kind) && kind.IsString() && std::string_view(kind.GetString())=="quest_journal";
        const bool finished=root.GetMember(journal?"__OuroborosJournalReady":"__OuroborosThemeReady",&ready) && ready.IsNumber() && ready.GetNumber()>=44;
        if(!OuroborosThemeRules::ReleaseFirstPaint(finished,double(GetTickCount64())-start.GetNumber()))return;
        if(root.GetMember("__OuroborosGateVisible",&visible))root.SetMember("_visible",visible);
        else root.SetMember("_visible",RE::GFxValue(true));
        root.DeleteMember("__OuroborosGateStart");
        if(root.GetMember("__OuroborosFirstPaint",&gate))gate.DeleteMember("onEnterFrame");
        if(!finished) SKSE::log::warn("[Ouroboros theme] first-paint wait expired; native menu remains usable");
    }
};
inline void BeginFirstPaint(RE::GFxMovieView* movie,RE::GFxValue& root,const char* kind) {
    const auto role=std::string_view(kind);
    if(role!="quest_journal" && role!="loadingmenu" && role!="hudmenu" && role!="messagebox")return;
    // These movies contain UI only. Hold their first paint until component
    // masks are installed; never hide a game scene or main-menu wallpaper.
    RE::GFxValue existing,gate,visible;
    if(root.GetMember("__OuroborosFirstPaint",&existing) && existing.IsDisplayObject())return;
    int depth=31984;
    for(;depth<32000;++depth) {
        RE::GFxValue occupied,arg(depth);
        if(!root.Invoke("getInstanceAtDepth",&occupied,&arg,1) || !occupied.IsDisplayObject())break;
    }
    if(depth==32000 || !root.CreateEmptyMovieClip(&gate,"__OuroborosFirstPaint",depth))return;
    if(!root.GetMember("_visible",&visible))visible=RE::GFxValue(true);
    root.SetMember("__OuroborosGateVisible",visible);
    root.SetMember("__OuroborosGateStart",RE::GFxValue(double(GetTickCount64())));
    RE::GFxValue callback;auto* handler=new FirstPaint();
    movie->CreateFunction(&callback,handler);handler->Release();
    gate.SetMember("hitTestDisable",RE::GFxValue(true));
    gate.SetMember("onEnterFrame",callback);
    root.SetMember("_visible",RE::GFxValue(false));
}

// Hold just the foreground while the theme SWF loads. The original wallpaper,
// canopy illumination and mist keep rendering. AS2 adopts these saved states.
inline void TitleForeground(RE::GFxValue& root,bool hide) {
    RE::GFxValue menu;
    if(!root.GetMember("Menu_mc",&menu)||!menu.IsDisplayObject())menu=root;
    for(auto* parent : {&root,&menu})for(const char* name : {"MainList","MainListHolder","MainRowBackground_mc","Logo_mc","GameLogo_mc","VersionText","HVersionText","FooterRule_mc","FooterLowerRule_mc","__OuroborosMainCaption60"}) {
        RE::GFxValue node,visible,saved;
        if(!parent->GetMember(name,&node)||!node.IsDisplayObject())continue;
        if(hide){
            if(!node.GetMember("__OuroborosTitleVisible",&saved)||saved.IsUndefined()) {
                if(!node.GetMember("_visible",&visible))visible=RE::GFxValue(true);
                node.SetMember("__OuroborosTitleVisible",visible);
            }
            if(node.GetMember("_visible",&visible)&&visible.IsBool()&&visible.GetBool())node.SetMember("__OuroborosTitleVisible",visible);
            node.SetMember("_visible",RE::GFxValue(false));
        }else if(node.GetMember("__OuroborosTitleVisible",&saved)&&!saved.IsUndefined()) {
            node.SetMember("_visible",saved);node.DeleteMember("__OuroborosTitleVisible");
        }
    }
}
class TitleFirstPaint final : public RE::GFxFunctionHandler {
public:
    void Call(Params& args) override {
        if(!args.movie)return;
        RE::GFxValue root,gate,title,start;
        if(!args.movie->GetVariable(&root,"_root") || !root.IsDisplayObject())return;
        if(!root.GetMember("__OuroborosTitleFirstPaint",&gate))return;
        if(root.GetMember("__OuroborosTitle17",&title)&&title.IsDisplayObject()){
            gate.DeleteMember("onEnterFrame");return;
        }
        if(root.GetMember("__OuroborosTitleWait",&start)&&start.IsNumber()&&double(GetTickCount64())-start.GetNumber()>3000){
            TitleForeground(root,false);gate.DeleteMember("onEnterFrame");return;
        }
        TitleForeground(root,true);
    }
};
inline void BeginTitleFirstPaint(RE::GFxMovieView* movie,RE::GFxValue& root) {
    RE::GFxValue gate,title;
    if(root.GetMember("__OuroborosTitle17",&title)&&title.IsDisplayObject())return;
    if(root.GetMember("__OuroborosTitleFirstPaint",&gate)&&gate.IsDisplayObject())return;
    int depth=31968;
    for(;depth<31984;++depth){RE::GFxValue occupied,arg(depth);if(!root.Invoke("getInstanceAtDepth",&occupied,&arg,1)||!occupied.IsDisplayObject())break;}
    if(depth==31984||!root.CreateEmptyMovieClip(&gate,"__OuroborosTitleFirstPaint",depth))return;
    root.SetMember("__OuroborosTitleWait",RE::GFxValue(double(GetTickCount64())));
    RE::GFxValue callback;auto* handler=new TitleFirstPaint();movie->CreateFunction(&callback,handler);handler->Release();
    gate.SetMember("hitTestDisable",RE::GFxValue(true));gate.SetMember("onEnterFrame",callback);
    TitleForeground(root,true);
}

// UI thread only. Menu roles also identify replacements with a different URL.
inline bool Attach(RE::GFxMovieView* movie, const char* kind) {
    if (!movie || !kind) return false;
    static const bool enabled = GetPrivateProfileIntA("MenuTheme", "Enabled", 1,
        ".\\Data\\SKSE\\Plugins\\OuroborosUI.ini") != 0;
    if (!enabled) return true;
    RE::GFxValue root, clip;
    if (!movie->GetVariable(&root, "_root") || !root.IsDisplayObject()) return false;
    BeginFirstPaint(movie, root, kind);
    const auto role = std::string_view(kind);
    const bool menuFog = role == "quest_journal" || role == "messagebox";
    const int fogMs = menuFog ? OuroborosFogSettings::MenuDurationMs() : OuroborosFogSettings::DurationMs();
    root.SetMember("__OuroborosFogDurationMs", RE::GFxValue(double(fogMs)));
    BindXPReader(movie, root);
    if(role=="hudmenu"){BindQuestTypes(movie,root);BindQuestSound(movie,root);OuroborosQuestNotices::Bind(movie,root);}
    BindButtonSound(movie, root);
    if(role=="startmenu"){BindMainMenuReady(movie,root);BindTitleScreen(movie,root);BeginTitleFirstPaint(movie,root);}
    BindMenuDiagnostic(movie, root, kind);
    root.SetMember("__OuroborosMenuKind", RE::GFxValue(kind));
    if (root.GetMember("__OuroborosThemeDriver", &clip) && clip.IsDisplayObject()) {
        RE::GFxValue ready;
        if (root.GetMember("__OuroborosThemeReady", &ready) && ready.IsNumber() && ready.GetNumber() >= 44) return true;
        // Both plugins can see creation/open events before loadMovie finishes.
        // Do not restart an in-flight load and recreate the controller/skins.
        RE::GFxValue pending;
        if (root.GetMember("__OuroborosThemeLoading", &pending) && pending.IsBool() && pending.GetBool()) return true;
        root.SetMember("__OuroborosThemeLoading", RE::GFxValue(true));
        RE::GFxValue source("Ouroboros/ouroboros_theme.swf");
        const auto requested = clip.Invoke("loadMovie", nullptr, &source, 1);
        if (!requested) root.SetMember("__OuroborosThemeLoading", RE::GFxValue(false));
        return requested;
    }
    // Never displace another mod's display clip.
    int depth = 32000;
    for (; depth < 32016; ++depth) {
        RE::GFxValue occupied, argument(depth);
        if (!root.Invoke("getInstanceAtDepth", &occupied, &argument, 1) ||
            !occupied.IsDisplayObject()) break;
    }
    if (depth == 32016 || !root.CreateEmptyMovieClip(&clip, "__OuroborosThemeDriver", depth)) return false;
    clip.SetMember("hitTestDisable", RE::GFxValue(true));
    clip.SetMember("tabEnabled", RE::GFxValue(false));
    clip.SetMember("focusEnabled", RE::GFxValue(false));
    root.SetMember("__OuroborosThemeLoading", RE::GFxValue(true));
    RE::GFxValue source("Ouroboros/ouroboros_theme.swf");
    if (!clip.Invoke("loadMovie", nullptr, &source, 1)) {
        root.SetMember("__OuroborosThemeLoading", RE::GFxValue(false));
        root.DeleteMember("__OuroborosThemeDriver");
        SKSE::log::warn("Ouroboros Fix 44: could not request {} skin", kind);
        return false;
    }
    SKSE::log::info("Ouroboros Fix 44: requested {} skin", kind);
    return true;
}

inline bool Inject(RE::GFxMovieView* movie, RE::GFxValue*) {
    if (!movie) return true;
    RE::GFxValue url;
    if (!movie->GetVariable(&url, "_root._url") || !url.IsString()) return true;
    const auto file = OuroborosThemeRules::MovieName(url.GetString());
    if (file == "quest_journal" || file == "journalmenu" || file == "journal")
        Attach(movie, "quest_journal");
    else if (file == "map" || file == "mapmenu") Attach(movie, "mapmenu");
    else if (file == "hudmenu" || file == "dialoguemenu" || file == "loadingmenu" ||
             file == "startmenu" || file == "levelupmenu" || file == "messagebox" ||
             file == "tutorialmenu" || file == "quantitymenu" || file == "textentrymenu") Attach(movie, file.c_str());
    return true;
}

inline void AttachOpenMenu(std::string name, unsigned attempts = 3) {
    // Reacquire the movie in the UI task. No movie pointers survive a queue
    // boundary, game load, or closing/reopening the journal.
    if (auto* tasks = SKSE::GetTaskInterface()) tasks->AddUITask([name, attempts] {
        auto* ui = RE::UI::GetSingleton();
        if (!ui || !ui->IsMenuOpen(name)) return;
        const auto movie = ui->GetMovieView(name);
        if (!Attach(movie.get(), MenuKind(name)) && attempts > 0)
            AttachOpenMenu(name, attempts - 1);
    });
}
class OpenSink final : public RE::BSTEventSink<RE::MenuOpenCloseEvent> {
    RE::BSEventNotifyControl ProcessEvent(const RE::MenuOpenCloseEvent* event,
        RE::BSTEventSource<RE::MenuOpenCloseEvent>*) override {
        if (event && event->opening && event->menuName == "Main Menu") ResetXPSession();
        if (event && event->opening && (event->menuName == "HUD Menu" ||
            event->menuName == "Journal Menu" || event->menuName == "Loading Menu" ||
            event->menuName == "LevelUp Menu")) QueueXPCapture();
        if (event && event->opening && MenuKind(event->menuName.c_str()))
            AttachOpenMenu(event->menuName.c_str());
        return RE::BSEventNotifyControl::kContinue;
    }
};
inline void InstallMenuEvents() {
    static OpenSink sink;
    static bool installed = false;
    if (!installed) if (auto* ui = RE::UI::GetSingleton()) {
        ui->AddEventSink<RE::MenuOpenCloseEvent>(&sink);
        installed = true;
        SKSE::log::info("Ouroboros Fix 44: live journal/system/MCM skin hook installed");
        AttachOpenMenu("HUD Menu");
    }
}
inline void Install(const char* registrationName = "OuroborosUI") {
    if (const auto* scaleform = SKSE::GetScaleformInterface())
        scaleform->Register(Inject, registrationName);
}
}
