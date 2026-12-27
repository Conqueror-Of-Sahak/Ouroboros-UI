#pragma once
#include <algorithm>
#include <cmath>

namespace FUI::OuroborosInventoryReveal {
struct Sample { bool active; float content, fog, drift; };
inline Sample At(float age, float duration) {
    if (!std::isfinite(age) || !std::isfinite(duration) || duration <= 0 || age < 0 || age >= duration)
        return {false, 1, 0, 1};
    const float t = (std::clamp)(age / duration, 0.0f, 1.0f);
    const float eased = t * t * (3.0f - 2.0f * t);
    return {true, eased, .72f * (1.0f - eased), eased};
}
}
