#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <string>

// Render-independent ownership rules for the two item cards. A new unit of
// the same base form is a new selection; an old GPU frame can never satisfy it.
namespace FUI::OuroborosTooltipModelRules {
struct Selection {
    std::uint32_t owner=0,form=0;
    std::uint16_t uid=0,signature=0;
    int index=-1,hand=0,scope=0;
    std::string tile;
    bool operator==(const Selection&) const = default;
    explicit operator bool() const {return form!=0;}
};
struct Gate {
    std::uint64_t generation=0,prepared=0,captured=0;
    std::uint32_t before=0;
    double changedAt=0,nextFrame=0;
    void Select(double now) {
        ++generation;if(!generation)++generation;
        prepared=captured=0;before=0;changedAt=now;nextFrame=0;
    }
    bool Settled(double now) const {return generation && now-changedAt>=.12;}
    void Prepare(std::uint32_t stamp) {prepared=generation;before=stamp;}
    bool Accept(std::uint32_t stamp,bool current,bool sourceMatches,bool parked) const {
        return generation && prepared==generation && stamp!=before && current && sourceMatches && parked;
    }
    bool Ready() const {return generation && captured==generation;}
    bool Due(double now) const {return std::isfinite(now) && now>=nextFrame;}
    void Captured(double now) {captured=generation;prepared=0;nextFrame=now+1.0/24.0;}
};
struct Size {float width=0,height=0;};
inline Size Contain(float sourceWidth,float sourceHeight,float width,float height) {
    if(!std::isfinite(sourceWidth)||!std::isfinite(sourceHeight)||
       !std::isfinite(width)||!std::isfinite(height)||sourceWidth<=0||sourceHeight<=0||width<=0||height<=0)return {};
    const float scale=(std::min)(width/sourceWidth,height/sourceHeight);
    return {sourceWidth*scale,sourceHeight*scale};
}
}
