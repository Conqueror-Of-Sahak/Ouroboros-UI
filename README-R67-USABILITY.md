# Ouroboros R67 usability patch over R64 / R66-R

This is a **cumulative source overlay**: extract this patch into the fully
extracted R64 source root (next to RUN-ME.bat). It includes every file from the
reconstructed R66-R patch plus the R67 usability adjustments. No separate
R65 or R66-R overlay is required if you start with the complete R64 source.

## Magic
- Removed all spell-list thumbnail icons (including fallback icon glyphs)
  in native C++ and browser preview; left school emblems preserved.
- Spell names now begin at the original vacant icon column, use one font
  rather than literal screenshot captions, and dynamically shrink to fit.
- Spell costs are always live from the installed Skyrim records (not baked).
- D-pad Up/Down switches the vertically arranged magic category list; left
  stick Up/Down selects spells; LT/RT continue to equip left/right hands.
- Native gamepad footer first two hints are redrawn with explicit up/down
  direction triangles; other controller controls are unchanged.

## Inventory and rarity tooltips
- 'Jewellery · Ring' and 'Jewellery · Amulet' text suppressed; names and
  equipment slot already communicate their type.
- The 'Enchantment points' footer is removed. The old figure came from a
  custom rarity score, **not** the Skyrim item enchantment system. Actual
  enchantment effect descriptions and weapon charge remain displayed.
- Separate cleaned copies of the five original rarity plates are provided.
  The original R63 art and all frame metal/ornaments remain in the source.
- Title/body/rarity sizes are aligned to a 66/46/49 source-pixel hierarchy.
- Titles auto-fit before the body uses an overflow fallback. Item names
  retain source capitalisation instead of forced uppercase.

## Building
Run `RUN-ME.bat` inside the merged source root. The expected build output is `Ouroboros_UI_R67_Magic_Tooltip_Usability_FOMOD.zip`.

## Limits
The preview is an offline interactive fixture, not a Skyrim screenshot.
No Windows SKSE/D3D DLL is compiled and no in-game testing has occurred.
The R66-R predecessor was independently reconstructed, not a byte-identical
copy of the original R66. No player HUD files are edited.
