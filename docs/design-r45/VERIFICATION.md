# R45 release verification

| Check | Result |
| --- | --- |
| Portable native test programs | 26 of 26 passed with a C++20 compiler |
| Front-end, HUD, menu and installer JavaScript tests | 279 passed, zero failed or skipped |
| Source FOMOD validation | All 8,640 selectable installations passed, including material precedence and shared base files |
| Actual desktop pages | 165 inline scripts parsed. All 1,303 local artwork references resolved across the three materials |
| Saved item migration | The production packing function preserved valid positions, repacked overlapping and out-of-bounds legacy items, reopened consistently, filled the last cell, and kept scripted overflow reachable |
| Production draw calls | Icons, arch caps, uprights, column ends and repeating shafts preserved source aspect at six display sizes from 1280 × 720 to 3840 × 2160, including ultrawide and 5:4 |
| Input and layout | Seven direct emblem routes, wraparound, neighbours, keyboard and controller labels, arrow focus, modal blocking, all 264 focus targets and ten gear hit regions tested |
| Board progression | Actual preview renderer packed 17 sample items at all 34 stamina unlock levels, in both sort orders with three temporary-carry values. Native ownership counted every bonus from 0 through 132 |
| Artwork | Sixteen alpha textures matched their manifests and source crop sizes. Seven downsampled silhouettes checked. Human visual inspection used the production contact sheet |
| Reproducibility | Two consecutive preview builds produced identical bytes. Two asset builds produced the same sixteen SHA-256 hashes |

The larger central panel is 640 units wide in the 1536 × 864 layout, up from 592 in R44. The physical inventory is 396 × 726 units, giving each of its 12 × 22 cells a square 33-unit footprint. The curved metal sections use one scale on both axes and tile their straight sections.

## Repeat the checks

Run these from the project root.

```sh
python authoring/build_assets_r45.py
python authoring/build_preview_r45.py
python tests/design_r45_native.py
node --test tests/design-r45.test.cjs tests/unified-r44.test.cjs
node tests/audit_preview_r45.cjs
python build-tools/validate_package.py
```

The full JavaScript gate is listed in Build-AIO.ps1. Its native test targets are named in native/GridInventory/CMakeLists.txt. The source validator records per-option results in docs/FIXED-PACKAGE-VALIDATION.json. SOURCE-MANIFEST.json contains the full payload inventory and content hashes.

## Runtime checks on Windows

The Windows DLLs were not compiled in this environment. Skyrim, MO2 and a real browser rendering session were not run here. The portable fixtures exercise source code and assets. The PC preview uses sample inventory records and actor imagery.

In Windows, run RUN-ME.bat, install the resulting FOMOD, open an existing save, and visit each menu using the mouse and then the controller. Check the native map, perk tree and Journal modal input. Inspect a worn cloak or shoulder item, open the accessory drawer, move a saved item from the right edge of an older board and switch to an active follower. Check the character portrait and 3D previews at your normal display resolution.
