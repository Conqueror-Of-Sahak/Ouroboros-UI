#pragma once
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosBookCoverStyles.h"
#include "ui/OuroborosArchOutline.h"
#include <algorithm>
#include <array>

// Engine-free inventory cutout geometry, kept under its previous include name
// for compatibility. The selected book-cover renderer owns all texture mapping.
namespace FUI::OuroborosBrownLeather {
using Rect=OuroborosLayout::Rect;
using Point=OuroborosLayout::Point;
struct Colour { unsigned r,g,b,a; };
inline constexpr Colour Tint{OuroborosBookCoverStyles::Channel,OuroborosBookCoverStyles::Channel,
    OuroborosBookCoverStyles::Channel,255}; // full opacity, exactly 60% darkening
inline constexpr Colour Fallback{24,20,16,255};
inline constexpr Colour SocketWash{30,19,11,85};
inline constexpr Colour PanelWash{20,12,7,54};
inline constexpr Colour CaptionWash{24,15,9,153};
using Quad=std::array<Point,4>;
struct ArchStrip { Quad left,metal,right,uv; };

inline std::array<Rect,4> HousingAreas(const OuroborosLayout::Layout& layout) {
    const auto shell=OuroborosLayout::InventoryShell(layout),arch=layout.characterArch;
    return {{{shell.x,shell.y,shell.w,arch.y-shell.y},
             {shell.x,arch.Bottom(),shell.w,shell.Bottom()-arch.Bottom()},
             {shell.x,arch.y,arch.x-shell.x,arch.h},
             {arch.Right(),arch.y,shell.Right()-arch.Right(),arch.h}}};
}

// The existing housing has black leather outside the arch. Replace that
// exterior with the selected cover while retaining the original metal/world aperture.
// UVs keep the exact authored housing crop previously used by HousingCrop.
template<class Paint>
inline void ArchStrips(const OuroborosLayout::Layout& layout,Paint&& paint) {
    const auto& arch=layout.characterArch;
    const auto point=[&](float x,float y) -> Point {
        return {arch.x+x*arch.w/OuroborosArchOutline::kWidth,
                arch.y+y*arch.h/OuroborosArchOutline::kHeight};
    };
    const auto uv=[](float x,float y) -> Point {return {(734.f+x-10.f)/1516.f,(85.f+y-20.f)/800.f};};
    const auto& rows=OuroborosArchOutline::kRows;
    for(std::size_t i=1;i<rows.size();++i){
        const auto a=rows[i-1],b=rows[i];
        const Quad metal{{point(a.left,a.y),point(a.right,a.y),point(b.right,b.y),point(b.left,b.y)}};
        paint(ArchStrip{{{point(0,a.y),metal[0],metal[3],point(0,b.y)}},metal,
                        {{metal[1],point(OuroborosArchOutline::kWidth,a.y),point(OuroborosArchOutline::kWidth,b.y),metal[2]}},
                        {{uv(a.left,a.y),uv(a.right,a.y),uv(b.right,b.y),uv(b.left,b.y)}}});
    }
}

// Only the painted backing grows vertically; prompt text and hit boxes retain
// their existing positions in layout.prompts.
inline Rect Footer(const OuroborosLayout::Layout& layout) {
    const float pad=3.f*layout.scale;
    const auto& r=layout.prompts;
    return {r.x,r.y-pad,r.w,r.h+2*pad};
}
}
