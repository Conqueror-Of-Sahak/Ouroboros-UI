#pragma once
#include <algorithm>
#include <cmath>
namespace FUI::OuroborosFogMorphMath {
inline float Smooth(float a,float b,float value) {
    const float t=(std::clamp)((value-a)/(b-a),0.f,1.f);
    return t*t*(3.f-2.f*t);
}
// Quintic easing keeps velocity and acceleration continuous at each endpoint.
inline float Ease(float a,float b,float value) {
    const double t=(std::clamp)(static_cast<double>((value-a)/(b-a)),0.0,1.0);
    return static_cast<float>((std::clamp)(t*t*t*(t*(t*6.0-15.0)+10.0),0.0,1.0));
}
struct Phase { bool active; float outgoing,incoming,travel,incomingCoverage; };
inline Phase At(float age,float duration,bool opening) {
    if(!std::isfinite(age)||!std::isfinite(duration)||age<0||duration<=0||age>=duration)
        return {false,1,0,1,0};
    const float t=(std::clamp)(age/duration,0.f,1.f);
    // Journal's phase is cubic on both sides of the same unshifted clock.
    const float phase=Smooth(0,1,t);
    return {true,opening?1.f:phase,1.f-phase,phase,1.f-phase};
}
// Mirrors the shader's spatial coverage: different pixels vanish at different
// phases. It is deliberately not a uniform opacity fade.
inline float Coverage(float noise,float phase) {
    if(phase<=0.f)return 1.f;
    if(phase>=1.f)return 0.f;
    const float cut=.99f-(1.f-phase)*1.04f;
    return Smooth(cut-.006f,cut+.006f,noise);
}
}
