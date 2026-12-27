Ouroboros UI R57 | Slim inventory
Skyrim AE 1.6.1170 | 0.62.57.0 | Source update for R56

Preview
Merge Ouroboros_UI_Fix62_Full_Source over your R56 source folder and replace
matching files. Open PC-Preview/START.html and select Inventory. Inventory-Preview.png in the outer ZIP is a screenshot of this HTML at 1203 x 655.
Preview tools opens the existing scene and material controls. The Prompts
selector switches keyboard/gamepad hints manually.

Changelog
* The preview fits all 12 columns, 22 rows, ten equipment sockets, character,
  stats and nine inventory controls into a short desktop window. The header
  has clearer neighbour labels and thinner key hints. The footer uses larger
  action text. The character sample no longer contains a second Rotate hint.
* Socket grounds still use the same 80% darkened silver as the board. Their
  edges fade into the surround; thin metal corners and contact shadows define
  each socket. Slim selection lines replace thousands of decorative SVG parts.
* The stats frame uses the actual approved, framed Norse carving, with both
  lower corners visible. Its original raster is 490 x 124. Compact stats have
  separate label and value rows, extra space for Level/EXP and distinct
  regeneration lines. Gold, Slots and current party-member data remain live.
* Hover or focus an item or socket to inspect it. In the interactive preview
  you can equip/unequip, move items, favourite, drop/recover and save or apply
  two sample loadouts. Placing an item checks its footprint, occupied cells and
  locked cells. Escape/B cancels a held item before closing the inventory.
  Closing Item Actions returns focus to its source. Controller input has a
  single owner in Inventory. Followers can be selected beyond the first page.
* The preview version label reflects the current build. The targeted Windows
  builder cleans the two retired R56 textures from source only when their
  contents match the original release. Earlier source cleanup is available
  through the existing APPLY-R53-CLEANUP.bat.

Skyrim
On Windows extract the source to a non-system drive. With VS 2022 C++ Build
Tools, the Windows SDK, Git and CMake installed, run BUILD-R57-UPDATE.bat.
Install dist/Ouroboros_R57_Game_Update.zip with your mod manager after R56
and select your existing material. This cumulative inventory builder can also
be used for a game installation over R55 or R54. The outer archive contains
the source update and builder, not a prebuilt x64 DLL.

Verification
Checked the shipping HTML at 1203x655, 1280x720, 1440p and 4K, plus narrow
desktop and fullscreen layouts. Tested player and follower inspection, item
actions, equipment slots, modal return and emulated standard gamepad input.
Checked the portable native inventory renderer, packing, input bindings and
fog capture. The browser uses sample inventory data and a character image.
The Windows DLL and engine-backed Skyrim operations still need a live test.
