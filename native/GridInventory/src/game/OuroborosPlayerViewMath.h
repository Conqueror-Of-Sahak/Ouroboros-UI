#pragma once
#include <algorithm>
#include <cmath>
namespace FUI::OuroborosPlayerViewMath {
inline constexpr float Pi=3.14159265358979323846f;
inline float Distance(float height,float horizontalFov,float aspect) {
    height=(std::clamp)(height,80.f,350.f);
    const float half=(std::clamp)(horizontalFov,35.f,110.f)*Pi/360;
    // 78% of the view height leaves room for the top tabs and bottom controls.
    return height*.5f*(std::max)(1.f,aspect)/(std::tan(half)*.78f);
}
}
