#pragma once
#include <imgui.h>
#include "ui/Theme.h"
#include "ui/Sfx.h"

namespace FUI::OuroborosGridPager {
inline bool Button(const char* id,const char* label,bool enabled) {
    const float scale=Theme::Scale();
    ImGui::PushFont(ImGui::GetFont(),Theme::SnapAbs(ImGui::GetFontSize()*1.4f));
    const ImVec2 size(94*scale,36.4f*scale);
    ImGui::BeginDisabled(!enabled);
    const ImVec4 clear(0,0,0,0);
    ImGui::PushStyleColor(ImGuiCol_Button,clear);
    ImGui::PushStyleColor(ImGuiCol_ButtonHovered,clear);
    ImGui::PushStyleColor(ImGuiCol_ButtonActive,clear);
    ImGui::PushStyleVar(ImGuiStyleVar_FrameBorderSize,0);
    const bool pressed=ImGui::Button(id,size);
    ImGui::PopStyleVar();ImGui::PopStyleColor(3);
    auto* dl=ImGui::GetWindowDrawList();
    const auto lo=ImGui::GetItemRectMin(),hi=ImGui::GetItemRectMax();
    Theme::RasterPlaque(dl,lo,hi,false,enabled&&ImGui::IsItemHovered(),ImGui::IsItemActive());
    const auto text=ImGui::CalcTextSize(label);
    dl->AddText({lo.x+(hi.x-lo.x-text.x)*.5f,lo.y+(hi.y-lo.y-text.y)*.5f},
                IM_COL32(255,255,255,enabled?255:110),label);
    ImGui::PopFont();
    ImGui::EndDisabled();
    if(pressed) Sfx::SelectOn();
    return pressed;
}
}
