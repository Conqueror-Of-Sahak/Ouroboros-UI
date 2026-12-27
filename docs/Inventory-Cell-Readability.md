# R60 · 2K full-width inventory cells

This cumulative source update applies to the R60 2K Lore Loot full source kit, including a kit already updated with Standalone, Rows/Buttons, or Larger Cells. Extract the ZIP, run `APPLY-UPDATE.bat`, and select the source folder containing `RUN-ME.bat`. Open `PC-Preview/START.html` to review, or run `RUN-ME.bat` on Windows to rebuild the native mod and installer.

## Current layout

| Storage | Original cell edge | Current cell edge | Capacity |
|---|---:|---:|---:|
| Main / companion inventory | 29.125 | 33.6875 (+15.67%) | 16 × 16 = 256 |
| Quest Items | 21 | 26.25 (+25%) | 10 × 5 = 50 |
| Keys | 21 | 26.25 (+25%) | 10 × 5 = 50 |

Measurements use the shared 1536 × 864 logical layout, displayed at a uniform scale. The main grid now fills the 539-unit inner panel width. Its cells are another 5.15% larger than the preceding Larger Cells update. Exactly one locked row was removed to fit: nine complete starting rows (144 slots), followed by seven complete locked rows (112 slots). Stamina still unlocks four cells per permanent investment, up to the new 256-slot ceiling. Existing out-of-bounds placements use the native repacking/recovery path; the update does not delete item records.

The outer frame and inventory panel's left edge stay in their previous positions. Quest Items and Keys retain their clearer grid lines; main-grid contrast remains unchanged. Item tiles meet directly at cell boundaries. The extra black borders and external rarity-frame padding are removed. Rarity, school and selection markings stay clipped to their own item footprints, including custom shapes. Pictures use aspect-preserving containment with a small internal inset to keep them off the rim.

The stats panel, its text, portraits and controls move twelve logical units left and up together to clear the lower-right ornament. Equipment socket sizes, brightness and shapes are unchanged. The actor and arch keep their previous sizes and positions. No new art is stretched or generated. The approved 2K housing is re-registered by `authoring/reflow_inventory_cells.cjs` using unchanged arch/stats texels, fixed corners and repeated straight rails; its output remains 2266 × 1196 pixels.

## Validation and limits

Both offline previews are checked at 2560 × 1440 for square cells, full-width layout, zero extra inter-item gutters, retained grid contrast, complete rows, storage boundaries, item containment, mouse selection, D-pad traversal, companion switching, and prior rarity/message behaviour. Portable native checks cover capacity, layout, icon containment and all 511 nonempty 3 × 3 footprint masks. The Windows native DLL and live Skyrim behaviour require the Windows rebuild and in-game verification; this is a source update, not a precompiled DLL release.

The updater verifies its payload before changing source files and saves backups. It does not touch installed mods or saves. Keep the source directory structure together so the HTML can find its artwork. Previous standalone rarity, optional description integrations, and button highlight fixes remain included; see `Readability-Standalone-Update.md` for those details.
