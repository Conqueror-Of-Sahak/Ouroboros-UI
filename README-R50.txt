Ouroboros UI R50
Ironbound inventory artwork and adjustable contact shadows
Skyrim SE/AE PC 1.6.1170  |  package 0.62.50.0

Inventory artwork

The six stat arches, four resistance sockets, divider, three regeneration glyphs
and gold row are independent pieces. Choose Original, Relic or Nordic for 53
placements, including party frames, the grid, the character surround and the
ten equipment fittings. The Original character surround reproduces the approved
wide frame around the live actor. The exact sword painting and the Player
ouroboros still belong to their respective tabs.

Open PC-Preview/INVENTORY-ART.html to try each piece against the others. The
standalone chooser works offline too. Export OuroborosInventoryArt.ini and
install it at Data/SKSE/Plugins/OuroborosInventoryArt.ini. In the built game
open Inventory > Item actions > Inventory artwork. Choices made there save
directly to the same INI. Use Reload saved choices after editing it externally.
A fresh installation uses Relic stat artwork and the original character and
equipment framing. The full-inventory presets replace all 53 choices.

Contact shadows are Soft by default. Choose Off for clean artwork or Deep for
stronger contact. Small painted symbols use shadowed alpha silhouettes.
Raised frames use short inner- and outer-edge shadows. Live item captures
follow the sprite orientation, and menu icon atlases use the individual cell
UVs. The 3D character and spell previews retain the game's own lighting.
Original uses the earlier art, including open sockets where that was the
earlier design. Carry slots, regeneration, gold and other stats
come from the active player or follower. The chooser shows sample values.

The original Ouroboros Ironbound TTF supplies labels and headings at rest
and during a transition. The font is embedded before the desktop preview can
paint; special controller symbols keep their own glyphs. The regenerated
PNG sheets, transparent exports, generation prompts, renderer source and
build scripts are included under authoring/material-source/r50, authoring,
PC-Preview, native/GridInventory and runtime/10-Ouroboros-Inventory.
See docs/design-r50/VERIFICATION.md for repeatable checks and platform scope.

The main menu uses the weathered stone portal and carved Skyrim title.
Continue, New Game, Load and Quit retain native Skyrim actions. The Settings
socket adjusts the main menu's companion captions. The original press-to-
start, music, title reveal, selection and caustic animation clocks remain.
Pressing Start blends the moonlit intro into the neutral portal while the carved words remain fixed. The prompt uses the portal’s silver serif lettering.
Inventory pairs the larger active emblem with its title above seven larger dots. The smaller character name shares the left edge of the level and XP bar. The Player
selector shows the serpent while the panel below shows the selected actor.
Regeneration icons, labels and percentages have independent columns. Carry
slots has a short caption and a fitted number. The shared in-game cover is
a dark 3840 x 2160 leather texture with weathered Norse tooling.
Map keeps its native map viewport and uses the cover in the header.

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

One emblem sits beside the current menu title. Seven round controls mark the
menu order. A brighter dot follows the selection. Click a dot or a neighbouring
menu name, or cycle with LB/RB or the configured keyboard bindings.

Build and install
1. Extract the complete R50 source. For the split distribution, extract all
   six ZIPs into the same empty folder. If you have the R49 source, extract
   the R49-to-R50 update alongside that project and replace matching files.
2. Install Visual Studio 2022 C++ Build Tools with Desktop development with C++,
   CMake 3.25+ and Git. Have Skyrim - Interface.bsa available for game fonts.
3. Run RUN-ME.bat. Check the R50 banner. After SUCCESS, install
   dist/Ouroboros_UI_PC_FOMOD.zip with MO2.
4. The desktop preview opens from PC-Preview/START.html after extraction.

Artwork and verification
authoring/material-source/r49 contains the source portal, weathered cover and prompts.
authoring/material-source/r47 contains the tab paintings, reference mapping
and generation prompts. The four original paintings are in the existing
authoring/approved-art-source folder. The supplied Inventory PNG and the
runtime texture are byte-for-byte identical. For repeatable asset, navigation
and package checks, see docs/design-r49/VERIFICATION.md.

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

