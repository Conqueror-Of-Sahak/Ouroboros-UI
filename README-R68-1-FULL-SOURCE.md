# Ouroboros UI R68.1 — Complete cumulative source

This is a **standalone, complete source package** (not an overlay and not a precompiled mod). It contains all original R64 project files plus R66-R, R67, R67.1, R68 and R68.1 changes in one merged source tree. The existing root directory name `Ouroboros_R64_Unified_Inventory_Header` is retained for compatibility with earlier build scripts; it does **not** indicate that this is an old R64-only release.

## Installation / preview

1. Download **all ten** `Ouroboros_R68_1_Full_Source_Part_XX_of_10.zip` archives, and extract each one to the **same clean parent directory**. They are ten **independent ZIP archives** (not a split `.001` archive). The contents merge into a single `Ouroboros_R64_Unified_Inventory_Header` source folder. Do not separately overlay old R66/R67/R68 patches.
2. Open `Ouroboros_R64_Unified_Inventory_Header/PC-Preview/START.html`. Select **Silver** or **Crimson**. This includes the corrected R68.1 preview launcher.
3. To build the native mod on Windows, run `RUN-ME.bat` inside the source folder.

## Included corrections

- R67/R67.1: smaller readable Magic Menu typography, no coloured spell-list icons, cleaned inventory tooltip fields, build retirement-path fix.
- R68: schools are a vertical list, A opens selected school's spells, first B returns to schools, next B closes menu; live spell preview uses Skyrim's native Inventory3DManager path with no static illustrated fallback; original rock pedestal art restored below live inventory actor.
- R68.1: repaired stale R36 Magic-module version check in `PC-Preview/fix61-preview-launch.js` and rebuilt both standalone Silver and Crimson HTML previews. The earlier generic “Preview launch script missing” error was a false result of the version mismatch.

## Scope and verification

The embedded launcher passes a direct isolated startup test, both Silver/Crimson embedded launchers match the source SHA-256, and the existing 25/25 R68 and 27/27 R67 portable source checks passed. Complete 3D spell effect rendering, Windows native compilation, and Skyrim input/renderer compatibility **remain unverified in-game**. Browser validation in this environment was restricted by the browser's administrative navigation policy; do not mistake static/isolated checks for a full playable browser regression pass.

`R68_1_FULL_SOURCE_MANIFEST.json` in the source lists test provenance. Archive checksums and part counts are separately supplied in `Ouroboros_R68_1_Full_Source_Downloads.json`.
