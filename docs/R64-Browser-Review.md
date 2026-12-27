# R64 browser review

## Result and provenance

The browser review finished with **150 passing checks in the combined report**, including **27 checks in the final targeted follow-up**. The evidence set contains **58 capture artifacts**: full menus, shared-header strips, high-resolution details, and browser-rendered comparison sheets. Both execution phases recorded zero uncaught page errors, zero browser console errors, and zero failed visual/runtime asset requests. The required concept fonts loaded successfully.

These are screenshots of the actual synchronized browser preview, opened directly from `PC-Preview/Ouroboros_Silver_Fix62_PC_Preview.html` in Chromium **150.0.7871.100**. They are not newly generated concept images and are not captures of Skyrim running. The preview uses the project's existing offline scene, actor, item, and data fixtures. Native Skyrim rendering and actual in-game 3D model behavior require in-game verification.

The complete audit ran before the last narrow fixes. Its 123 passing checks are retained. Two initial failures were resolved or corrected and replaced by 27 targeted checks against the final synchronized HTML. Unaffected screenshots remain from the complete audit; affected System, Map, and keyboard-focus views were recaptured after the final sync. Each final capture's phase and source hash are recorded in the combined report. This is a combined audit with explicit provenance, not a claim that all 150 checks ran in one final execution.

- [Combined browser report](qa-r64-header-stats/report.json)
- [Final targeted follow-up](qa-r64-header-stats/final-followup.json)
- [Initial full audit, retained with its original failures](qa-r64-header-stats/initial-full-audit.json)
- [Frozen evidence hash ledger](qa-r64-header-stats/evidence-hashes.json)

## Coverage

| Area | Coverage |
| --- | --- |
| Eight tabbed menus | Inventory, Magic, Perks, Map, Journal, General Stats, System, MCM |
| Other surfaces | Main/load menu, Dialogue, Loading, Confirmation, Actions, Inspect, Archive, Effects |
| Standard capture | 1672 × 941, full-screen preview, gamepad prompt mode |
| Additional resolutions | Inventory, Magic, Journal, and System at 1280 × 720 and 2560 × 1440 |
| Magnified capture | Direct browser rendering at device scale 3 for shared headers, stats, Inventory feet/plinth, Dialogue speech, System's first save row, Map footer, and Map symbols |
| Interaction | Shoulder navigation, optional keyboard navigation, modal input blocking and restoration, party-stat changes, route transitions, and grey/world backdrop restoration |

All primary review captures use the requested neutral **#303030** background. Pixel samples confirm RGB 48/48/48 around the menu and within the Inventory arch opening. Modal veils may intentionally dim this background. Grey → world → grey restoration was exercised across Inventory, Journal, and Dialogue. The grey mode is a preview review aid; it does not replace the native game's world aperture policy.

## Shared header and frame geometry

All eight tabbed menus use the same `02_Inventory` sculpted dragon rail and source rectangle **[379, 7, 916, 92]**. The audit compared source identity, source mask, actual rail dimensions, selected ownership, and visibility. Only captions and active menu identity change. The surrounding top rim is assembled from the same Inventory artwork at its original scale, with placement adjusted for the width of each menu body.

The narrow Perks center correctly uses two original corner pieces. The wider menus use four pieces, including the flat connecting spans. The final assertion checks the exact authored visible set and source/destination geometry for each profile; unused cached connectors must stay hidden. It does not force a four-piece layout onto Perks.

The same-size [shared-header comparison](qa-r64-header-stats/shared-header-sheet.png) and individual 3× strips were reviewed for dragon tips, the lower pendant, caption cavities, rim joins, and stray older frame fragments. The caption wrap stripe, conspicuous rectangular material boundaries, detached Perks corner stub, and old System caption remnants were removed. The frame artwork retains its authored relief and thickness.

## Smaller stats with the original container

The stats container retains its source position and dimensions: **[839, 245, 264, 612]**. The audit compares its actual x/y position and size, not only width and height.

| Content | R64 scale relative to R63 |
| --- | --- |
| Fourteen stat icons | 82% |
| Fourteen fixed stat labels | 86% |
| Live stat value font sizes | 86% |
| Race, level, and XP text | 90% |
| Name plaque and sculpted container | Unchanged |

Actual artwork positions and sizes are checked against the authored targets, and live value boxes are checked against their field geometry. All ten primary/resistance cards retain icon → label → value order. The minimum authored gaps are **2.19 source pixels** from icon to label and **2.84 source pixels** from label to value. The values fit their allocated widths.

