#pragma once
#include <algorithm>
#include <cmath>

// Plain seamless material only. Frames, ornaments and book-cover silhouettes
// never pass through this tiler. One common scale preserves the grain aspect.
namespace FUI::OuroborosDetailSurfaceR41 {
inline constexpr const char* Asset="ouroboros_leather_detail_r41.png";
// Measured mean of the approved crop: 5.17/255. New native-detail material:
// 10.00/255. Calibrate presentation only; never rewrite the source pixels.
inline constexpr float Exposure=.52f;
inline float PixelScale(float viewportWidth) {
    return (std::min)(1.f,(std::max)(1.f,std::isfinite(viewportWidth)?viewportWidth:3840.f)/3840.f);
}
template<class Emit>
void Tiles(float x,float y,float w,float h,float sourceW,float sourceH,float scale,Emit emit) {
    if(w<=0||h<=0||sourceW<=0||sourceH<=0||scale<=0)return;
    const float tw=sourceW*scale,th=sourceH*scale;
    for(float yy=0;yy<h-.001f;yy+=th)for(float xx=0;xx<w-.001f;xx+=tw) {
        const float dw=(std::min)(tw,w-xx),dh=(std::min)(th,h-yy);
        emit(x+xx,y+yy,dw,dh,dw/tw,dh/th);
    }
}
}
