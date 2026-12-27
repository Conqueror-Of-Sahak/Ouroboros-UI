#pragma once
#include "ui/OuroborosLayout.h"
namespace FUI::OuroborosPlayerView {
void Begin();
void End();
void Tick();
bool Render();
bool OnThumbstick(float x,float y);
void OnEquip(RE::FormID actor);
void CyclePose();
void Draw(const OuroborosLayout::Layout& layout);
}
