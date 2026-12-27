#pragma once
#include <cmath>
namespace FUI::OuroborosSurfaceFit {
struct UV { float u0{0},v0{0},u1{1},v1{1}; };
inline UV Cover(float sourceWidth,float sourceHeight,float width,float height) {
    UV uv;
    if(!std::isfinite(sourceWidth)||!std::isfinite(sourceHeight)||
       !std::isfinite(width)||!std::isfinite(height)||sourceWidth<=0||sourceHeight<=0||width<=0||height<=0)return uv;
    const float source=sourceWidth/sourceHeight,dest=width/height;
    if(dest>source){const float span=source/dest;uv.v0=(1-span)*.5f;uv.v1=uv.v0+span;}
    else{const float span=dest/source;uv.u0=(1-span)*.5f;uv.u1=uv.u0+span;}
    return uv;
}
}
