#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>

namespace OuroborosLiquid {
struct Motion { double x=0, y=0; };
// World rotation maps local +X to its first matrix column. Use the public
// matrix storage supported by the pinned SDK; GetVectorX is a newer API.
template<class Matrix>
std::array<double,3> CameraRight(const Matrix& rotation) {
    return {rotation.entry[0][0],rotation.entry[1][0],rotation.entry[2][0]};
}
// Camera acceleration, not input events: controllers, mouse, walking and
// scripted cameras share one bounded, read-only sample on the existing lane.
class CameraMotion {
    bool valid=false;
    double time=0, yaw=0, pitch=0;
    std::array<double,3> position{}, velocity{};
    Motion angular{}, filtered{};
    std::uintptr_t state=0;
    static double clamp(double v,double a,double b) { return std::clamp(v,a,b); }
public:
    void Reset() { valid=false; filtered={}; angular={}; velocity={}; }
    Motion Sample(double now, double azimuth, double elevation,
                  std::array<double,3> pos, std::array<double,3> right,
                  std::uintptr_t cameraState, bool active) {
        if(!active||!std::isfinite(now)||!std::isfinite(azimuth)||!std::isfinite(elevation)) { Reset(); return {}; }
        for(double v:pos) if(!std::isfinite(v)) { Reset(); return {}; }
        for(double v:right) if(!std::isfinite(v)) { Reset(); return {}; }
        const double dt=now-time;
        double travel=0; for(int i=0;i<3;++i) travel+=(pos[i]-position[i])*(pos[i]-position[i]);
        if(!valid||state!=cameraState||dt<.005||dt>.25||travel>2000.*2000.) {
            valid=true;time=now;yaw=azimuth;pitch=elevation;position=pos;state=cameraState;velocity={};angular={};filtered={};return {};
        }
        constexpr double tau=6.283185307179586;
        Motion rate{std::remainder(azimuth-yaw,tau)/dt,std::remainder(elevation-pitch,tau)/dt};
        double side=0, vertical=0;
        for(int i=0;i<3;++i) {
            const double v=(pos[i]-position[i])/dt, a=(v-velocity[i])/dt;
            side+=a*right[i];if(i==2)vertical=a;velocity[i]=v;
        }
        Motion force{clamp(-(rate.x-angular.x)*.012/dt-side*.00012,-1.,1.),
                     clamp(-(rate.y-angular.y)*.008/dt-vertical*.00008,-1.,1.)};
        const double blend=1.-std::exp(-dt*9.);
        filtered.x+=(force.x-filtered.x)*blend;filtered.y+=(force.y-filtered.y)*blend;
        if(std::abs(filtered.x)<.0005)filtered.x=0;if(std::abs(filtered.y)<.0005)filtered.y=0;
        time=now;yaw=azimuth;pitch=elevation;position=pos;angular=rate;return filtered;
    }
};
}
