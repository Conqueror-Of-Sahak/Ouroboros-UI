#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <string>
#include <string_view>
namespace FUI::OuroborosRarityRules {
// Presentation score for actual enchantments, not a loot generator. Never adds
// an effect or interprets price, armor material, tempering or item names as magic.
constexpr unsigned Band(unsigned points){return (std::min)(4u,(points+2u)/3u);}
inline unsigned Points(std::uint32_t effect,float magnitude){
    if(!std::isfinite(magnitude))return 0;
    magnitude=std::abs(magnitude);
    switch(effect){
    case 0x07a0f6:return magnitude<=2?1:magnitude<=3?2:3; // Destruction cost
    case 0x07a0fb:return magnitude<=3?1:magnitude<=5?2:3; // Light Armor
    case 0x049507:return magnitude<=5?2:3;              // Stamina
    case 0x0b7a35:return magnitude<=1?2:3;              // Magic resistance
    case 0x04605a:return magnitude<=1?1:magnitude<=2?2:3;// Fire damage
    default:return 1; // Preserve canonical/modded effects without inventing a strength scale.
    }
}
inline std::string ShortName(std::string_view display,std::string_view base){
    if(base.empty())return std::string(display);
    const auto at=display.find(base);
    if(at==std::string_view::npos)return std::string(display);
    // Only recognize the generated affix + tier envelope. Artifacts, aliases,
    // ordinary Skyrim temper suffixes and unrelated player names stay intact.
    for(auto suffix:{" (Fine)"," (Exquisite)"," (Epic)"," (Legendary)"," (Common)"," (Uncommon)"," (Rare)"," (Gold)"}){
        if(display.ends_with(suffix) && at>0 &&
           display.substr(at+base.size()).find(" of ")!=std::string_view::npos)
            return std::string(base);
    }
    return std::string(display);
}
}
