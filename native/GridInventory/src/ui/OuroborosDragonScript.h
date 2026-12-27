#pragma once
#include "ui/OuroborosLayout.h"
struct ImDrawList;
namespace FUI::OuroborosDragonScript {
void Preload();
bool Draw(ImDrawList*,OuroborosLayout::Rect,const char* originalWord,bool unlocked);
}
