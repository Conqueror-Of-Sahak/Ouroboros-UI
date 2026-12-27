# Inventory pouch and live item artwork update

The main inventory uses 44 × 44 reference-pixel cells across all 16 rows. At the initial capacity, nine complete rows are unlocked. Quest Items and Keys retain their larger visible cells. The left outer frame stays in place; only the inventory page's upper-left and lower-left corner ornaments are removed. Its inner inventory housing expands into the released space. Right ornaments and all other menu frames remain intact. Art retains its proportions.

A normal lantern occupies 1 × 2 cells, smaller than either sample shield. Heavy variants follow the weight bands rather than the oversized model bounds.

## Pouch sizes

| Septims in one pouch | Footprint | Slots |
| --- | --- | --- |
| 1–199 | 1 × 1 | 1 |
| 200–799 | 1 × 2 | 2 |
| 800–1,499 | 2 × 2 | 4 |
| 1,500–2,999 | 2 × 3 | 6 |
| 3,000–5,999 | 3 × 3 | 9 |
| 6,000–9,999 | 3 × 4 | 12 |
| 10,000 | 4 × 4 | 16 |

Each pouch holds at most 10,000 septims. Excess gold creates further pouches, preserving the full amount. A size change uses the existing placement and overflow handling rather than painting over nearby items. Saved layouts are revalidated. Zero gold shows no automatic currency pouch. The preview's external toolbar provides amounts for checking each threshold and 10,800 split into two pouches.

## Installed meshes and textures

Native inventory, worn equipment, loot and companion views now request the loaded game object through IconCache. Bundled item illustrations no longer override those requests. Native icons are recaptured in each game session so disk captures from older texture replacements cannot conceal the current assets. A temporary fallback can appear while a model capture is pending; unsupported or failed models still need in-game testing. Normal game record and asset conflict resolution determines the loaded object and textures.

Currency uses Skyrim coin-purse model records already resolved by the plugin, with their installed texture replacements. The model changes between small, medium and large purse variants while the grid footprint changes at the thresholds above. The browser cannot read the player's game installation and uses sample item images.

The preview purse cutout is based on the supplied Skyrim coin-purse reference at https://www.pngegg.com/en/png-ssady, with the baked checkerboard removed using image generation. Its transparent PNG is 1317 × 1194. A fixed SVG viewBox crops transparent side margins without stretching the purse. The hosted SVG embeds a compressed WebP copy; the source preserves the PNG. This preview asset is not a native item texture replacement.

## Validation and remaining checks

Run the existing frontend suite plus `node --test tests/coin-pouch.test.cjs`. Engine-free C++ tests cover thresholds, total preservation, packing, weight bands and layout bounds. The Windows build includes the new OuroborosCoinPouchTests target. Native DLL compilation and an in-game check remain required; no updated native executable is included in the hosted preview. Full browser visual and interaction validation remains pending because the managed browser backend is unavailable.
