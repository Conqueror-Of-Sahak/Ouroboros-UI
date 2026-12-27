#pragma once
#include "ui/OuroborosLayout.h"
#include <span>
struct ImDrawList;
namespace FUI::OuroborosSpellPreview {
void Select(RE::TESForm* form);
void QueueWarm(std::span<RE::TESForm* const> forms);
void HarvestFrame();
void InvalidateCaches();
bool PrepareFrame();
bool Draw(ImDrawList* draw,OuroborosLayout::Rect square);
const char* Status();
void Reset();
}
