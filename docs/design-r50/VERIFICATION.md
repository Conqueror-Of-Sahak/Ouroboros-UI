# R50 inventory verification

The reference layout has six arched stat cells, a resistance divider, four framed resistance medallions, three colored regeneration lines and a gold row. Gameplay supplies the values, equipped items, selected actor, portraits and 3D models. The art profile supplies decorative PNGs at 53 independently addressable positions.

| Area | Verified behavior |
| --- | --- |
| Asset output | 58 clean PNGs and corresponding Soft and Deep variants. Each shaded image has contact outside its original silhouette. Deep increases contact opacity. The centers of every open arch, socket and surround remain transparent. Four additional shadow-only masks cover legacy geometry. The button labeled Original uses the existing game symbol or open socket where the catalogue has no replacement file. |
| Native rendering | Compiled the shipping inventory art renderer against a C++20 recording adapter. Exercised the actual editor, INI save and reload, single-placement changes, a failed write, absent shadow texture fallback, legacy surround return, border tiling, all three lighting modes and the four rotated and UV-cropped silhouette taps. A separate fixture checked the actual Magic category helper and all nine atlas cells. |
| Typography and layout | The original TTF is byte-identical in authoring and both inventory font slots. Chromium measured the real text bounds in Ultra Silver at 1280 × 720, Crimson at 1920 × 1080 and Silver at 2560 × 1440. Regeneration icons clear their labels, percentages sit within their frames and each stat value fits its own arch. The outgoing text uses the same embedded Ironbound face. |
| Desktop interaction | All 53 placements and all three choices were exercised. Tested a mixed profile, per-piece isolation, lighting settings, actual INI download, valid and invalid imports, reload, tab re-entry and single shared frame ownership. The full desktop preview uses the same choices as the standalone chooser. |
| Animation and source scope | The AVM1 compiler rebuilt the three materials. Compared the new compiled movies to R49. Only the ThemeLive, TitleScreen and MainMenu class bodies changed. The caustics, book cover, selected sword painting, Player serpent and registered portal intro/title bitmaps match R49 byte for byte. Fog-flow checks cover page changes, rapid retargeting, shared artwork, zero idle passes and the original animation schedule. |
| Build and packaging | 293 JavaScript checks, 32 portable C++ programs and all 8,640 installer combinations passed. The three desktop entry points parse 186 scripts and resolve 1,324 local artwork references. |

The compilation and browser checks ran on Linux. A Windows SKSE DLL build and a session in Skyrim 1.6.1170 are still needed for in-engine confirmation of final visual weight, live portraits, controller interaction and the Scaleform filter.

## Reproduce

From the project root, with Pillow, NumPy, Node, Playwright, Chromium and a C++20 compiler available:

```sh
python authoring/build_inventory_art_r50.py
python authoring/build_preview_r50.py --standalone /path/to/Ouroboros_R50_Inventory_Art_Chooser.html
python tests/inventory_art_r50.py --r49 /path/to/Ouroboros_R49_Full_Source.zip
node --test tests/inventory-art-r50.test.cjs tests/menu-theme.test.cjs
node tests/inventory_art_r50.browser.cjs /path/to/chromium /path/to/Ouroboros_R50_Inventory_Art_Chooser.html
python tests/menu_interiors_r46.py
python tests/design_r45_native.py
python tests/run_native_checks.py --output /path/to/portable-test-output
python tests/check_fog_morph_flow.py --imgui tests/fixtures/fog-imgui
python tests/shared_frame_r48.py
python tests/material_portal_r49.py
node tests/portal_r49.browser.cjs /path/to/chromium
node tests/audit_preview_r45.cjs
```

To rebuild the compiled movie classes, run `python authoring/build_ironbound_r50.py --mtasc /path/to/mtasc --std /path/to/mtasc/std`. To build the Windows plugin and installable FOMOD, use `RUN-ME.bat` at the project root.
