Ouroboros UI R46
Magic, Journal, General Stats and System
Skyrim SE/AE PC 1.6.1170  |  package 0.62.46.0

Open PC-Preview/START.html after extracting the source. Each material has
direct links to Inventory, Magic, Journal, General Stats and System.

Magic features five individually painted interpretations of Skyrim's original
spell-tome school sigils. Each has a Middle-earth-inspired silver finish.
The school list and record fallback share one native texture. Spells, powers
and shouts show their own text-only metadata. The framed spell viewport uses
Skyrim's Inventory3D renderer. Desktop entries are labelled sample records.

Journal, General Stats and System use the weathered-silver trim and focus art.
Original quest ornaments follow the selected quest. SkyUI owns quest tracking,
statistics, Save/Load, Settings, Controls, Mod Configuration and confirmations.

Build and install
1. Extract all six full-source parts into the same fresh folder on a writable
   non-system drive. If you already have the complete R45 source, extract the
   R45-to-R46 source update alongside its project folder and replace matching
   files. Both methods produce the same complete project.
2. Install Visual Studio 2022 C++ Build Tools with Desktop development with C++,
   CMake 3.25+ and Git. Keep Skyrim - Interface.bsa available for the game fonts.
3. Open RUN-ME.bat in Ouroboros_UI_Fix62_Full_Source. The banner must show R46.
4. After SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip with MO2.

Source and checks
authoring/material-source/r46 contains the art masters, prompts and sources.
authoring/build_menu_art_r46.py rebuilds the art. authoring/build_preview_r46.py
updates all three browser entries. docs/design-r46 contains the verification
record and full-size layout renders. The Windows DLL and Skyrim runtime were
not exercised for this release.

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

