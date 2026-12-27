#pragma once
// R66 reconstruction (2026-11-08): pure, game-independent rules for the
// 18-skill carousel and the node tooltip. Keep the locked player HUD separate.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <limits>
namespace FUI::OuroborosPerkR66 {
    struct Rect { float x{}, y{}, w{}, h{};
        constexpr float Right() const { return x+w; }
        constexpr float Bottom() const { return y+h; }
    };
    enum class Rarity : unsigned { Common, Uncommon, Rare, Exquisite };
    // The next *unlearned rank's* requirement is authoritative. A terminal
    // perk is always Exquisite even when its prerequisite is below 90.
    inline constexpr Rarity Tier(float requiredSkill, bool terminal) {
        if(terminal || requiredSkill>=90.0f) return Rarity::Exquisite;
        if(requiredSkill>=60.0f) return Rarity::Rare;
        if(requiredSkill>=40.0f) return Rarity::Uncommon;
        return Rarity::Common;
    }
    inline constexpr const char* TierName(Rarity tier) {
        switch(tier){
            case Rarity::Common: return "common";
            case Rarity::Uncommon: return "uncommon";
            case Rarity::Rare: return "rare";
            default: return "exquisite";
        }
    }
    inline constexpr int Wrap(int index,int count=18){ return count>0?((index%count)+count)%count:0; }
    inline constexpr std::array<int,18> CarouselOrder{{15,13,14,16,12,17,4,5,3,1,0,2,6,9,8,7,11,10}};
    inline float Overlap(Rect a,Rect b){return std::max(0.f,std::min(a.Right(),b.Right())-std::max(a.x,b.x)) *
                                              std::max(0.f,std::min(a.Bottom(),b.Bottom())-std::max(a.y,b.y));}
    inline Rect ClampTo(Rect v,Rect bounds){
        v.x=std::clamp(v.x,bounds.x,std::max(bounds.x,bounds.Right()-v.w));
        v.y=std::clamp(v.y,bounds.y,std::max(bounds.y,bounds.Bottom()-v.h));return v;
    }
    struct Placement { Rect rect; float penalty{}; unsigned quadrant{}; };
    // Candidate positions use the ACTUAL measured dimensions. The safe region
    // excludes the top skill rail and the bottom HUD, and prefers clear nodes.
    inline Placement Place(float cx,float cy,float nodeRadius,float measuredW,float measuredH,
                           Rect safe,Rect selectedRail,Rect hudBars)
    {
        const float pad=13.f;
        const float w=std::clamp(measuredW,90.f,safe.w), h=std::clamp(measuredH,70.f,safe.h);
        const std::array<Rect,4> candidates{{
            {cx+nodeRadius+pad,cy-h*.37f,w,h},
            {cx-nodeRadius-pad-w,cy-h*.37f,w,h},
            {cx-w*.5f,cy-nodeRadius-pad-h,w,h},
            {cx-w*.5f,cy+nodeRadius+pad,w,h}
        }};
        Placement best{};best.penalty=std::numeric_limits<float>::infinity();
        const Rect node{cx-nodeRadius-9,cy-nodeRadius-9,2*(nodeRadius+9),2*(nodeRadius+9)};
        for(unsigned i=0;i<4;++i){
            const Rect c=candidates[i],placed=ClampTo(c,safe);
            const float shift=std::hypot(placed.x-c.x,placed.y-c.y);
            const float penalty=shift*9+Overlap(placed,node)*16+
                Overlap(placed,selectedRail)*80+Overlap(placed,hudBars)*80+
                // Prefer right side when it fits; equal candidates remain stable.
                float(i)*.01f;
            if(penalty<best.penalty)best={placed,penalty,i};
        }
        return best;
    }
    inline float Smooth(float current,float target,float dt,float rate=12.f){
        const float t=1.f-std::exp(-std::clamp(dt,0.f,.1f)*std::max(0.f,rate));
        return current+(target-current)*t;
    }
}
