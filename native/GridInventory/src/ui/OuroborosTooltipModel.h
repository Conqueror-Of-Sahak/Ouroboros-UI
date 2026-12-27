#pragma once
#include "ui/OuroborosTooltipModelRules.h"
#include "ui/OuroborosTooltipLayout.h"
struct ImDrawList;

namespace FUI::OuroborosTooltipModel {
using Selection=OuroborosTooltipModelRules::Selection;
// The caller supplies the selected inventory owner and unit, never a cached
// sprite or a raw ExtraDataList pointer. Slot 0 is hovered; slot 1 is equipped.
void Select(unsigned slot,const Selection& selection);
void Focus(unsigned slot);
void SetRotationRate(unsigned slot,float degreesPerSecond);
bool PrepareFrame(bool sceneAvailable);
bool OwnsScene();
void HarvestFrame();
bool Draw(ImDrawList* draw,unsigned slot,OuroborosTooltipLayout::Rect box);
const char* Status(unsigned slot);
void Reset();
}
