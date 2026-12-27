# Ouroboros UI R72 — 2K compact source

This complete source contains the R71 layout, input and audio changes with obsolete source assets removed and byte-identical preview/installer artwork consolidated. Extract every R72 ZIP part into the same new folder; they combine into one `Ouroboros_UI_R72` directory. No previous release or update patch is required.

Open `PC-Preview/START.html` for the existing Silver or Crimson preview. Keep the entire source folder together: the preview now shares artwork with `runtime` and the active installer materials. Do not copy `PC-Preview` out on its own.

Run `RUN-ME.bat` on Windows to compile native plugins and produce `Ouroboros_UI_R72_2K_FOMOD.zip`. These source ZIPs are not an installable MO2 mod. Existing Windows compiler, dependency and game-font requirements still apply.

## 2K policy

- Full-screen artwork targets 2560 × 1440; owned texture uploads are capped at 2560 pixels on the long edge. Portrait/sprite atlases retain their existing proportions and slice coordinates.
- Active raster files and embedded Scaleform bitmaps already fit this limit. No artwork was resampled, recolored or redrawn by this cleanup.
- Inventory cells remain 42.25 source pixels, with 17 columns and 14 rows. No sizing or navigation change is part of R72.
- Silver and Crimson, all active book-cover choices, controller support and the current artwork chooser remain available.

## Removed bulk

Retired Crimson/Silver combined-theme assets, historical QA captures and recreated proofs, obsolete standalone demos, old authoring artwork banks and generators, retired audio, duplicate private HUD files and identical material overrides are removed from this source. Current generators use retained references or canonical runtime masters. The preview reads identical shared files instead of additional copies. Obsolete files are not hidden in a backup folder inside this release.

`docs/qa-r72/cleanup-summary.json` records the measured reduction. `removed-assets.json` and `preview-consolidation.json` record the removed paths and canonical replacements.

## Development

Use the entry points documented in `authoring/README-R72.txt`. The current menu-adapter build compiles three shared adapters once; both materials inherit them. Legacy helper modules remain where imported, but obsolete whole-release generator commands are disabled. `authoring/finalize_game_2k.py` performs texture/movie normalization without rerunning historical quest layouts.

`authoring/sync_repair_r71.py` updates both previews and reapplies shared-asset consolidation. `authoring/compact_preview_r72.py` is idempotent and can be run after a retained generator exports duplicate preview art.

## Verification and limits

164 JavaScript/AS2 behavior tests pass. The portable texture-limit C++ check, controller checks, original-art/geometry consistency checks, source/preview delivery checks and compact asset-reference validation pass. The three shared menu adapters compile successfully from this compact source.

Windows native compilation and browser/Skyrim visual verification remain pending. R72 is an asset cleanup and density-policy release, not a verified material redesign. No recreated UI image is supplied as a screenshot.
