#pragma once
#include <SKSE/SKSE.h>
#include <Windows.h>
#include <filesystem>
#include <string>
#include <string_view>
#include <cctype>
#include "OuroborosAudioRules.h"

// Loose WAV files: no ESP, sound descriptor or repack required. Both native
// controls and the Scaleform bridge use the same route and filenames.
namespace FUI::OuroborosButtonAudio {
inline std::string Key(std::string_view label) {
    const auto hidden=label.find("##");
    if(hidden!=std::string_view::npos)label=label.substr(0,hidden);
    std::string key;
    for(unsigned char c:label) {
        if((c>='A'&&c<='Z')||(c>='a'&&c<='z')||(c>='0'&&c<='9'))
            key.push_back(static_cast<char>(std::tolower(c)));
        else if(!key.empty()&&key.back()!='_')key.push_back('_');
        if(key.size()>=64)break;
    }
    while(!key.empty()&&key.back()=='_')key.pop_back();
    return key;
}
inline bool Valid(std::string_view cue) {
    return OuroborosAudioRules::ValidCue(cue);
}
inline bool Play(std::string_view cue) {
    if(!Valid(cue))return false;
    using PlayOwned=BOOL(WINAPI*)(const char*);
    // Do not cache a missing module: Dialogue can load before GridInventory.
    const auto owner=GetModuleHandleW(L"GridInventory.dll");
    const auto route=owner?reinterpret_cast<PlayOwned>(GetProcAddress(owner,"OuroborosUI_PlaySoundV1")):nullptr;
    if(route)return route(std::string(cue).c_str())!=FALSE;
    const bool enabled=GetPrivateProfileIntA("Sounds","Enabled",0,
        ".\\Data\\SKSE\\Plugins\\OuroborosButtonSounds.ini")!=0;
    if(!enabled)return true; // Explicit silence also suppresses fallback audio.
    auto path=std::filesystem::path(L"Data/Sound/FX/OuroborosUI/Buttons")/
        (std::string(cue)+".wav");
    std::error_code ec;
    if(!std::filesystem::is_regular_file(path,ec)) {
        static const bool logMissing=GetPrivateProfileIntA("Sounds","LogMissing",0,
            ".\\Data\\SKSE\\Plugins\\OuroborosButtonSounds.ini")!=0;
        if(logMissing)SKSE::log::info("[OuroborosButtonSound] missing {}.wav",cue);
        path=L"Data/Sound/FX/OuroborosUI/Buttons/default.wav";
        if(!std::filesystem::is_regular_file(path,ec))return true; // Await supplied sounds; no legacy fallback.
    }
    // Resolve once, avoiding a link dependency in either of the two hosts.
    using PlayWave=BOOL(WINAPI*)(LPCWSTR,HMODULE,DWORD);
    static const auto module=LoadLibraryW(L"winmm.dll");
    static const auto play=module?reinterpret_cast<PlayWave>(GetProcAddress(module,"PlaySoundW")):nullptr;
    constexpr DWORD async=0x0001,nodefault=0x0002,filename=0x00020000;
    return play&&play(path.c_str(),nullptr,async|nodefault|filename)!=FALSE;
}
inline bool ButtonSounds(int mode=-1) {
    using Settings=BOOL(WINAPI*)(int);
    const auto owner=GetModuleHandleW(L"GridInventory.dll");
    const auto settings=owner?reinterpret_cast<Settings>(GetProcAddress(owner,"OuroborosUI_ButtonSoundsV1")):nullptr;
    if(settings)return settings(mode)!=FALSE;
    const auto ini=".\\Data\\SKSE\\Plugins\\OuroborosButtonSounds.ini";
    if(mode==0||mode==1)WritePrivateProfileStringA("Sounds","Enabled",mode?"1":"0",ini);
    return GetPrivateProfileIntA("Sounds","Enabled",0,ini)!=0;
}
inline bool TitleScreen(bool active) {
    using Title=BOOL(WINAPI*)(BOOL);
    const auto owner=GetModuleHandleW(L"GridInventory.dll");
    const auto title=owner?reinterpret_cast<Title>(GetProcAddress(owner,"OuroborosUI_TitleScreenV1")):nullptr;
    return title && title(active ? TRUE : FALSE)!=FALSE;
}
inline bool QuestSound(std::string_view soundID) {
    if (OuroborosAudioRules::QuestKey(soundID).empty()) return false;
    using PlayQuest=BOOL(WINAPI*)(const char*);
    const auto owner=GetModuleHandleW(L"GridInventory.dll");
    const auto route=owner?reinterpret_cast<PlayQuest>(GetProcAddress(owner,"OuroborosUI_QuestSoundV1")):nullptr;
    return route && route(std::string(soundID).c_str())!=FALSE;
}
inline OuroborosAudioRules::TitleClock ReadTitleClock() {
    using Read=BOOL(WINAPI*)(OuroborosAudioRules::TitleClock*,std::uint32_t);
    const auto owner=GetModuleHandleW(L"GridInventory.dll");
    const auto read=owner?reinterpret_cast<Read>(GetProcAddress(owner,"OuroborosUI_TitleClockV1")):nullptr;
    OuroborosAudioRules::TitleClock value;
    if(read)read(&value,sizeof(value));
    return value;
}
inline bool SeekTitle(std::uint32_t ms) {
    using Seek=BOOL(WINAPI*)(std::uint32_t);
    const auto owner=GetModuleHandleW(L"GridInventory.dll");
    const auto seek=owner?reinterpret_cast<Seek>(GetProcAddress(owner,"OuroborosUI_SeekTitleV1")):nullptr;
    return seek && seek(ms)!=FALSE;
}
inline bool MainMenuReady() {
    using Ready=BOOL(WINAPI*)();
    const auto owner=GetModuleHandleW(L"GridInventory.dll");
    const auto ready=owner?reinterpret_cast<Ready>(GetProcAddress(owner,"OuroborosUI_MainMenuReadyV1")):nullptr;
    return ready&&ready()!=FALSE;
}
}
