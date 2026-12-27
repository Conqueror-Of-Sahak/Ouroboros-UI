# V13.1 direct-disk preview repair

This repair fixes the V13 HTML preview failing with a canvas `toDataURL` SecurityError when opened directly from disk. The preview now builds the selected material's SVG from the original image and its exact crop, without exporting a canvas that contains local-file pixels.

The finished V13 materials, silver frames, layout and rarity designs are retained. Native source, runtime assets and installer files are unchanged.

## Apply the small repair to an existing V13 source folder

1. Extract the entire `Ouroboros_V13_1_Direct_Disk_Preview_Repair.zip` into a normal folder.
2. Close open Ouroboros preview tabs.
3. Run `APPLY-UPDATE.bat`. Select your complete V13 source folder containing `RUN-ME.bat`, rather than its `PC-Preview` subfolder.
4. Wait for `UPDATE VERIFIED`, then open `PC-Preview/START.html` and choose Silver or Crimson. You can also open either finish HTML directly.

The updater checks the repair payload and unchanged V13 files before copying. It backs up replaced files in `build-recovery` and restores them if a copy fails. The repair removes no files. Keep the existing `runtime` and `installer` folders beside `PC-Preview`, because the preview uses their registered artwork.

This is the small repair for an existing complete V13 kit. It does not require another download of the seven complete-source ZIPs. For a different earlier R60 kit, use the corrected V13.1 cumulative update instead.

## Corrected complete source

The seven `Ouroboros_R60_2K_V13_1_Full_Source_Part_01_of_07.zip` through `Part_07_of_07.zip` archives already include the repair. Extract all seven ordinary ZIPs into the same destination, merging their `Ouroboros_R60_2K_Full_Source` folders. No earlier base or update is needed. Open `PC-Preview/START.html` to preview; `RUN-ME.bat` remains the Windows game-package build entry point.

## Verification

Normal-security file:// verification passed in both Silver and Crimson: fourteen material selections, twelve route visits and both START launcher links. The browser still blocks a deliberately caught local-canvas readback probe, confirming that origin security remains active. Screenshot comparisons confirm that all seven materials remain visible at the declared source crop. Both runs had no page, console or missing-file errors. Exact source hashes and the reproduced original failure are recorded in Preview-Direct-Disk-QA.json.

The repair ZIP includes a verified preview PNG as `PREVIEW-PROOF.png`. It is a browser-preview screenshot, not an in-game Skyrim capture. The native Windows build is outside this browser-only repair.
