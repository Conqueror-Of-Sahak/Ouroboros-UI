#pragma once
#include <atomic>
#include <memory>
#include <unordered_map>
#include <string>

namespace FUI::OuroborosQuestTypes {
using Types=std::unordered_map<std::wstring,unsigned>;
inline std::atomic<std::shared_ptr<const Types>> snapshot;
inline std::atomic<bool> queued{false};
inline std::wstring Key(const char* text) {
    if(!text||!*text)return {};
    const int count=MultiByteToWideChar(CP_UTF8,0,text,-1,nullptr,0);
    if(count<2||count>2048)return {};
    std::wstring wide(static_cast<std::size_t>(count),L'\0');
    MultiByteToWideChar(CP_UTF8,0,text,-1,wide.data(),count);wide.pop_back();
    const int length=LCMapStringEx(LOCALE_NAME_INVARIANT,LCMAP_UPPERCASE,wide.data(),static_cast<int>(wide.size()),nullptr,0,nullptr,nullptr,0);
    if(length<=0)return wide;
    std::wstring upper(static_cast<std::size_t>(length),L'\0');
    LCMapStringEx(LOCALE_NAME_INVARIANT,LCMAP_UPPERCASE,wide.data(),static_cast<int>(wide.size()),upper.data(),length,nullptr,nullptr,0);
    return upper;
}
inline void Queue() {
    if(snapshot.load()||queued.exchange(true))return;
    auto* tasks=SKSE::GetTaskInterface();
    if(!tasks){queued=false;return;}
    tasks->AddTask([] {
        auto* data=RE::TESDataHandler::GetSingleton();
        if(!data){queued=false;return;}
        auto result=std::make_shared<Types>();
        for(auto* quest:data->GetFormArray<RE::TESQuest>()) {
            if(!quest)continue;
            auto name=Key(quest->GetFullName());if(name.empty())continue;
            const auto type=static_cast<unsigned>(quest->GetType());
            const auto [entry,inserted]=result->emplace(std::move(name),type);
            // Ambiguous/custom names use the neutral authored emblem.
            if(!inserted&&entry->second!=type)entry->second=0;
        }
        snapshot.store(std::move(result));queued=false;
    });
}
inline unsigned Find(const char* name) {
    const auto data=snapshot.load();if(!data)return 0;
    const auto found=data->find(Key(name));return found==data->end()?0:found->second;
}
}
