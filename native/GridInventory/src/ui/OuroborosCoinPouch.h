#pragma once
#include <algorithm>
#include <array>
#include <utility>

// Amount belongs to a tile, never to the shared Gold001/form definition.
namespace FUI::OuroborosCoinPouch {
inline constexpr int Capacity=10000;
struct Band { int amount,w,h; };
inline constexpr std::array<Band,7> Bands{{
    {0,1,1},{200,1,2},{800,2,2},{1500,2,3},
    {3000,3,3},{6000,3,4},{10000,4,4}
}};
constexpr Band Footprint(int amount) {
    auto result=Bands.front();
    for(const auto& band:Bands) {
        if(amount<band.amount)break;
        result=band;
    }
    return result;
}
constexpr bool SameFootprint(int before,int after) {
    const auto a=Footprint(before),b=Footprint(after);
    return a.w==b.w && a.h==b.h;
}
// Keeps camera/stack/storage metadata; replaces only the physical rectangle.
template<class Def> Def Apply(Def def,int amount) {
    const auto size=Footprint(amount);
    def.w=size.w;def.h=size.h;def.shape.clear();
    return def;
}
}
