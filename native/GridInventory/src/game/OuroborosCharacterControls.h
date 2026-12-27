#pragma once
#include <algorithm>
#include <cmath>

namespace FUI::OuroborosCharacterControls {
inline constexpr float Pi=3.14159265358979323846f;
struct Axes { float x=0, y=0; };
inline Axes Filter(float x,float y) {
    if(!std::isfinite(x)||!std::isfinite(y))return {};
    const float length=std::hypot(x,y);
    if(length<=.20f)return {};
    const float amount=(std::min)(1.f,(length-.20f)/.80f);
    return {x/length*amount,y/length*amount};
}
struct View {
    float yaw=0,pitch=0;
    void Step(Axes input,float seconds) {
        if(!std::isfinite(seconds)||seconds<=0)return;
        const float dt=(std::min)(seconds,.05f);
        yaw=std::remainder(yaw+input.x*Pi*.75f*dt,2*Pi);
        pitch=(std::clamp)(pitch+input.y*Pi*.20f*dt,-Pi/15,Pi/15);
    }
};
}
