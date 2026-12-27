// Adapted from Inventory Reforged 1.5.0 by LayMovi, GPL-3.0.
// https://www.nexusmods.com/skyrimspecialedition/mods/195826
// Ouroboros changes: isolated menu-only view; no Inventory Reforged runtime dependency.
#pragma once
namespace FUI::OuroborosCharacterCopy {
RE::NiPointer<RE::NiAVObject> Body(RE::NiAVObject& body);
void Release(RE::NiPointer<RE::NiAVObject>& copy);
std::size_t Makeup(RE::NiAVObject& body);
}
