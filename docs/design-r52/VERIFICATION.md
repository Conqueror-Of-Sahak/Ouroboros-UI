# R52 verification

The shipping Inventory panel was compared with the supplied screenshot and exercised inside all three desktop materials. The source artwork, its crop coordinates and the field map are in `authoring/material-source/r52`.

## Visual registration and interaction

- The sheet occupies 640 × 661 source pixels. The HTML and native renderers use the same layout and uniform scale. The portrait, gauges, name, level, numerical fields and tooltips use separate layers.
- With contact shadows Off, 97.53% of 304,898 checked opaque static pixels in the rendered HTML matched the reference within three levels per color channel. The check covered fixed legends, metal and symbols. It excluded the live fields, portrait, and meter fills. Soft and Deep were checked separately for visibility and identical placement.
- Chromium checked the actual Inventory at 1280 × 720 in Ultra Silver, 1920 × 1080 in Crimson and 2560 × 1440 in Silver. Checks cover player and follower selection, three depth settings, opening equipment from Carry Weight, navigation focus, return from Magic and preservation of the shared window. An additional 1440 × 900 run captured the reference sheet at normal play size.
- The standalone art chooser passed selection, persistence, INI export and reimport for all 53 art placements. The Restore Reference Stats control targets the 32 stat-sheet parts. The flow for the portal, its moving light, the Start handoff and Load also passed.
- All three HTML entry points parsed. The asset audit resolved 1,324 local references. The JavaScript suite passed 295 checks. Thirty-two engine-independent native test programs compiled and passed. The recording harness also compiled the revised C++ renderer and verified actual actor data, bounds, XP, weight and contact modes. The native header test covered 42 draws.

## Inventory and Magic performance

The same warmed, local Chromium 149 preview was measured at 960 × 650 with GPU acceleration disabled. Times include the intended fog animation. These are observations from this setup.

| Direction | R51 switch | R52 switch | R51 longest main-thread task | R52 longest main-thread task |
| --- | ---: | ---: | ---: | ---: |
| Inventory to Magic | 2,953 ms | 1,174 ms | 1,829 ms | 106 ms |
| Magic to Inventory | 1,323 ms | 1,111 ms | 349 ms | 60 ms |

At 1440 × 900, four alternating switches completed in 1,151–1,165 ms. A separate rapid-input/retarget test exercised the actual tab controls. It recorded zero canvas pixel readbacks during these transitions, no cloned outgoing panels, no animation on the common frame or book cover, and no transition nodes left behind.

## Reproducing the focused checks

From the merged project, run `python tests/stats_r52.py`, `python tests/inventory_art_r50.py` and `python tests/painted_navigation_r47.py` with the documented C++ and Python dependencies. With Playwright and Chromium available, run `node tests/tab_performance_r52.browser.cjs <path-to-chromium>`. The reference screenshot is included for direct comparison. The desktop uses demonstration data and the SKSE plugin queries the selected game actor.

The Windows DLL build and an in-game Skyrim session were not run in this environment. `BUILD-R52-UPDATE.bat` builds the target, checks the x64 plugin exports and writes the game update for installation after R51.
