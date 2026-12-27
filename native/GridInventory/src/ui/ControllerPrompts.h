#pragma once
#include <cstdint>
#include <string_view>

namespace FUI::ControllerPrompts {
// RGB values, independent of ImGui's packed channel order. Keyboard A/D and
// other letter keys remain white; only an active gamepad uses face colours.
constexpr std::uint32_t Colour(std::string_view key, bool gamepad)
{
    if (gamepad) {
        if (key=="A") return 0x64D666;
        if (key=="B") return 0xEE5056;
        if (key=="X") return 0x56A4F4;
        if (key=="Y") return 0xF2CA4A;
    }
    return 0xFFFFFF;
}
}
