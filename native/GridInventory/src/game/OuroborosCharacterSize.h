// Adapted from Inventory Reforged 1.5.0 by LayMovi, GPL-3.0.
// https://www.nexusmods.com/skyrimspecialedition/mods/195826
// Ouroboros changes: isolated menu-only view; no Inventory Reforged runtime dependency.
#pragma once

// How much room the player takes standing straight, in units of the game world
// A character is measured once and the result is kept under the hash of that character
namespace FUI::OuroborosCharacterSize
{
	struct Size
	{
		float height;
		float width;
	};

	Size Of(RE::Actor& a_player, RE::NiAVObject& a_body);
}
