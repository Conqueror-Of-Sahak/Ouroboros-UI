#pragma once
#include "ui/OuroborosLayout.h"
struct ImDrawList;
namespace FUI::OuroborosConstellationArt {
// Reads the installed game's skydome through BSModelDB. No StatsMenu is opened
// and no Bethesda assets are redistributed with the source build.
bool Draw(ImDrawList*, RE::ActorValue, OuroborosLayout::Rect, float opacity);
void Sky(ImDrawList*, OuroborosLayout::Rect, float time);
}
