#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

// Decoration geometry only. Skyrim and the installed Infinity UI/CNO Compass
// continue to own projection, marker linkage, focus, visibility and position.
namespace OuroborosNativeCompass {
struct Bounds { double left, top, right, bottom; };
struct Point { double x, y; };
using Path = std::vector<Point>;
struct Ink { double width; std::uint32_t colour; double alpha, offsetY; };
struct Artwork {
    std::uint32_t id;
    const char* asset;
    double x,y,width,height,nativeWidth,nativeHeight,rotation;
};
inline constexpr std::uint32_t kBaseColour=0x160B10;
inline constexpr double kBaseAlpha=94.;
inline constexpr std::array<Ink,3> kMetalInks{{
    {3.2,0x080509,92.,.55},
    {1.45,0x692735,100.,0.},
    {.38,0xB16A6E,66.,-.35}
}};
// FOMOD material: 0 Crimson, 1 Silver, 2 Ultra Silver. Geometry is shared.
inline std::uint32_t BaseColour(unsigned material) {return material==2?0x101216:material==1?0x151114:kBaseColour;}
inline std::array<Ink,3> MetalInks(unsigned material) {
    auto ink=kMetalInks;
    if(material==2){ink[0].colour=0x08090B;ink[1].colour=0x565F66;ink[2].colour=0xD5DADD;}
    else if(material==1){ink[0].colour=0x080709;ink[1].colour=0x5C5154;ink[2].colour=0xB6B1AF;}
    return ink;
}
inline constexpr unsigned kMaxArtChecks=600;

inline bool Valid(const Bounds& b) {
    for (double value : {b.left,b.top,b.right,b.bottom})
        if (!std::isfinite(value) || std::abs(value)>10000.) return false;
    const double width=b.right-b.left,height=b.bottom-b.top;
    return width>=80. && width<=1600. && height>=4. && height<=180.;
}

// One continuous sample at normal compass widths; wider third-party frames
// add whole equal-density samples. The crop uses only the menu rail's vine band.
inline unsigned RailCount(double width) {
    return static_cast<unsigned>(std::clamp(std::ceil(width/400.),1.,48.));
}
inline double RailHeight(const Bounds& b) {
    const double width=b.right-b.left-2.4;
    return width/RailCount(width)*27./1245.;
}
inline std::vector<Path> Ornament(const Bounds&) { return {}; }
inline std::vector<Path> Backplates(const Bounds&) { return {}; }

// R86 wider forged Celtic compass frame with transparent middle aperture & vanilla-compact vertical height.
inline std::vector<Artwork> Materials(const Bounds& b) {
    if (!Valid(b)) return {};
    constexpr double kNativeW=1016.,kNativeH=161.,kSlotCy=81.;
    const double span=b.right-b.left;
    const double scaleY=(span*.88)/kNativeW;
    const double width=span*1.16;
    const double height=kNativeH*scaleY;
    const double x=(b.left+b.right)*.5-width*.5;
    const double y=(b.top+b.bottom)*.5-kSlotCy*scaleY;
    return {{0,"Ouroboros/compass_frame_r86.swf",x,y,width,height,kNativeW,kNativeH,0.}};
}

inline double FrameAlpha(double frameAlpha, double directionAlpha) {
    if (!std::isfinite(frameAlpha) || !std::isfinite(directionAlpha)) return 0.;
    return std::clamp(std::min(frameAlpha,directionAlpha),0.,100.);
}
}
