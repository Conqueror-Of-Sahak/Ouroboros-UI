#pragma once
#include "game/OuroborosPortraitRules.h"
#include <functional>

namespace FUI::OuroborosCharacterScene {
// Tick is called from AdvanceMovie. Render is called once in PostDisplay,
// after item captures and before the ImGui windows and milestone portraits.
void Tick(RE::Actor& actor, bool worldPose);
void SetInput(float x,float y);
void ResetView();
void Reset();
void Invalidate(RE::FormID actor);
bool Render();
OuroborosPortraitRules::Crop PortraitCrop();
void Visit(RE::NiAVObject& root, const std::function<void(RE::NiAVObject&)>& visit);
}
