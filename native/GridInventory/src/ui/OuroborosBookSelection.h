#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstddef>
#include <string_view>
#include "ui/OuroborosFrameR25.h"
namespace FUI::OuroborosBookSelection {
inline constexpr const char* Asset=OuroborosFrameR25::Asset;
inline constexpr float AtlasWidth=1105,AtlasHeight=1424,Corner=48,CornerHeight=48,Rail=40,Run=926,Side=1240;
inline void ApplyContrast(std::string_view,std::uint8_t*,std::size_t) {}
template<class Emit> bool Frame(float x,float y,float w,float h,float cap,Emit emit) {
    return OuroborosFrameR25::Frame(x,y,w,h,cap,emit);
}
// The large approved book surface has independent source coordinates.
template<class Emit> void BookSurface(float x,float y,float w,float h,float d,Emit emit){
 const float s=d/100;
 for(int r=0;r<2;++r)for(int b=0;b<2;++b)emit(x+(r?w-d:0),y+(b?h-d:0),d,d,r?1011.f:0.f,b?1316.f:0.f,100.f,100.f);
 for(int b=0;b<2;++b)for(float a=d;a<w-d-.001f;){const float n=(std::min)(911*s,w-d-a);emit(x+a,y+(b?h-d:0),n,d,100.f,b?1316.f:0.f,n/s,100.f);a+=n;}
 for(int r=0;r<2;++r)for(float a=d;a<h-d-.001f;){const float n=(std::min)(1216*s,h-d-a);emit(x+(r?w-d:0),y+a,d,n,r?1011.f:0.f,100.f,100.f,n/s);a+=n;}
}
}
