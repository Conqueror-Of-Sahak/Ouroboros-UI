# Inventory tier frames — active R74 implementation

The Common, Uncommon, Rare, Exquisite and Gold cards use the five original approved **1536 × 1152** reference images in `authoring/reference-tooltips-r63/`. The source hashes are recorded in `authoring/reference-tooltips-r63.json`. Both active image owners contain byte-identical copies:

- `PC-Preview/preview-assets/r67/tooltips/`
- `runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r67/tooltips/`

The retained `r67` asset paths are compatibility identifiers. R74 restores the original bytes at those paths; it does not regenerate or recolor the artwork. The generic shared Nordic frame does not own item tooltip borders.

`PC-Preview/concept-tooltip-r63.js` and `native/GridInventory/src/ui/OuroborosItemTooltip.cpp` compose the original plate with measured masks for changing names, categories, numbers, effects and the example model. Fixed rarity labels, Weight/Value captions, relief, corners, gems and rails remain part of the original image. Same-size clean UV samples from `concepts-v2/06_Journal.png` back every removed region. The browser resolves that plate from its canonical runtime owner and keeps an opaque silhouette below the patches during loading or failure.

The obsolete enchantment-score footer is masked in geometry, without repainting the original PNG. Compact cards remove unused body height and translate the lower art without stretching the borders. Hover and comparison cards share the same compositor. Native selected-instance models remain owned by the model provider.

Rebuild the active reference data with `python3 authoring/restore_tier_art_r74.py`, followed by `python3 authoring/sync_repair_r71.py`. Do not run the historical R63 main generator to restore an old release.

Regression checks: `tests/tooltip-reference-r74.test.cjs`, `tests/tooltip_masks_r74.py`, and the native `OuroborosTooltipLayoutTests.cpp` / `OuroborosTooltipModelRulesTests.cpp`. The older R61 atlas tests cover the legacy atlas helper, not this active compositor. Portable checks are not a rendered browser or Skyrim verification.
