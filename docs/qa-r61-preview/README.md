# R61 PC-preview implementation and visual QA

## Result

The browser preview now uses the shared R61 generated metal frames, naturally dark material, integrated character arch/socket openings, direct stat silhouettes, and gamepad-first menus. It keeps live DOM content and the original interaction controllers. The final recorded browser checks are **56 passed, 0 failed, 0 JavaScript page exceptions**.

The summary is in `report.json`. Individual evidence is in `regression.json`, `final-scenes.json`, and `footer-tooltip.json`; the reproducible scripts are under `authoring/qa-r61-preview`.

## What was verified

| Area | Evidence |
| --- | --- |
| Launch | Normal `file://` and loopback HTTP, both Silver and Crimson entries. Browser security stays enabled. |
| Display sizes | 1280×720, 1920×1080, 2560×1440, 3840×2160, 1920×1200, and 3440×1440. |
| Frame geometry | Complete square corner crops scaled uniformly; measured continuous rail profiles; no repeated whole frame images. |
| Inventory layout | Storage is above the stats card; arch and ten equipment socket hitboxes share one uniform transform; character opening stays clear. |
| Stats | Icons above labels above values, no measured text overflows, Carry/Slots intentionally wraps to two lines, original bound values remain live. |
| Tooltips | Five actual sample-record tiers, complete titles/rarity/category/facts/affixes/score, 112×112 model well, body scroll when required. |
| Tooltip placement | Gold card clears the gamepad footer by 21.24 physical pixels at 2K and ultrawide, and 10.61 at 720p. Font sizes are unchanged. |
| Details | Full Details and Compare Equipped preserve modal ownership, scroll the focused card, switch cards, and close back into inventory. |
| Existing menu behavior | Followers, all nine Magic categories, forgotten-spell archive, Main save list and character filter, settings and focus return, MCM inputs. |
| Loading | XP bar remains inside its header; legacy full-screen fill is hidden; text panels use the new material; original reveal sequence finishes normally. |
| Quest notices | Original quest-family artwork, no old paper/frame, wider safe text area, two-line-first title layout with an 18px floor and full-height text retained for exceptional names. |
| Locked HUD | The embedded HUD payload is byte-identical to the R60 baseline in both preview entries. `source-integrity.json` records the hashes. |

The seven legacy material choices were checked for loading, single-image fill, and absence of filters. The new approved dark default is Ash & Silver; this was the theme used for the final screenshots.

## Corrections made during visual review

- Removed the file-origin canvas-export dependency that caused the tainted-canvas preview failure. Rendering no longer requires reading a canvas containing a local image.
- Replaced active legacy frame owners rather than layering a second frame over them. Old frame glint masks were retired with their obsolete rims; the independent world/loading motion controllers remain.
- Fixed the important CSS font-layer conflict that had kept the old blackletter font despite modern type rules.
- Corrected shrinking/overflow risks in Magicka, Carry Slots, the quest tabs, nav shoulders, and controller prompts.
- Prevented the character arch from leaking into Magic.
- Replaced locked-cell red X artifacts with actual padlocks.
- Corrected tooltip scale and positioning after fullscreen changes.
- Fixed an inherited `position:static` on the modal Back button that had made its decorative material cover the entire comparison dialog.
- Corrected the Loading XP track's inherited centering transform and retired the hidden legacy full-screen leather canvas.
- Expanded save metadata enough to show the final Location row without clipping.
- Removed the old densely carved journal footer image and repeated vine strips under General Stats/System rows. These use the same continuous shared metal profile as the native wrappers.
- Reserved the controller footer area during hover-card placement instead of shrinking the gold tooltip.

## Runtime boundaries

The browser is an interaction/layout preview, not Skyrim. Its item model well is a provider boundary accepting an `item-geometry-3d` renderer and the selected owner/item identity. Without that renderer it explicitly says **Available in Skyrim** and contains no substituted item icon. Native GPU item rendering is implemented and validated separately from this browser report.

The browser mannequin, landscape, loading shield, sample save metadata, and spell records are offline fixtures. The loading shield is explicitly labelled sample artwork. The save screenshot well says Save preview because the standalone preview has no engine save capture. Native save deletion, the selected save screenshot, and actual loading-model projection remain native owners. The World Map and Perks preserve their native handoff descriptions rather than showing static artwork as if it were interactive engine output.

The settled Main/Load presentation is updated. The existing pre-menu title intro remains a distinct reveal; its timing, audio, and callbacks are retained. NPC portrait dialogue uses the actual updated Dialogue runtime payload, whose independent checks are recorded under `docs/qa-r61-dialogue`.

These checks do not certify a Windows DLL build, an actual Skyrim session, a physical gamepad, or native 3D projection. They establish the browser behavior and visual geometry described above.

## Screenshot set

All supplied screenshots are actual 2560×1440 browser captures. They are not image-generation mockups. `report.json` lists the files. The most useful review images are:

- `r61-inventory-2k.png`
- `r61-gold-tooltip-2k.png`
- `r61-compare-equipped-2k.png`
- `r61-journal-2k.png`
- `r61-general-stats-2k.png`
- `r61-main-load-2k.png`
- `r61-loading-2k.png`
- `r61-quest-notification-2k.png`
- `r61-dialogue-2k.png`

The individual rarity captures use the real sample inventory/equipment records, with the browser model-provider state shown explicitly.
