#pragma once
#include <array>
#include <cmath>

namespace FUI::OuroborosLockedCell {
struct Point { float x, y; };
struct Colour { unsigned char r, g, b, a; };

// Display geometry only: a flared, bevelled X in cell-relative coordinates.
// The four arms meet in one continuous X, without a separate dot or seal.
inline constexpr std::array<Point,12> Outline{{
    {-.25f,-.24f},{-.16f,-.29f},{0,-.105f},{.16f,-.29f},
    {.25f,-.24f},{.105f,0},{.25f,.24f},{.16f,.29f},
    {0,.105f},{-.16f,.29f},{-.25f,.24f},{-.105f,0}
}};
// Fix 33: darken the X facets again while keeping the same connected relief.
// This is visual only; cell ownership, stamina thresholds and input are separate.
inline constexpr Colour Shadow{4,1,2,220};
inline constexpr Colour Face{71,26,33,255};
inline constexpr Colour LightBevel{112,69,72,255};
inline constexpr Colour MidBevel{84,36,42,255};
inline constexpr Colour DarkBevel{33,7,13,255};
inline constexpr Colour Contour{28,4,9,240};
// Narrow translucent glints stay inside the face and below its lit bevel's
// brightness after blending. No glow extends beyond the original X.
inline constexpr Colour Gloss{79,50,49,24};
inline constexpr std::array<unsigned,6> GlossEdges{{0,2,3,7,10,11}};
inline constexpr float GlossRimScale=.74f;
inline constexpr float GlossTipScale=.50f;
inline constexpr int TriangleCount=48+static_cast<int>(GlossEdges.size());

// Emit receives three positions relative to the cell centre and their colour.
// Adjacent facets share vertices exactly, so scaling cannot open hairline gaps.
template<class Emit>
void Triangles(float cell, Emit emit)
{
    if (!std::isfinite(cell) || cell<=0) return;
    auto point=[&](Point p,float scale,float dy=0.0f) {
        return Point{p.x*cell*scale,(p.y*scale+dy)*cell};
    };
    for (unsigned i=0;i<Outline.size();++i) {
        const auto a=Outline[i],b=Outline[(i+1)%Outline.size()];
        emit(Point{0,.028f*cell},point(a,1.04f,.028f),point(b,1.04f,.028f),Shadow);
    }
    for (unsigned i=0;i<Outline.size();++i) {
        const auto a=Outline[i],b=Outline[(i+1)%Outline.size()];
        const auto outsideA=point(a,1),outsideB=point(b,1);
        const auto insideA=point(a,.76f),insideB=point(b,.76f);
        const float light=(b.x-a.x)-(b.y-a.y);
        const auto bevel=light>.02f?LightBevel:light<-.02f?DarkBevel:MidBevel;
        emit(outsideA,outsideB,insideB,bevel);
        emit(outsideA,insideB,insideA,bevel);
        emit(Point{0,0},insideA,insideB,Face);
    }
    for (const auto i:GlossEdges) {
        const auto a=Outline[i],b=Outline[(i+1)%Outline.size()];
        const Point midpoint{(a.x+b.x)*.5f,(a.y+b.y)*.5f};
        emit(point(a,GlossRimScale),point(b,GlossRimScale),
             point(midpoint,GlossTipScale),Gloss);
    }
}
}
