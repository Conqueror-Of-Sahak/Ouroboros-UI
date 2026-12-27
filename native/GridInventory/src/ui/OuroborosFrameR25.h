#pragma once
#include <algorithm>
#include <cmath>

namespace FUI::OuroborosFrameR25 {
inline constexpr const char* Asset="ouroboros_hooked_frame_r25.png";
inline constexpr float Width=1105.f, Height=1424.f, Corner=48.f, Rail=40.f;
inline float Scale(float w,float h,float cap) {
    return (std::min)({cap*.4f/Rail,w/(Corner*2.5f),h/(Corner*2.5f)});
}
inline float Inset(float w,float h,float cap) {return Rail*Scale(w,h,cap)*.8f;}
// Destination x/y/w/h followed by source x/y/w/h. All samples use one scale.
template<class Emit> bool Frame(float x,float y,float w,float h,float cap,Emit emit) {
    if(!std::isfinite(x)||!std::isfinite(y)||!std::isfinite(w)||!std::isfinite(h)||!std::isfinite(cap)||w<=0||h<=0||cap<=0)return false;
    const float s=Scale(w,h,cap),d=Corner*s,t=Rail*s;
    for(int bottom=0;bottom<2;++bottom)for(float at=d;at<w-d-.001f;) {
        const float n=(std::min)(926.f*s,w-d-at);
        emit(x+at,y+(bottom?h-t:0),n,t,90.f,bottom?1340.f:44.f,n/s,Rail);at+=n;
    }
    for(int right=0;right<2;++right)for(float at=d;at<h-d-.001f;) {
        const float n=(std::min)(1240.f*s,h-d-at);
        emit(x+(right?w-t:0),y+at,t,n,right?1024.f:42.f,92.f,Rail,n/s);at+=n;
    }
    for(int right=0;right<2;++right)for(int bottom=0;bottom<2;++bottom)
        emit(x+(right?w-d:0),y+(bottom?h-d:0),d,d,right?1016.f:42.f,bottom?1332.f:44.f,Corner,Corner);
    return true;
}
}
