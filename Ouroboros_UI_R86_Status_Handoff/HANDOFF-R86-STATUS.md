# Ouroboros UI — R85/F86 task: status and continuation handoff

Stopped early at the owner's request (usage limit). **No project file has been changed yet.**
This pack holds the investigation results, the baseline evidence and a ready-to-execute plan.
Nothing here was built on Windows or run in Skyrim.

## 1. What is done

- All six R85 archives extracted into one tree; `prepare_source_r85.py` ran clean (5,040 files verified, 700 duplicates restored).
- F86 applied on top. It changes exactly 3 files (`PC-Preview/START.html`, the Silver and Crimson `*_Fix62_PC_Preview.html`); its other 185 files are byte-identical to prepared R85. Its two HTML edits are a new `<script id="ouroboros-r85-image-decode-diagnostics">` block and a rewritten `<script id="preview-startup">` block. No layout, CSS or art change.
- Baseline browser captures of R85+F86 (real headless Chrome, not static renders) at 1280x720, 1920x1080, 2560x1440, 3440x1440 (Silver) and 1920x1080 (Crimson), in `before/`. Two consecutive capture runs were pixel-identical and geometry-identical (950 nodes), so before/after diffs will be exact.
- Prisma UI documentation reviewed in full (section 6).
- Baseline native checks run with g++ (section 5).

## 2. Findings that change the task

1. **The inventory is not a Prisma UI view.** Stats and the bottom prompts are drawn by `native/GridInventory` (ImGui/DX11). Only the HUD (`runtime/41-Ouroboros-HUD`) and Dialogue (`runtime/45-Dialogue`) are Prisma views. The project's own `docs/PRISMAUI-R79-ARCHITECTURE.md` says the same. None of the five changes touches a Prisma view.
2. **No outer rectangular frame around the stats exists in R85+F86.** Checked in Chrome (Silver, Crimson, player and follower), in computed styles (`#characterIdentity` border 0, no background, no shadow) and in native source (`OuroborosForged::StatsHousing` paints one but is never called). A latent `border:1px solid #8c949659` plus gradient sits in `character-stats-overlay.css` and is only cancelled by `modern-arpg.css`. If the owner sees a frame, a screenshot is needed to identify it. Otherwise change 3 becomes "harden so one can never appear" plus a regression test.
3. **Two native tests already fail on unmodified R85** and the Windows build runs them with asserts on (`/UNDEBUG`), so `RUN-ME.bat` is likely to stop there before any patch: `OuroborosLayoutTests` (line 92, expects old grid `{144,180,345.6,652.8}`; current is `[144,137,369,697]`) and `OuroborosCharacterRulesTests` (line 21). Both are stale expectations, not layout bugs. Not confirmed on Windows.
4. Ten missing-file requests occur in the baseline preview and are harmless (`PC-Preview/assets/r81/menu-leather.png`, eight `GridInventory_ink/r52/fill-*.png` and `tip-*.png`, one `.../null`). Any patch should add none.
5. Followers show an empty XP frame, and the preview prints `3used` (space stripped) for follower carry slots. Both pre-existing, both left alone.

## 3. Where the layout lives (single source of truth)

`authoring/approved-inventory-layout-r79.json` drives everything. Design stage is 1672 x 941.

| Step | Command (run from project root) | Rewrites |
|---|---|---|
| 1 | edit `authoring/approved-inventory-layout-r79.json` | — |
| 2 | `python authoring/build_approved_inventory_layout_r79.py` | `native/GridInventory/src/ui/OuroborosInventoryLayout79.h`, `authoring/concept-inventory-r62.json`, data payload inside `PC-Preview/concept-inventory-r62.js` |
| 3 | `python authoring/publish_assets_r82.py` | `authoring/original-assets-r81.json`, `-r82.json`, `PC-Preview/original-assets-r81.js`, `native/.../OuroborosApprovedReference79.h` (Card*, Glyph*, IdentityPortrait, IdentityXP targets) |
| 4 | re-embed changed modules in both HTML bundles | each `<script|style data-preview-source="NAME" data-sha256="...">` body and hash |

Steps 2 and 3 were both re-run on the unmodified base and produced **zero diffs**, so the pipeline is in sync and safe to use. Do not run `build_original_assets_r81.py` or `PC-Preview/sync-modern-preview.py`; both are older and would revert later work. For step 4 write a small targeted replacer; verify with `node authoring/check_preview_sources_r82.cjs` (it writes `docs/qa-r82/preview-script-checks.json`, and already reports `staleDocumentTitle` for both editions on the base).

Renderers that consume the data, with no hand-edited coordinates:
- Preview: `identity()` and `footer()` in `PC-Preview/concept-inventory-r62.js`.
- Native: `OuroborosStatsPanel.cpp::DrawIdentity`, `OuroborosConceptInventory62.h::Stats`, footer prompts in `UIRoot.cpp::DrawOuroborosMainWindow` (uses `l.prompts`).
- Native text clips with an ellipsis when wider than its rect and caps font size at rect height, so label rects must stay at least 14 high and 108 wide, value rects at least 16 high, the name rect at least 18 high.

## 4. Proposed geometry (designed and measured, NOT yet applied or rendered)

Measured constraints: frame inner edges x 82.8 to 1587.6, top rail ends y 106.3, torn bottom band y 878 to 912. Right equipment column ends x 1109. "CARRY SLOTS" is 104.5 wide at 14 px; the arch opening is 0.875 of arch width at label height; XP frame opening is x 0.047 to 0.953, y 0.305 to 0.685 of its optical box.

