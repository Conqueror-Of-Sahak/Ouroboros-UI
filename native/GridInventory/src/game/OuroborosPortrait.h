#pragma once
#include "game/OuroborosPortraitRules.h"
#include <imgui.h>
#include "ui/OuroborosLayout.h"
#include <span>
namespace FUI::OuroborosPortrait {
void Begin();
void End();
void SelectActor(RE::FormID actor);
bool DrawActor(ImDrawList*,ImVec2 lo,ImVec2 hi,RE::FormID actor);
bool DrawFramedActor(ImDrawList*,ImVec2 lo,ImVec2 hi,RE::FormID actor,float rounding);
bool DrawMaskedActor(ImDrawList*,ImVec2 lo,ImVec2 hi,RE::FormID actor,std::span<const OuroborosLayout::Point> aperture);
bool DrawPartyActor(ImDrawList*,ImVec2 lo,ImVec2 hi,RE::FormID actor,float rounding);
unsigned CapturedLevel(RE::FormID actor);
void Tick(unsigned level,OuroborosPortraitRules::Crop crop,bool safe);
// Render thread only, before the inventory's ImGui overlay is submitted.
void Render();
bool Draw(ImDrawList* list,ImVec2 lo,ImVec2 hi);
void Save(SKSE::SerializationInterface*);
void Load(SKSE::SerializationInterface*,std::uint32_t version,std::uint32_t length);
void LoadFollower(SKSE::SerializationInterface*,std::uint32_t version,std::uint32_t length);
void Revert();
}
