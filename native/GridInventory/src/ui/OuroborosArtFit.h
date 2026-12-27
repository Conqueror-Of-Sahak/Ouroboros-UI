#pragma once
#include <algorithm>
// All source/destination rectangles use one scale. Remainders crop, never squash.
namespace OuroborosArtFit {
struct ButtonWell { float x,y,w,h,stroke; };
inline ButtonWell EngravedWell(float x,float y,float w,float h) {
    const float s=(std::max)(0.0f,(std::min)(w/800.0f,h/200.0f));
    // Clear the original 46px side carvings and 13px top/bottom rails.
    return {x+(w-800*s)*.5f+50*s,y+(h-200*s)*.5f+16*s,700*s,168*s,8*s};
}
template<class Draw> void Arch(float x,float y,float w,float h,Draw draw) {
    if(w<=0 || h<=0)return;
    const float s=(std::min)(w/422.0f,h/279.0f),fw=422*s;
    x+=(w-fw)*.5f;
    draw(0,0,422,240,x,y,fw,240*s);
    draw(0,596,422,39,x,y+h-39*s,fw,39*s);
    for(int side=0;side<2;++side)
        for(float at=240*s;at<h-39*s-.001f;at+=356*s) {
            const float n=(std::min)(356*s,h-39*s-at);
            draw(side?352:0,240,70,n/s,x+(side?352*s:0),y+at,70*s,n);
        }
}
template<class Draw> void Plaque(float x,float y,float w,float h,Draw draw) {
    if(w<=0 || h<=0)return;
    const float s=(std::min)(h/200.0f,w/450.0f),ph=200*s,cap=150*s,cx=x+w*.5f;
    y+=(h-ph)*.5f;
    draw(0,0,150,200,x,y,cap,ph);
    draw(325,0,150,200,cx-cap*.5f,y,cap,ph);
    draw(650,0,150,200,x+w-cap,y,cap,ph);
    for(int side=0;side<2;++side) {
        const float begin=side?cx+cap*.5f:x+cap,end=side?x+w-cap:cx-cap*.5f;
        for(float at=begin;at<end-.001f;at+=175*s) {
            const float n=(std::min)(175*s,end-at);
            draw(side?475:150,0,n/s,200,at,y,n,ph);
        }
    }
}
template<class Draw> void Tile(float sx,float sy,float sw,float sh,float x,float y,float w,float h,float scale,Draw draw) {
    if(scale<=0 || sw<=0 || sh<=0)return;
    for(float dy=0;dy<h-.001f;dy+=sh*scale)
        for(float dx=0;dx<w-.001f;dx+=sw*scale) {
            const float cw=(std::min)(sw*scale,w-dx),ch=(std::min)(sh*scale,h-dy);
            draw(sx,sy,cw/scale,ch/scale,x+dx,y+dy,cw,ch);
        }
}
}