| Item | Now | Proposed |
|---|---|---|
| Stats width | 454 (x 1120 to 1574) | 408 (x 1144 to 1552), centred in the bay, about 35 px gutters |
| Top of section | y 108 (touching the top rail) | y 137 (level with the grid top) |
| Bottom of section | y 837 | y 787 (level with the last equipment slot) |
| Arch cells | 149 x 119, pitch 151 | 134 x 104, pitch 137 (uniform scale, fonts unchanged at 14/16) |
| Portrait frame | 128 x 136 at x 1115 | unchanged size, centred over the first arch column |
| XP frame | 310 x 31, track 4 px off-centre | spans arch columns 2 and 3 (271 wide), track fitted to the frame opening |
| Resistance pills | 221 x 38, gap 12 | 200 x 30, gap 8 |
| Gap arches to resistances | 62 (empty former heading slot) | 24, with one consistent rhythm: larger gaps between groups than within |
| Dividers | 4 (two tiny ones between regen rows) | 2 (the tiny pair removed as clutter) |
| Text rows | left 1145, right 1557 | one shared left and right inset for regen and Septims |

Protected keys that must stay byte-identical in the JSON: `grid`, `sockets`, `equipment`, `party`, `nav`, `storage`, `tooltip`, `rects.outerFrame`, `rects.grid*`, `rects.character*`, `rects.party`, `rects.navigation`. `stats.rect` must remain the area below the header (arches to Septims), because native `l.left`/`l.stats` and the fog-morph region use it.

Change 5 (ink-fade housing): add a small list of soft dark ellipses in design coordinates to the JSON, centred on the footer rect `[505,875,662,35]`, roughly x 470 to 1200, y 866 to 925. Draw it before the prompts, inventory page only: in the preview as SVG ellipses with radial gradients (no CSS blur or filters), natively as alpha-faded triangle fans in a new header called from `DrawOuroborosMainWindow` just before the prompt loop, gated on `page==kBackpack`. No new texture, so no asset-pipeline or FOMOD changes.

Change 3 hardening: in `identity()` write `border`, `outline`, `background`, `box-shadow` to none on `#characterIdentity`; add a source test that `StatsHousing(` is not called.

## 5. Baseline test results (unmodified R85+F86)

- `tests/run_native_checks.py` with g++ 13, `-std=c++23 -UNDEBUG`: **46 of 50 pass.** Failures: `OuroborosLayoutTests` and `OuroborosCharacterRulesTests` (stale assertions, see 2.3); `OuroborosBackdropTests` and `OuroborosJournalShaderTests` (need `imgui.h` / `d3dcompiler.h`, cannot compile on Linux). Full results in `baseline-native-results.json`.
- Python and Node tests under `tests/` were not run.
- After the change, re-run the same set and require: no test that passed here fails, and no new preview request failures.

Verification method prepared in `tools/`: `capture_set.py` (screenshots plus a per-element geometry dump), then require every node outside `#characterIdentity` and `#referenceControls34` to be identical before and after, and pixels outside the stats and footer regions to be identical.

## 6. Prisma UI notes (prismaui.dev, reviewed 2026-11-16)

- Views live in `Data/PrismaUI/views/<Name>/index.html`; one view per plugin, managed in JS. API header `PrismaUI_API.h`, latest listed release 1.5.1.
- V1 API: `CreateView(path, onDomReady)`, `Invoke(view, script, cb)`, `InteropCall(view, fn, stringArg)` for high-frequency updates, `RegisterJSListener`, `Focus(view, pauseGame, disableFocusMenu)`, `Unfocus`, `HasFocus`, `HasAnyActiveFocus`, `Show`, `Hide` (auto-unfocuses and unpauses), `IsHidden`, `IsValid`, `Destroy`, `SetOrder`/`GetOrder` (order among Prisma views only), scroll pixel size getters/setters. V2 (1.4.0+): `RegisterConsoleCallback`, null-check the interface. Inspector API (1.2.0+) for development only.
- Call `Invoke` only after DOM ready; escape strings; define `window` receiver functions at module load, not in framework lifecycle hooks; no "isReady" handshake.
- Limits: CPU rendering only, 60 FPS cap, ES2022, WebKit 615.1.18 (Ultralight 1.4.1). Not rendered: `text-shadow`, `border-image`, conic gradients, 3D transforms, `image-rendering`, WebGL, audio, video, canvas `getImageData`. Heavy shadows, filters, gradients and blur cost frame rate. Tailwind v3 only. `contextmenu` needs a synthetic workaround.
- Consequence for this mod: the HUD and Dialogue views must stay within those limits; the inventory is unaffected until it is ported.

## 7. Next steps, in order

1. Confirm with the owner what "outer rectangular frame" refers to (screenshot), and whether removing the two tiny regen dividers is wanted.
2. Apply section 4 through the pipeline in section 3; add the footer housing in preview and native.
3. Capture after-screenshots at the same five sizes; run the geometry and pixel comparison; re-run the native checks.
4. Package only the changed files with a manifest and SHA-256 list. Install note, as with F86: run `PREPARE-SOURCE.bat` before applying, not after (it reports a mismatch on patched files and changes nothing).
5. Separately, decide whether to refresh the two stale native tests so `RUN-ME.bat` can pass its test gate.
