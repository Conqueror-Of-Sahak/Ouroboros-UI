#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>

namespace FUI::OuroborosPortraitRules {
inline constexpr std::uint32_t Width=256,Height=240,Bytes=Width*Height*4;
inline constexpr std::uint32_t Record=0x53505254; // SPRT
inline constexpr std::uint32_t FollowerRecord=0x4F465054;
inline constexpr double Delay=3.0;
struct Crop { float x=0,y=0,w=0,h=0; };
inline bool Valid(Crop r) {
    return std::isfinite(r.x)&&std::isfinite(r.y)&&std::isfinite(r.w)&&std::isfinite(r.h)&&
        r.w>.01f&&r.h>.01f&&r.x>=0&&r.y>=0&&r.x+r.w<=1.001f&&r.y+r.h<=1.001f;
}
inline unsigned Milestone(unsigned level) { return level/5; }
inline bool Due(double elapsed,unsigned level,unsigned capturedLevel,bool hasImage) {
    return std::isfinite(elapsed)&&elapsed>=Delay&&level>0&&
        (!hasImage||Milestone(level)>Milestone(capturedLevel));
}
// Own-camera projection of a head/shoulder crop. Its dimensions use actor
// height and the live camera FOV, rather than race- or face-specific meshes.
inline Crop HeadCrop(float headX,float headZ,float cameraZ,float distance,
                     float actorHeight,float fovY,float aspect) {
    constexpr float pi=3.14159265358979323846f;
    if(distance<=1||aspect<=.1f||!std::isfinite(fovY)||fovY<=10||fovY>=170)return {};
    const float plane=2*distance*std::tan(fovY*pi/360);
    const float worldH=std::clamp(actorHeight*.63f,50.f,170.f);
    const float h=worldH/plane,w=h*(float(Width)/Height)/aspect;
    const float centerX=.5f+headX/(plane*aspect);
    const float top=.5f-(headZ+worldH*.19f-cameraZ)/plane;
    Crop crop{centerX-w*.5f,top,w,h};
    return Valid(crop)?crop:Crop{};
}
}
