#pragma once

#include <algorithm>
#include <string_view>

namespace FUI::OuroborosEquipmentVisuals
{
    struct Size { float w, h; };

    // Artwork bounds only. Equip keeps its original slot positions, input
    // rectangles and IDs, so a smaller jewel does not become harder to select.
    [[nodiscard]] inline Size Footprint(std::string_view id, float w, float h,
                                        float unit, bool isRing = false)
    {
        Size size{w, h};
        if (isRing || id == "ringR" || id == "ringL")
            size = {unit * .42f, unit * .42f};
        else if (id == "earring")  size = {unit * .42f, unit * .55f};
        else if (id == "circlet")  size = {unit * .82f, unit * .50f};
        else if (id == "necklace") size = {unit * .62f, unit * .78f};
        else if (id == "head")     size = {unit * .90f, unit * .96f};
        else if (id == "weapon")   size = {unit * .72f, h * .94f};
        else if (id == "body")     size = {unit * .96f, h * .98f};
        else if (id == "shieldL")  size = {unit * .88f, h * .92f};
        else if (id == "gaunt")    size = {unit * .82f, h * .66f};
        else if (id == "boots")    size = {unit * .90f, h * .90f};
        else if (id == "ammo")     size = {unit * .64f, h * .96f};
        else if (id.starts_with("acc"))
            size = {unit * .72f, unit * .62f};
        return {(std::min)(w, size.w), (std::min)(h, size.h)};
    }
}
