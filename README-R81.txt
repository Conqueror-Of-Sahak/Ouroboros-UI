OUROBOROS UI R81 — ORIGINAL MENU ASSETS

This is the complete source and asset delivery for the approved menu artwork
integration. It includes compiled menu SWFs. It is not a tested native release.

WHAT CHANGED
29 newly generated original PNGs replace the retired menu artwork: one shared
outer frame, six independent tab icons, portrait/equipment/stat surrounds,
banner, hanging book, pedestal, XP/resistance parts, divider, black leather,
ten questline panoramas, lock and tooltip ink. The same complete frame serves
Inventory, Magic, Journal, System and Stats. The source PNG bytes are preserved
in both runtime owners; uniform placement uses the complete image. No approved
menu screenshot is chopped into replacement components.

The approved tall left grid, central character aperture and pedestal, party
above the character, right stats, hanging quest/key book and one ring remain.
Equipment and portrait bottoms fade; tab ink lies over the top frame. The live
quest, inventory, spell, item-model and control owners remain in place.

Menu backgrounds now use one new black leather material. Saved background or
per-component artwork styles cannot replace it. Old material options, retired
assets and their unused reference copies were removed. The build verifies the
new original hashes and rejects retired paths or renamed retired artwork.
The old background generators/restoration entry points are blocked.

The 2K texture upload ceiling no longer causes the new assets to be treated as
unrecognized legacy textures. No new blur filter is applied to the originals.
Actual native dimensions are recorded in authoring/original-assets-r81.json.
For clarity: the frame is 1672 x 941, quest panoramas are 2172 x 724, and other
components have their own native sizes. These are not all 2K images and were
not enlarged and relabelled as 2K. Final perceived sharpness still needs a
rendered review at the target resolution.

CONTROLS RETAINED
D-pad selects grid, party, equipment and the quest/key book. The first item is
selected on open. X equips; A moves; Y favourites; Item actions opens actions;
left-stick click poses. RT/LT equip weapons to right/left hands. Right-stick
click shows details. Five centered footer prompts remain. No undress, rotate,
D-pad, B-close or party trigger prompts were reintroduced.

VERIFIED HERE
- 58 runtime copies match the 29 originals byte for byte and decode correctly.
- Current retired assets are absent; missing originals and renamed retired
  copies are rejected by the asset gate.
- 42 portable native regression executables pass. Production artwork geometry
  also passes 32 complete-image/aspect checks and rejects missing fallbacks.
- 18 grid/navigation/quest-book/dialogue tests and 4 tooltip tests pass.
- 102 standalone scripts and 89 executable blocks in each full preview parse.
  All checked relative asset URLs exist; the preview source image loader passes.
- Menu controller, full frame/material libraries and ten quest libraries compile.
- All 576 supported installer combinations pass source/package validation.

LIMITS THAT STILL REQUIRE WINDOWS
The full SKSE DLL build, vanilla-font extraction and actual Skyrim rendering,
controller/live-data and performance checks have not run. Two native checks
require full ImGui or Windows D3DCompiler. One older main-menu animation test
fails identically in untouched R80 and R81; its details are recorded in
 docs/qa-r81/preexisting-animation-test.json. Main-menu behavior was not changed
to satisfy that pre-existing test.

Automatic approval review blocked the local browser preview, so no browser or
Skyrim screenshot is claimed. Source checks and static artwork inspection do
not substitute for that visual verification.

Existing native feature gaps remain documented: independent thumbnails for
every save row, extra concept-only save metadata, and the deferred HUD objective
line have no new native providers in this release. The selected save screenshot
continues to use the game-owned provider.

BUILD AND INSTALL
Use Windows with Skyrim AE/SKSE and the project's Visual Studio C++/CMake/vcpkg
requirements. RUN-ME.bat performs the full build and gives specific missing
prerequisite errors. It creates:
 dist/Ouroboros_UI_R81_Original_Menu_Assets_FOMOD.zip
Install that generated archive through MO2. Replace the old Ouroboros mod so
unused files cannot survive a merge. Do not install these source parts as mods.

SOURCE ORGANIZATION
START-HERE.txt is the current entry point; older revision documents describe
history. SOURCE-MANIFEST.json and SOURCE-FILES-SHA256.json describe this exact
source delivery. The old Fix62 preview filenames remain for compatibility;
PC-Preview/START.html opens the current content. No previous archive is needed.
