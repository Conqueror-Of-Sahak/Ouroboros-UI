# R78 verification

42 Node tests pass. They execute production functions with DOM fixtures and check the restored stat artwork, full captions, Magic controls, first-school highlight, single Forgotten count, perk labels, original badges, complete emblem silhouettes, rarity tiers, audio, visibility and installer choices. No browser was launched by these tests.

Font measurements use the bundled ConceptRoman font. All fourteen stat captions fit their fields. Four visible perk-node captions fit their allotted lines without overlapping any node rectangle. The native layout checks cover seven viewport shapes and retain the 17 × 14 grid at 42.25 source pixels per cell, with no scrolling or double-painted inventory-ground pixels.

45 of the builder's 47 native checks compile and pass here. The standalone backdrop test could not compile without the pinned ImGui headers. The journal shader test requires the Windows D3D compiler. Both are recorded as unavailable, not passed. Two additional native command-recording checks pass: the restored art/tab composition and Character Select compatibility. Recording draw commands is not a rendered-menu review.

23 Python installer tests pass, with two PowerShell execution tests skipped because PowerShell is unavailable. The installer validates all 20,160 appearance combinations. Character Select detection is checked for missing, present/inactive and present/active CharSelect.dll states; support does not overwrite that mod's files.

MTASC compiled all three shared Scaleform adapters. Their source hashes and packaged binaries agree. Both complete preview editions contain the updated modules; all 176 embedded script blocks parse. The dependency audit resolves 1,192 preview assets and 508 material-option assets. All 1,885 raster files meet the existing 2560-pixel maximum for the project's 2K release. No original concept image was repainted.

Two unused R77 arch images are retired with exact-hash cleanup. The original upper arch and socket rims now share the inventory atlas. The five tooltip tier designs and main-menu artwork are preserved.

No current browser UI screenshots were captured. Automatic approval review rejected the local preview route; no alternate browser route or generated reconstruction was used. The Windows plugins were not built in this environment. Actual Skyrim appearance, runtime interaction and Character Select lobby/load/return behavior still require the Windows build and an in-game check.
