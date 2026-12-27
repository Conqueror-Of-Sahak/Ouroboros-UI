#pragma once
#include <algorithm>

// Exact user-supplied 1536 x 1024 artwork. All eight pieces share one uniform
// scale; only rails repeat. No corner, carving or rune is stretched.
namespace FUI::OuroborosInventoryFrameR31 {
inline constexpr const char* Asset="ouroboros_nordic_relief_r31.png";
struct Insets { float left,top,right,bottom; };
inline float PanelSide(float w,float h,float scale=1.f) {
    return h<180.f*scale ? (std::min)(6.f*scale,h*.06f) : 23.f*scale;
}
inline float ControlSide(float w,float h,float scale=1.f) {
    return (std::min)({7.f*scale,w*.11f,h*.19f});
}
inline Insets Inside(float w,float h,float side) {
    const float s=(std::min)({side/125.f,w/422.f,h/300.f});
    return {125*s,74*s,125*s,86*s};
}
template<class Emit> bool Frame(float x,float y,float w,float h,float side,Emit emit) {
    if(w<=0||h<=0||side<=0)return false;
    const float s=(std::min)({side/125.f,w/422.f,h/300.f});
    const float cw=211*s,top=154*s,bottom=146*s;
    auto patch=[&](float u,float v,float uw,float vh,float dx,float dy,float alpha=1.f){
        if(uw>0&&vh>0)emit(u,v,uw,vh,x+dx,y+dy,uw*s,vh*s,alpha);
    };
    // Cross-fade only a 24-source-pixel join. The rest of every sample is
    // untouched. The final tail meets the original corner's source edge.
    auto rail=[&](float u,float v,float length,float thick,float dx,float dy,float span,bool vertical){
        if(span<=0)return;
        const float overlap=24.f,step=length-overlap;
        auto piece=[&](float source,float n,float at,float alpha){
            if(vertical)patch(u,v+source,thick,n,dx,dy+at*s,alpha);
            else patch(u+source,v,n,thick,dx+at*s,dy,alpha);
        };
        const float total=span/s;
        for(float at=0;at<total-.001f;at+=step){
            const float n=(std::min)(length,total-at);
            if(at==0)piece(0,n,at,1);
            else {
                for(int band=0;band<8;++band){const float a=overlap*band/8,b=(std::min)(n,overlap*(band+1)/8);if(b>a)piece(a,b-a,at+a,(band+.5f)/8);}
                if(n>overlap)piece(overlap,n-overlap,at+overlap,1);
            }
        }
        const float tail=(std::min)(overlap,total);
        for(int band=0;band<8;++band){const float a=tail*band/8,n=tail/8;piece(length-tail+a,n,total-tail+a,(band+.5f)/8);}
    };
    rail(240,46,1056,74,cw,0,w-2*cw,false);
    rail(240,900,1056,86,cw,h-86*s,w-2*cw,false);
    rail(29,200,640,125,0,top,h-top-bottom,true);
    rail(1382,200,640,125,w-125*s,top,h-top-bottom,true);
    patch(29,46,211,154,0,0);patch(1296,46,211,154,w-cw,0);
    patch(29,840,211,146,0,h-bottom);patch(1296,840,211,146,w-cw,h-bottom);
    return true;
}
}