The [R63/R64 stats comparison](qa-r64-header-stats/stats-before-after.png) uses equal-scale crops from the hashed frozen R63 sibling and the synchronized R64 preview. The [3× stats detail](qa-r64-header-stats/stats-3x.png) was checked for complete heart and crystal tips, Carry Slots and Gold lettering, preserved arch rails and XP trough, and removal of old glyph ghosts. Selecting Inigo changed the live values to Health 250, Magicka 100, Stamina 180 and race Khajiit; returning to the player restored the player values. The styling therefore remains connected to the existing dynamic stat owners.

## Perimeter and material review

The [sixteen-surface overview](qa-r64-header-stats/menu-edge-overview.png) was reviewed along with full captures and magnified problem areas. Geometry and clipping measurements supplemented visual inspection; a passing bounding-box check alone was not treated as proof of clean artwork edges.

- Inventory's outer world-colour slivers and the baked blue/orange band inside the arch are gone. Its corner tips and equipment frame remain complete. The offline actor's feet now meet the preview plinth; this is a fixture-placement correction, not evidence about the native actor renderer.
- Magic, Journal, System, and MCM perimeter fringes were cleaned. Journal's lower corners and Perks' actual side bevels remain visible. The shared upper rim no longer exposes an older menu-specific header beneath it.
- The final [System 2560 × 1440 view](qa-r64-header-stats/system-2560x1440.png) and [first-row 3× crop](qa-r64-header-stats/system-first-save-row-3x.png) show no stray source lettering below the selected first save.
- The final [Map view](qa-r64-header-stats/map.png) and five symbol detail crops show isolated original symbols without painted terrain rectangles. The footer retains its metal tips and no longer exposes the Inventory action row after System → Map. Map → Inventory restores the correct Inventory controls.
- Main, Loading, and Confirmation were checked for rectangular backing outside their intended silhouettes, incomplete pendants, old lettering, and scene fragments. The repaired silhouettes and material wells are complete in the captured views.
- Dialogue retains its NPC portrait, speech frame, and projecting pendant. Hidden initialization no longer produces invalid SVG dimensions. Actions, Inspect, Archive, and Effects preserve their visible corners and modal boundaries.

## Input regressions and retained initial failures

The initial keyboard failure was real: ArrowRight could focus an invisible legacy tab. The final implementation keeps focus on a visible shoulder control for Enter, ArrowRight, ArrowLeft, Home, and End. The legacy tab row is inert and hidden from accessibility traversal. An explicit attempt to focus that row did not steal focus. Gamepad-style shoulder navigation still works. Actions blocks the shared header while open and restores it after closing; HUD, Dialogue, and non-tabbed states do not leak the shared header.

The other initial failure was a QA assumption: it required four rim pieces on Perks despite the authored two-corner layout. The final test uses the manifest's exact visible set and checks both source geometry and actual placement. The initial outcomes remain unchanged in `initial-full-audit.json`, with `phase`, `supersededBy`, and named resolution checks linking to the combined result.

Twelve cancelled local music requests were recorded across the two runs as `media` requests ending in `net::ERR_ABORTED`. They are kept in the reports separately from failed assets; there were no failed visual/runtime requests. Audio playback quality was not assessed.

## Reproduction and limits

From the source root, run `node authoring/qa_r64_header_stats.cjs` for the full capture/audit. After a narrow implementation fix and source sync, `node authoring/qa_r64_final_followup.cjs` performs the focused follow-up and combines its results with the retained initial report. `OUROBOROS_CHROME` selects a Chromium executable; `OUROBOROS_CHROME_LIBRARY_PATH` optionally supplies its shared-library directory. `OUROBOROS_QA_ROOT`, `OUROBOROS_QA_BASELINE`, and `OUROBOROS_QA_OUTPUT` override project, frozen baseline, and evidence locations. The runners use Playwright and pngjs, with runtime-owned Node dependencies supported as a fallback.

The reports record source and runner SHA-256 hashes, baseline identity, actual DOM measurements, and capture provenance. Final source hashes were stable throughout the targeted run. The evidence ledger hashes the finished reports, review document, and capture files.

This review does not verify a physical controller, native Skyrim menus, the Windows DLL, the native 3D item pipeline, audio quality, or game performance. The separate portable, AS2, source-sync, tooltip, and release preflight results belong in the consolidated R64 review. The browser evidence supports the appearance and interaction claims made here within the tested preview states and resolutions.
