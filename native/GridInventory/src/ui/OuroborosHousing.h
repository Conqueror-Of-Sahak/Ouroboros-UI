#pragma once
#include "ui/OuroborosFrameR25.h"
namespace FUI::OuroborosHousing {
inline constexpr float PauseCap1280=19.f*1.55f;
inline constexpr float PauseCap1865=PauseCap1280*1865.f/1280.f;
struct Interior {float x,y,w,h;};
inline Interior Inside(float x,float y,float w,float h,float cap) {
    const float d=OuroborosFrameR25::Inset(w,h,cap);
    return {x+d,y+d,w-2*d,h-2*d};
}
inline Interior OutsideContent(float x,float y,float w,float h,float scale,bool main,bool equipment=false) {
    (void)main;(void)equipment;
    const float cap=PauseCap1865*scale;
    float d=OuroborosFrameR25::Inset(w,h,cap);
    for(int i=0;i<32;++i) {
        const float next=OuroborosFrameR25::Inset(w+2*d,h+2*d,cap);
        if(std::fabs(next-d)<.000001f){d=next;break;}d=next;
    }
    return {x-d,y-d,w+2*d,h+2*d};
}
template<class Emit> bool Frame(float x,float y,float w,float h,float cap,Emit emit) {
    return OuroborosFrameR25::Frame(x,y,w,h,cap,
        [&](float dx,float dy,float dw,float dh,float sx,float sy,float sw,float sh) {
            emit(OuroborosFrameR25::Asset,sx,sy,sw,sh,dx,dy,dw,dh);
        });
}
}
