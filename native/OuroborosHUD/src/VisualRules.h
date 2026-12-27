#pragma once
#include <algorithm>
#include <cmath>
#include <string_view>

namespace OuroborosVisuals {
// Only this document belongs to the duplicate TrueFlasks NG widget. Do not
// intercept unrelated Prisma views or touch the flask gameplay configuration.
constexpr bool IsOriginalFlaskView(std::string_view path) {
    constexpr std::string_view expected = "trueflasksng/trueflaskswidgetindex.html";
    if (path.size() != expected.size()) return false;
    for (std::size_t i = 0; i < path.size(); ++i) {
        char c = path[i];
        if (c == '\\') c = '/';
        if (c >= 'A' && c <= 'Z') c += 'a' - 'A';
        if (c != expected[i]) return false;
    }
    return true;
}
constexpr const char* ViewPath(const char* original, bool suppress) {
    return original && suppress && IsOriginalFlaskView(original) ?
        "OuroborosHUD/blank-flasks.html" : original;
}
constexpr bool WidgetKey(std::string_view key) {
    if (key.empty() || key.size() > 10) return false;
    for (char c : key) if (c < '0' || c > '9') return false;
    return true;
}
struct Rect { double x = 0, y = 0, w = 0, h = 0; };
inline Rect ToStage(double x0, double y0, double x1, double y1,
                    double originX, double originY, double scale) {
    if (!std::isfinite(x0) || !std::isfinite(y0) || !std::isfinite(x1) || !std::isfinite(y1) ||
        !std::isfinite(originX) || !std::isfinite(originY) || !std::isfinite(scale) || scale <= 0) return {};
    Rect r{(std::min(x0,x1)-originX)/scale, (std::min(y0,y1)-originY)/scale,
           std::abs(x1-x0)/scale, std::abs(y1-y0)/scale};
    // Offscreen/removed clips and zero-scale transitions retain their native
    // artwork. Bounds beyond this region cannot belong to a visible HUD bar.
    if (r.w < .5 || r.h < .2 || r.w > 1800 || r.h > 200 ||
        r.x+r.w < -200 || r.y+r.h < -200 || r.x > 2120 || r.y > 1280) return {};
    return r;
}
}
