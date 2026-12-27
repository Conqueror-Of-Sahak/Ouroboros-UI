#pragma once

#include "ui/OuroborosLayout.h"
#include <imgui.h>

namespace FUI::OuroborosTabBar
{
    // Submit into the CURRENT inventory window. A second top-level window
    // behind the transparent inventory rectangle could never receive hover.
    // The paint callback and InvisibleButton share the exact same rectangle.
    template <std::size_t N, class Paint>
    int Draw(const std::array<OuroborosLayout::Rect, N>& tabs, bool enabled, Paint paint)
    {
        int selected = -1;
        ImGui::BeginDisabled(!enabled);
        ImGui::PushID("OuroborosPages");
        for (std::size_t i = 0; i < N; ++i) {
            const auto& r = tabs[i];
            ImGui::PushID(static_cast<int>(i));
            ImGui::SetCursorScreenPos({r.x, r.y});
            const bool clicked = ImGui::InvisibleButton("page", {r.w, r.h});
            const bool hovered = ImGui::IsItemHovered();
            const bool held = ImGui::IsItemActive() &&
                              ImGui::IsMouseDown(ImGuiMouseButton_Left);
            paint(i, r, hovered, held);
            // Every tab is a destination. The old `i != 0` guard made
            // BACKPACK paint like a button while silently discarding its
            // click after SPELLS or SKILLS had become active.
            if (clicked) selected = static_cast<int>(i);
            ImGui::PopID();
        }
        ImGui::PopID();
        ImGui::EndDisabled();
        return selected;
    }
}
