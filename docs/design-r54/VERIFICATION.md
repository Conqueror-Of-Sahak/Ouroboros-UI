# R54 verification

System, Journal and General Stats use one stationary cover. The approved R53 Journal image is the brightness reference. Each RGB channel was multiplied by 0.20 and rounded to the nearest 8-bit value. All 3,213,056 pixels were checked. The darkening is baked into the artwork so it does not change the opacity or color of any labels, selections, frames or prompts.

The three material builds contain identical compiled copies of `Interface/Ouroboros/journal_panel.swf`. The panel contains one bitmap and one placed shape. It has the R53 stage dimensions and texture alignment, with no per-frame script or tab-dependent layer. The decoded game bitmap and the PNG used by the three offline previews have identical opaque pixels.

Chromium opened the published R53 and updated HTML from disk in Ultra Silver at 2560 × 1440, Silver at 1920 × 1080 and Crimson at 1280 × 720. It switched from Journal to General Stats to System and back to Journal through the actual navigation buttons. Within each material, captures of the background were identical on all four visits. The same background and outer-frame elements remained present during sampled animation frames. With both releases shown over a common test backing, the foreground pixels matched R53 on each page. The live background inside the frame matched 20% of the earlier Journal within two rendered RGB levels, including texture sampling.

The 295 JavaScript checks passed. The full installer validator accepted all 8,640 option combinations. The existing portal lighting and fast Inventory/Magic transition tests also passed. The R54 update installs a single game file. SHA-256 checks compare the merged project to R53 and verify the identical outputs for every skin. Live Skyrim and the Windows cleanup script were not run.

To repeat the game-art check from the project folder, run `python tests/shared_pause_r54.py --r53 ORIGINAL_R53_SOURCE`. For the UI comparisons, run `node tests/shared_pause_r54.browser.cjs CHROMIUM ORIGINAL_R53_SOURCE SCREENSHOT_FOLDER` and pass `--screenshots SCREENSHOT_FOLDER` to the Python check.
