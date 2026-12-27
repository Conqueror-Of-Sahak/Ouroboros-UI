#pragma once
#include <algorithm>
#include <cmath>
#include <numbers>
#include <optional>

namespace OuroborosNavigation {
// Shared 1400 x 1400 art coordinates. Prisma draws the frame, native HUD
// draws installed marker symbols in the same circle. Glyphs scale uniformly.
constexpr double ArtSize = 1400., ArtHeight = 1400., CenterX = 700., CenterY = 700.;
constexpr double RadiusX = 334., RadiusY = 334., MaxGlyphArtSize = 112.;
struct Point { double x, y; };
inline double Wrap(double degrees) {
    return std::isfinite(degrees) ? std::fmod(std::fmod(degrees, 360.) + 360., 360.) : 0.;
}
inline std::optional<double> Heading(double x, double zero, double full) {
    if (!std::isfinite(x) || !std::isfinite(zero) || !std::isfinite(full) || std::abs(full-zero)<1.) return {};
    return Wrap((x-zero)*360./(full-zero));
}
inline Point Position(double bearing, double heading) {
    const double a = Wrap(bearing-heading)*std::numbers::pi/180.;
    return {CenterX+RadiusX*std::sin(a), CenterY-RadiusY*std::cos(a)};
}
inline double GlyphScale(double width, double height, double nativeScale, double artScale, double designSize) {
    if (!std::isfinite(width) || !std::isfinite(height) || !std::isfinite(nativeScale) ||
        width<=0 || height<=0 || nativeScale<=0 || !std::isfinite(artScale) ||
        !std::isfinite(designSize) || artScale<=0 || designSize<=0) return 0.;
    // Marker size is in screen design pixels, independent of the housing.
    // Cap to the measured clear track so custom INIs cannot clip the glyphs.
    const double size=std::min(MaxGlyphArtSize,designSize/artScale);
    return size/std::max(width,height)*std::clamp(nativeScale/100.,.9,1.);
}
inline bool ValidBar(double left, double top, double right, double bottom) {
    return std::isfinite(left) && std::isfinite(top) && std::isfinite(right) && std::isfinite(bottom) &&
        right-left >= 1. && right-left <= 4000. && bottom-top >= .1 && bottom-top <= 500.;
}
}
