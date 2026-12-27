OUROBOROS UI  •  FORGED INVENTORY  •  FIX 62 R60
Skyrim Special Edition / Anniversary Edition 1.6.1170

Opening the preview
Open PC-Preview/START.html and choose Inventory. The browser preview works offline. It opens a centered inventory over an illustrated valley. Skyrim uses the live game world and the equipped actor.

Changes
The inventory uses a weathered three-dimensional dragon alcove, black worn leather, ten square equipment sockets, six illustrated category buttons, colored resource bars, and the sword-hand crest. The same outer rim is used in Inventory, Magic, Active Effects, Journal, General Stats and System. The world map and skill tree use the entire game viewport. The seven tabs sit at its top edge on a Norse engraving with transparent edges. The original UI font, party navigation and selected-tab icon with dots remain available. Interior transitions are parked. The intro, START handoff, main menu, loading and caustic effects use their existing controllers.

Using the inventory
The backpack opens directly on the 12 by 22 placement board. All 264 cells fit on one screen. Locked cells carry a red X. The player starts with 132 unlocked cells. Each permanent Stamina level-up opens the next four cells from left to right, up to 264 after 33 investments. A temporary Carry Slots effect can open additional cells while it lasts.

Quest Items and Keys share the left side of the player inventory. Quest Items sits above Keys with one slim divider. The main backpack sits to their right. The two special stores use their own placements and do not count against Carry Slots. Skyrim routes a quest-marked key to Keys, and other quest-marked instances to Quest Items. Companions show their own inventory. The six category buttons emphasize matching items at their actual coordinates. All Items clears the emphasis. A multi-cell item occupies its complete footprint in every category. In the HTML, click an item and then an open location to move it. Use right-click to equip or Space for keyboard pickup and placement. Skyrim uses the existing equip, inspect, favourite, move and context-menu bindings. In the preview, use Preview tools → Stamina level-ups to try the unlocks.

Carry Slots shows occupied and unlocked slots. Companion records show occupied slots where a comparable capacity is unavailable. Click Carry Slots for accessories and loadouts. Click the sword-hand crest for experience, resistances, regeneration and gold. Each of the ten equipment squares has its own hit target. The browser uses item and character fixtures. Skyrim displays the actual actor. Recognized base-game items use the illustrated set. Other items, including modded equipment, retain their own captured models.

Building and installing
Full source ZIP: extract the whole ZIP into a new folder. Run RUN-ME.bat inside Ouroboros_UI_Fix62_Full_Source on Windows to build the complete FOMOD. The output is dist/Ouroboros_UI_PC_FOMOD.zip.
R59-to-R60 source update: merge the project folder from the update with a complete R59 source tree, replacing matching files. Run BUILD-R60-UPDATE.bat on Windows. Install dist/Ouroboros_R60_Game_Update.zip after the base mod and select your existing material.
The build uses Visual Studio 2022 C++ tools, the Windows SDK, CMake and Git. The first build downloads its pinned dependencies. These source downloads do not include a rebuilt Skyrim DLL.

Art and validation
authoring/material-source/r60/ contains the reference, editable atlas inputs, weathered alcove, character, valley, leather and wardrobe masters. The inventory arch has an open center that shows the scene around the character. The leather outside the arch and the stone dais are opaque. Runtime UI text and equipment are separate from the housing.
With Node 20+ and sharp available, run node authoring/build_forged_art.cjs to export artwork. Run python authoring/build_forged_frame.py for the shared Scaleform frame. Run python authoring/build_preview_r53.py to rebuild the three offline previews. The 1672 by 941 landscape master is resampled for the backdrop. The art pipeline exports a 3840 by 2160 valley and a 3032 by 1600 inventory plate for the centered panel at 4K.
The neutral finish preserves the dimensions and alpha of existing inventory art. Ultra Silver uses the bright silver tab backing. Silver has a quieter finish and Crimson carries the same engraving in crimson and silver. The map preview shows the valley and the perk preview shows a star field. Skyrim supplies the actual world map and installed perk records.
Run node tests/side_storage_fullscreen.browser.cjs and node tests/forged_r60.browser.cjs with Playwright available. Set CHROMIUM_PATH to a desktop Chromium binary if needed. The portable C++ tests are in native/GridInventory/tests. The Windows plugin and in-game rendering require local validation.
