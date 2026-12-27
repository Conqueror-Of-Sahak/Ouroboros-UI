Ouroboros UI | R60 Clarity | Single-page Stamina backpack

Source update
Merge the Ouroboros_UI_Fix62_Full_Source folder into your R60 Clarity full source and replace matching files. Inside the merged folder, open PC-Preview/START.html, choose your material and select Inventory. For Skyrim, run BUILD-R60-UPDATE.bat on Windows. Install dist/Ouroboros_R60_Game_Update.zip after the base mod.

Full source
The full-source release already includes this change. Extract the entire ZIP, then open Ouroboros_UI_Fix62_Full_Source/PC-Preview/START.html. Run RUN-ME.bat inside the project on Windows to build the full FOMOD.

Inventory
The backpack uses one 12-column by 22-row board. Each permanent Stamina level-up unlocks four physical slots. At the start, 132 of 264 slots are usable. Sealed cells display a dark red X and reject placement. Items retain their physical sizes and positions when using categories. Selecting All items clears the category emphasis. Quest Items and Keys occupy separate grids to the left of the backpack. The game uses its existing storage records and saves. Special items do not consume the backpack slots reported on the character sheet. The sample backpack uses 121 slots. A steel plate cuirass weighing 38 occupies 5 × 5, a heavy greatsword 2 × 5, and a single stack of arrows 1 × 4. The Field Journal and Dwemer Key stay in their separate grids. The preview’s Stamina value and grid use the same investment setting. Temporary carry bonuses expire independently.

Verification
Open Preview tools in the offline preview. Set Stamina level-ups to 1 to open slots 133–136, to 2 to open 137–140, or to 33 to open the entire board. The three preview editions are included. tests/stamina_board.browser.cjs covers every threshold, placement before and after unlocking, the rendered X marks, and bonus expiry. The Windows SKSE plugin must be built locally. Skyrim was not run for this release.
