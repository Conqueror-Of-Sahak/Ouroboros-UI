#pragma once
#include <algorithm>
#include <cstdint>
#include <span>
#include <vector>

namespace FUI::OuroborosPreviewRules {
struct CaptureGate {
    std::uint32_t selected{},prepared{},before{};
    void Select(std::uint32_t id,std::uint32_t stamp){selected=id;prepared=0;before=stamp;}
    void Prepare(std::uint32_t stamp){if(prepared!=selected){before=stamp;prepared=selected;}}
    // One MDOB can serve different spells. Both the source binding and the
    // completed capture must belong to the newly prepared selection.
    bool Ready(std::uint32_t stamp,bool current,bool matchingSource) const {
        return selected && prepared==selected && stamp!=before && current && matchingSource;
    }
};
inline std::vector<std::uint32_t> Window(std::span<const std::uint32_t> forms,std::uint32_t selected,std::size_t capacity=12) {
    std::vector<std::uint32_t> result;
    auto add=[&](auto id){if(id&&result.size()<capacity&&std::find(result.begin(),result.end(),id)==result.end())result.push_back(id);};
    add(selected);for(auto id:forms)add(id);return result;
}
}
