Ouroboros UI R58  |  Ultra Silver
Skyrim AE 1.6.1170  |  Update for the complete R57 source

Use the preview
Extract this ZIP and merge Ouroboros_UI_Fix62_Full_Source into your existing R57 folder. Replace matching files.
Open PC-Preview/START.html, choose Ultra Silver and select Inventory. The browser preview works offline.
Inventory-Preview-4K.jpg is a screenshot of the working HTML at 3840 x 2160.

What changed
* The backpack has one opaque backing made from your exact Weathered Nordic leather weave. Its upright centre crop uses 30% of the original RGB brightness. The grain and corner relief follow the entire board. Every equipment slot has a different crop of plain hide at the same brightness.
* The 12 by 22 backpack, ten equipment slots, 3D character placement, party switching, locked cells, controller navigation, context actions and per-placement artwork choices follow R57.
* The full-screen 3840 x 2160 leather uses 20% brightness. Inventory, Magic and the three pause pages share it. Loading uses the same artwork with its moving water-light response. The supplied leather photograph is 1672 x 941. Full-screen UHD is a high-quality resample. Individual pieces are exported for the screen area they occupy.
* The slim window and footer use the existing Ultra Silver HUD metal. The new character surround uses an open silver arch. The stats sheet uses the actual three potion housing arches, a live portrait and meters, separately spaced captions and a narrow metal sill at the bottom.
* Carry Slots on the stats card and the slots footer read the same occupied and available cells. A companion shows occupied slots. The inspection tooltip shows occupied footprint and accounts for shaped items in game.
* The artwork chooser uses the active edition. Select Inventory artwork from Preview tools to change individual pieces and contact-shadow strength.
* Inventory and Magic use the Journal fog renderer. The surface under the grid is independent of the changing content. Standard desktop sizes load smaller texture projections. Magic reuses its mounted controls during duplicate scene and prompt refreshes.
* Loading retains its original animation/controller, 96-frame water sequence and moving highlights. The new leather response covers the screen. The regular HUD, title animation and main-menu assets are the R57 originals.

Build the game update
From the merged folder on Windows, run BUILD-R58-UPDATE.bat with the R57 build prerequisites (Visual Studio 2022 C++ build tools, Windows SDK, Git, CMake).
Install dist/Ouroboros_R58_Game_Update.zip after R57 in your mod manager. Select Ultra Silver. The download you received is a source update with a working HTML preview. The Windows build produces the game DLL and installable FOMOD.
The in-game character and save data come from Skyrim. The offline preview uses the sample player and party.

Source and verification
Art masters are in authoring/material-source/r58. Rebuild the material PNGs and journal cover with authoring/build_ultra_r58.py, then the remaining Ultra Silver Scaleform artwork with authoring/build_ultra_movies_r58.py. Run authoring/build_preview_r53.py to regenerate the offline preview entries.
Run tests/ultra_materials_r58.py to compare the source and delivered texture pixels exactly. Source manifests list the SHA-256 hashes for the merged R58 tree.
