# Ouroboros UI R85 — complete combined source

This is the complete project source with Claude's R84 changes and the R85 changes already merged. Extract all six full-source ZIPs into one fresh folder, then run `PREPARE-SOURCE.bat` inside the shared `Ouroboros_UI_R85` folder. No earlier source or update archive is required.

Read [START-HERE.txt](START-HERE.txt) for extraction, preview and Windows build steps, [README-R85-FULL-SOURCE.txt](README-R85-FULL-SOURCE.txt) for complete-package details, and [README-R85-UPDATE.txt](README-R85-UPDATE.txt) for changes and limits. Open `PC-Preview/START.html` after preparation. The retained Fix62 filenames contain current R85 content.

## Current changes

- A newly generated recessed leather cell replaces the flatter grid treatment. Transparent idle item backgrounds expose the texture; common outlines are subdued and active selection remains blue.
- The starting offline inventory has 53 occupied, 24 empty usable and 76 locked cells. The fixed 9 × 17 grid and 77-cell base capacity remain intact. Two spare sample cuirasses were removed from the starting player roster; real capacity and packing are unchanged.
- Tall recessed equipment pads fit the existing 76 × 94 slots. Grid, socket, character, portrait and tab coordinates are preserved.
- Claude's approved R84 frame darkness is preserved byte for byte. The exporter now protects that frame instead of reverting it.
- Current Magic, Journal and System/Stats changes are carried into native/AS2 source. Serif fonts and intact metal dividers are more consistent across preview and game source.
- Both preview editions, image libraries, the Flash menu controller and strict package inputs are refreshed together.

## Build and verification

Run `RUN-ME.bat` on Windows to build three native plugins and extract game fonts. A successful build produces `dist/Ouroboros_UI_R85_Recessed_Inventory_FOMOD.zip` for your mod manager.

The new texture exports have a 2048-pixel longest edge: grid cell 2048 × 2048, equipment pad 1657 × 2048 and divider 2048 × 683. Image generation returned smaller masters for the grid and pad. These are proportional 2K exports, not a claim of native 2K source detail. Original dimensions and hashes are recorded in `authoring/generated-assets-r85/generation-provenance-r85.json` and `authoring/texture-exports-r82.json`.

Current checks are in `docs/qa-r85`; the five 2048 × 1152 source renders are in `docs/qa-r85-render`. Their geometry, source hashes and limitations are recorded beside the PNGs. They use offline sample data. Browser event behavior, Windows DLL execution, actual Scaleform execution and Skyrim visuals remain unverified here.

R85 is a review candidate. Magic's live model area has no browser illustration; school/banner art needs stronger relief; the lower System panorama has an opaque edge; Journal tracking still uses a diamond. The existing horizontal grid position is retained. Earlier release notes and QA directories are historical.
