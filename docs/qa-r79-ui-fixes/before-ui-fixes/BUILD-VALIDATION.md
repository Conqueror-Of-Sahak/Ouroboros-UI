# R79 correction: build and validation

The current release follows the confirmed 6807.png inventory composition and uses five regenerated, slim tooltip frames with no internal dividers. The previous R79 report is preserved in `BUILD-VALIDATION-before-layout-correction.md`; its counts describe the earlier package.

## Current source checks

The current consolidated result is `verification.json`. Fresh 2K checks are in `../qa-r79-2k/`: all 1,952 raster assets, 280 SWFs, 24 frame exports and normalized crops, two portable native fixtures and 15 preview fixtures passed. Full-screen assets use 2560 x 1440 with a 2560-pixel maximum extent. The smaller original sprites remain at native resolution.

Earlier layout/tooltip evidence is retained in `../qa-r79-correction/`:

- `native-summary.json`: portable C++ targets, actual production functions with recording adapters, current source hashes, and preserved input handlers.
- `tooltip-native-contract.json`: content sizing, all five frame tiers, corner clearance, no internal rules, scrolling, Full Details, and missing-art fallback.
- `slim-tooltip-art.json`: transparent generated artwork, original-design comparison, measured crops, and identical active shipping copies.
- `package-inputs.json`: exact supplied runtime inputs and the eight pending Windows outputs.
- `hud-preservation.json`: protected player-HUD files compared against the recovered source.

The historical static inventory, short/long tooltip, and maximum-scroll images in this directory use the actual artwork, production geometry and shipping font. Their JSON provenance records the source and asset hashes. They use fixture portraits, values and text. They are not browser, Direct3D or Skyrim captures.

## Regenerating current contracts

Run these from the complete source root only when their corresponding authoring contract changes:

```sh
python3 authoring/build_approved_inventory_layout_r79.py
python3 authoring/build_reference_tooltips_r63.py
```

The tooltip builder detects the R79 slim-slice metadata and delegates to `build_slim_tooltip_frames_r79.py`. It does not recreate the archived fixed model wells or divider crops. Historical R62/R78 restoration scripts are not the layout authority for this release.

## Compiled assets and Windows build

The shared `r77/metal-library.swf` was rebuilt with a 2560 x 1440 frame bitmap. The 3840 x 2160 logical source coordinate system is deliberately retained so normalized crops and logical export bounds stay fixed. All other runtime SWFs are unchanged. The earlier adapter compilation report is retained separately.

Run `RUN-ME.bat` on Windows to compile the native DLLs, extract the required game fonts and produce the installable FOMOD. Full CommonLib/D3D linkage, browser review, game rendering, live input/data and performance remain pending. Portable command-recording tests do not establish those results.

## Archive checks

The external `Ouroboros_UI_R79_Package_Checks.json` records the finished ZIP sizes and hashes, CRC results, and comparison of every archived entry with the final source tree. All five source parts reconstruct the complete folder; the cumulative update preserves the previous update coverage and includes every correction.
