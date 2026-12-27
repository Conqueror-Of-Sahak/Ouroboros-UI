#pragma once
#include "ui/OuroborosLayout.h"
#include <imgui.h>
#include <algorithm>
#include <cmath>
#include <span>

namespace FUI::OuroborosPortraitGeometry79 {
// The aperture is normalized to the original frame, so it follows the live
// layout without covering any of the photographed metal lattice.
inline bool DrawClipped(ImDrawList* draw,ImTextureID texture,float imageWidth,float imageHeight,
    ImVec2 lo,ImVec2 hi,std::span<const OuroborosLayout::Point> aperture){
    if(!draw||!texture||imageWidth<=0||imageHeight<=0||hi.x<=lo.x||hi.y<=lo.y||aperture.size()<3)return false;
    float left=1,top=1,right=0,bottom=0;
    for(const auto p:aperture){
        if(!std::isfinite(p.x)||!std::isfinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)return false;
        left=(std::min)(left,p.x);top=(std::min)(top,p.y);right=(std::max)(right,p.x);bottom=(std::max)(bottom,p.y);
    }
    const float width=(right-left)*(hi.x-lo.x),height=(bottom-top)*(hi.y-lo.y);
    if(width<=0||height<=0)return false;
    const float cover=(std::max)(width/imageWidth,height/imageHeight);
    const float u=width/(imageWidth*cover),v=height/(imageHeight*cover);
    const auto point=[&](OuroborosLayout::Point p){return ImVec2{lo.x+p.x*(hi.x-lo.x),lo.y+p.y*(hi.y-lo.y)};};
    const auto uv=[&](OuroborosLayout::Point p){return ImVec2{(1-u)*.5f+(p.x-left)*u/(right-left),(1-v)*.5f+(p.y-top)*v/(bottom-top)};};
    // The recorded identity arch is convex. Degenerate image quads are exact
    // textured triangles, with one continuous UV mapping across the fan.
    for(std::size_t i=1;i+1<aperture.size();++i)
        draw->AddImageQuad(texture,point(aperture[0]),point(aperture[i]),point(aperture[i+1]),point(aperture[i+1]),
            uv(aperture[0]),uv(aperture[i]),uv(aperture[i+1]),uv(aperture[i+1]));
    return true;
}
inline bool DrawContained(ImDrawList* draw,ImTextureID texture,float imageWidth,float imageHeight,ImVec2 lo,ImVec2 hi){
    if(!draw||!texture||imageWidth<=0||imageHeight<=0||hi.x<=lo.x||hi.y<=lo.y)return false;
    const float fit=(std::min)((hi.x-lo.x)/imageWidth,(hi.y-lo.y)/imageHeight);
    const float w=imageWidth*fit,h=imageHeight*fit;
    const ImVec2 a{lo.x+((hi.x-lo.x)-w)*.5f,lo.y+((hi.y-lo.y)-h)*.5f};
    for(int band=0;band<32;++band){const float t=band/32.f,z=(band+1)/32.f;
        draw->AddImage(texture,{a.x,a.y+h*t},{a.x+w,a.y+h*z},{0,t},{1,z});
    }return true;
}
}
