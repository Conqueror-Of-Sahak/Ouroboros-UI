Ouroboros UI R45
Full source for Skyrim Special Edition / Anniversary Edition 1.6.1170 on Windows
Package version 0.62.45.0

Open the preview
Extract the full source and open PC-Preview/START.html. Pick Crimson, Silver
or Ultra Silver. The inventory uses sample actors and items in the desktop
preview. In Skyrim the model, item captures, portraits, stats, saves, map,
perk tree and Journal pages come from the game.

Build and install
1. Extract the source into a fresh folder on a writable non-system drive,
   such as F:\OuroborosSource. Keep the entire project folder together.
2. Install Visual Studio 2022 C++ Build Tools with Desktop development with C++,
   CMake 3.25+ and Git. The build fetches the configured native dependencies.
   Keep your installed Skyrim - Interface.bsa available for the game-font step.
3. Run RUN-ME.bat from the project root. Check that the banner reads Fix 62 R45.
4. After SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip through MO2.

Inventory and controls
The left board has 12 columns and 22 rows. Its 264 cells include 132 base
cells. Each permanent stamina investment unlocks four more, up to capacity.
Temporary carry effects still use the existing capacity logic. Saved items
that no longer fit their previous coordinates use the original repacker.
Exceptional scripted overflow still fits on screen. Hover an item for details.
The right-side backpack stat opens equipment and loadouts, including the
second ring. Follower equipment is inspected through its own actor snapshot.

Inventory, Magic, Perk Tree, Map, Journal, General Stats and System each have
a directly clickable emblem. The active title sits between the neighbouring
menu names. LB/RB wrap through the seven destinations. Keyboard defaults are
Num 5 and Num 8. Edit KeyboardTabPrevious / KeyboardTabNext in the installed
Data/SKSE/Plugins/OuroborosMenuControls.ini to change the keyboard mapping.
The prompt displays the active input device and the configured binding.

The hero has five equipment fittings per side. The right rail shows a cape
when a non-core armour item's name or editor ID identifies a cape, cloak or
mantle, or uses the slot 46 fallback. The lower left shows a shoulder piece
when identified, then another worn accessory. Core armour, jewellery and
weapons keep their existing owners. Name matches are English and editor-ID
matches also work with localised display names. Actual game captures take
precedence over authored placeholder art.

Artwork and engineering
authoring/material-source/r45 contains all three original transparent art
masters, region metadata, checksums and the reference-space layout.
authoring/build_assets_r45.py regenerates the sixteen production textures with
Python and Pillow. The installed files are in the shared GridInventory_ink
directory under runtime/10-Ouroboros-Inventory/SKSE/Plugins.
authoring/build_preview_r45.py re-embeds the editable preview modules for all
three materials. docs/design-r45 contains the visual references, asset proof
and the verification report. Native source is under native/GridInventory,
native/OuroborosHUD and native/OuroborosDialogue. Source-level installer
tests are separate from running the three DLLs in Skyrim.
