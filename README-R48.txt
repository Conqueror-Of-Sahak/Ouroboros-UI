Ouroboros UI R48
Shared menu window and painted icons
Skyrim SE/AE PC 1.6.1170  |  package 0.62.48.0

Inventory, Magic, Perk Tree, Map, Journal, General Stats and System share one
outer frame, one header and one set of fitted window coordinates. The rail
and its material stay in place through a change of page. A local menu change
compares the previous UI layer with the destination, so identical drawn
pixels stay fixed. The desktop preview compares the old and new controls at their screen
positions. It animates disappearing and appearing artwork separately. The exterior
frame, game world, 3D models and cursor are outside the fog layer.

Inventory uses the supplied painting of a hand holding the bronze-hilt sword.
Magic, Perk Tree and Map use their companion paintings. Journal, General
Stats and System use new gouache-style art made from the same reference.
The Player tab shows the silver serpent biting its tail. The detail portrait
below the party selector still shows the selected character.

One emblem sits below the current menu title. Seven round controls mark the
menu order. A brighter dot follows the selection. Click a dot or a neighbouring
menu name, or cycle with LB/RB or the configured keyboard bindings.

Build and install
1. Extract the complete R48 source. For the split distribution, extract all
   six ZIPs into the same empty folder. If you have the R46 source, extract
   the R46-to-R48 update alongside that project and replace matching files.
2. Install Visual Studio 2022 C++ Build Tools with Desktop development with C++,
   CMake 3.25+ and Git. Have Skyrim - Interface.bsa available for game fonts.
3. Run RUN-ME.bat. Check the R48 banner. After SUCCESS, install
   dist/Ouroboros_UI_PC_FOMOD.zip with MO2.
4. The desktop preview opens from PC-Preview/START.html after extraction.

Artwork and verification
authoring/material-source/r47 contains the new paintings, reference mapping
and generation prompts. The four original paintings are in the existing
authoring/approved-art-source folder. The supplied Inventory PNG and the
runtime texture are byte-for-byte identical. For repeatable asset, navigation
and package checks, see docs/design-r48/VERIFICATION.md.

Inventory and controls
The left board has 12 columns and 22 rows. Its 264 cells include 132 base
cells. Each permanent stamina investment unlocks four more, up to capacity.
Temporary carry effects still use the existing capacity logic. Saved items
that no longer fit their previous coordinates use the original repacker.
Exceptional scripted overflow still fits on screen. Hover an item for details.
The right-side backpack stat opens equipment and loadouts, including the
second ring. Follower equipment is inspected through its own actor snapshot.

The seven menu destinations are Inventory, Magic, Perk Tree, Map, Journal,
General Stats and System. Keyboard defaults are Num 5 and Num 8. Edit
KeyboardTabPrevious / KeyboardTabNext in Data/SKSE/Plugins/OuroborosMenuControls.ini
to change the bindings. The prompts reflect the active input device.

The hero has five equipment fittings per side. The right rail shows a cape
when a non-core armour item's name or editor ID identifies a cape, cloak or
mantle, or uses the slot 46 fallback. The lower left shows a shoulder piece
when identified, then another worn accessory. Core armour, jewellery and
weapons keep their existing owners. Name matches are English and editor-ID
matches also work with localised display names. Actual game captures take
precedence over authored placeholder art.

