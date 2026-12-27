#pragma once
#include <algorithm>
#include <cmath>
#include <string_view>
#include "ui/OuroborosTabArtData.h"

namespace FUI::OuroborosTabWater {
struct Placement { float x,y,w,h,contactX,contactY; };
inline Placement Place(const Art& a,float cx,float cy,float maxW,float maxH,float top) {
    const float extentW=a.x1-a.x0,extentH=a.y1-a.y0;
    const float size=(std::min)({maxW/extentW,maxH/extentH,
        (cy-top)/(std::max)(.01f,a.ay-a.y0)});
    return {cx-a.ax*size,cy-a.ay*size,size,size,cx,cy};
}
inline float Phase(double seconds,int layer) {
    const double p=seconds/6.0+layer*.5;
    return static_cast<float>(p-std::floor(p));
}
inline float RippleAlpha(float phase) {
    const float x=std::sin(3.14159265f*phase);return .8f*x*x;
}
struct Mist { float rise,alpha; };
inline Mist RisingMist(double seconds,int layer) {
    const float phase=Phase(seconds,layer),enter=(std::clamp)(phase/.18f,0.f,1.f);
    return {(layer?.36f:.30f)*phase,
        (layer?.88f:.94f)*enter*enter*(3-2*enter)*std::pow(1-phase,1.6f)};
}
// Animate only icon artwork around its water contact. Button geometry is fixed.
struct Selection {
    bool target=false;
    float from=0,value=0;
    double started=0;
    float Update(bool selected,double now) {
        if(selected!=target){from=value;target=selected;started=now;}
        const float t=static_cast<float>((std::clamp)((now-started)/.22,0.0,1.0));
        const float eased=t*t*(3-2*t);
        value=from+((target?1.f:0.f)-from)*eased;
        return value;
    }
};
inline Placement Pop(Placement p,float amount) {
    const float scale=1.f+.12f*(std::clamp)(amount,0.f,1.f);
    p.x=p.contactX+(p.x-p.contactX)*scale;
    p.y=p.contactY+(p.y-p.contactY)*scale;
    p.w*=scale;p.h*=scale;
    return p;
}
}
