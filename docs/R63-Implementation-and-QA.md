# R63 Reference Fidelity — implementation and verification

## Status

R63 corrects the rejected R62 presentation against the original concept artwork. The source now retains the original sculpted frame geometry, tab assemblies, dragon terminals, pendants, plaques and five complete rarity tooltip plates. Fixed captions and controller glyphs remain source pixels where their meaning is fixed. Mutable item, actor, quest, save and setting data remain live.

**This is a complete editable source handoff, not a verified Windows binary release. No Windows DLL was built here and no Skyrim session was executed.** “Complete source” means the supplied project can be reviewed and built without an older source kit. It does not mean every depicted native feature has been implemented or that the running game has passed visual acceptance.

The current revision is **R63 Reference Fidelity**, package version **0.63.63.0**. The five tooltip reference images and eighteen menu concept images are retained unchanged. The source includes the browser preview, native C++ implementation, ActionScript adapters, runtime art, fonts, installer configuration, build scripts and verification evidence.

## What changed

### Original frame weight and tab area

The shared navigation renderer now uses the complete original assembly for each menu family. It preserves the source width, height, dragon end pieces, bevels, inset material, lettering and lower pendant. The former live reconstruction of fixed captions and thin generic outlines is suppressed. The actual shoulder navigation controls still own selection and actions; their visible artwork is sampled from the original.

The navigation profiles cover Inventory, Magic, Perks, Map, Journal, General Stats, System and Mod Configuration. Keyboard mode replaces only the appropriate control-glyph wells. Gamepad mode retains the original controller artwork. The frame is uniformly scaled at its original proportions; no further thinning pass is applied.

Two preview lifecycle defects were found during visual review. A popup’s top pendant was being painted behind the navigation because the navigation and scaled screen occupy separate CSS stacking contexts. The preview now masks the popup’s actual source silhouette out of the navigation, applies the existing modal veil to the remainder, and disables background navigation input. Closing the popup restores the unmasked navigation. A second defect allowed the navigation’s inline display rule to override its owner’s hidden state on the gameplay HUD; the final visibility audit covers that transition and return to menu routes.

### Inventory and statistics

The main inventory frame and capacity plaque use their original source coordinates. The R62 fourteen-pixel frame extension has been removed. The capacity plaque is again at `[102, 829, 222, 34]` in the 1672 × 941 concept space. The functional grid uses 42.25-pixel square cells and fits above that plaque.

The logical inventory remains **17 columns × 15 rows = 255 cells**, with **153 initially available**. Fourteen complete rows are visible inside the original frame; the final logical row is reached by scrolling and focus movement. The concept illustration’s inconsistent drawn subdivisions are not used to change capacity or transfer rules. Quest Items and Keys retain their original tray, fixed headings and real selection handlers.

The player Ouroboros, party arches and connected equipment sockets retain the original source artwork. Native actor portraits, inventory records and equipped items retain their original providers. The native arch opening remains open to the actual game world. The preview uses an illustrative world/actor fixture, which is not evidence of native rendering.

The stat ledger retains its original icons and captions. Health, Magicka, Stamina, Armor, Damage, Carry Slots and the four resistances retain separate icon, label and value levels. Only the live value fields are removed from the source plate. Shock and Poison value apertures also remove the earlier faint percentage remnants. Their semantic caption bounds were corrected to stop above the value field without changing the visible source lettering.

### Five rarity tooltips

Each rarity uses the complete corresponding uploaded 1536 × 1152 reference. This includes the actual corners, gems, braids, inlays, material, horizontal rules and diamond divider ornaments. The retired tooltip frame layers are suppressed in hover, Full Details and equipped comparison views.

| Rarity | Original frame bounds `[x, y, width, height]` | Reference treatment |
| --- | --- | --- |
| Common | `[83, 130, 1370, 860]` | Plain silver rails and four knotwork corners |
| Uncommon | `[96, 100, 1345, 931]` | Green inlay, upper green gems and central knot ornaments |
| Rare | `[68, 43, 1400, 1026]` | Blue inlay, blue gems, braided rail and larger corner relief |
| Exquisite | `[108, 54, 1321, 997]` | Purple inlay and four purple corner gems |
| Gold | `[95, 42, 1348, 1006]` | Gold inlay, amber gems and the full interwoven corner assemblies |

The original example item model and changing text are masked out with measured contours. Fixed rarity lettering and Weight, Value and Enchantment points captions remain original pixels. Item names, categories, numeric weight/value, effects and scores are live. Long names use a fixed-size header with ellipsis and retain the complete name in the scrolling body. Long descriptions scroll rather than shrinking the artwork or text.

The native tooltip still selects the actual inventory instance through the existing Inventory3DManager path. Comparison keeps separate genuine GPU-rendered captures; the focused card owns the engine’s single live item scene. No icon or baked example ring is substituted for that native model. Offline browser captures state that the native model renderer is unavailable; they deliberately do not pretend to show the actual model.

**Exactness limit:** the complete frame pixels and dimensions are retained, but live typography is a font substitute. Clean, same-size source material samples beneath removed glyphs and the example model can differ slightly in grain and tone. The model aperture’s former hard edge now uses source-alpha transitions. These live interior fields are not pixel-perfect reproductions of the generated lettering or material.

The five original tooltip image files total 1,863,537 bytes. They retain the supplied `.png` filenames, but signature inspection identifies their original encoding as JPEG; their bytes have not been converted. All twenty staged copies match their source hashes. The native loader uses WIC stream detection rather than a PNG-only decoder. Native ground rendering uses two explicit texture groups and batches the frame geometry rather than switching textures for every quad. Depending on rarity, a card has 3,169–5,597 ground quads; this is a source measurement, not a measured in-game performance result. GPU timing remains a target-environment check.

### Main, System and loading screens

The System family retains full source plates and fixed lettering. Glyph-shaped masks replace the broad rectangular fills that previously erased material and ornament around live fields. The original list rails, selection frame, section plaques and footer artwork are retained.

Main/Load uses a separately measured live text face so save names fit inside the original row widths. The original save-list owner, character filtering, scrolling and selected-save callbacks remain responsible for data. Four visible concept rows are mapped to the existing scroll offset; seven native owner entries are not squeezed into four illustrated rows.

The obsolete `.r55-save-rail` is suppressed on the System Load route, removing the duplicate scrollbar. Characters filtering receives an appropriate continuous content well rather than retaining erased save-row text shapes. Loading lore scrolls within its own text region, avoiding clipping by a narrower parent. The browser lore well is ten source pixels wider than the native measured well to accommodate Chromium font advance; the surrounding frame is unchanged.

The Loading preview’s XP fill follows its actual 700 / 1000 value, or 70%; the generated reference’s painted fill and wave pattern differ. The native 140-frame progress timeline remains unchanged.

### Journal, Magic, Perks, Map and Dialogue

Journal retains its original Quests and Objectives headings and the eleven original Skyrim quest-family ornaments. Real quest selection, descriptions and objectives still own mutable content. The design does not invent replacement faction emblems.

Magic and Active Effects retain source category icons, captions, selected-row frames, dividers and gamepad prompts. The duplicated legacy filter text and paging-arrow paint are removed. Native spell/effect data, equip/favourite actions and active-effect filtering remain live. Archive restoration retains the original transaction and confirmation owners.

The final selection review also removed square backing patches from inactive ALL and selected TIMED/PASSIVE tabs. The browser and native Effects renderer use the original contour parts. Journal selection uses one continuous open highlight band rather than an inset dark text rectangle; the corresponding AS2 cavity uses the same correction.

Perk framing retains its complete source silhouette. Rectangular background patches around perk sockets and title pieces are removed. Native skill values, requirement state, rank, description, purchase gates and graph topology remain engine-owned. The original footer is retained in gamepad mode. Camera input remains contiguous and is tested with both a mouse and a parked gamepad pointer.

The Map adapter still uses guarded, verified SkyUI holders for the footer and location fields. Native camera, markers and travel remain owned by the game. Unsupported replacement-map holders retain their existing presentation rather than using guessed callbacks.

Dialogue retains the NPC portrait provider, actual subtitle/typewriter owner and four selectable response controls. The initial response receives real focus and a visible selection state. The original gamepad Exit prompt remains. The actual PrismaUI dialogue HTML/CSS/JS was tested separately from the outer preview.

### Item Actions, Inspect and messages

Item Actions retains the entire source pendant and lower jewel. Its source title and gamepad footer remain original artwork; its live action list retains callbacks and disabled states. The popup no longer inherits rectangular inventory-background pixels outside its silhouette.

Inspect keeps the selected-object model, orbit, zoom and reset owners inside the original frame. It explicitly reports the unavailable native renderer in the offline environment. Confirmation messages keep real selection/default-action callbacks in the original sculpted frame.

The preview quest-notification fixture uses the original quest-family ornament at its correct aspect ratio, with separate status, quest title and objective rows. **The objective line is not implemented in the unchanged native HUD/CNO emitter.** The locked HUD payload was not altered to fabricate an unverified objective provider.

## Fonts and materials

General live text and rarity tooltips use staged DejaVu Serif faces under the ConceptRoman filenames. System live text uses Liberation Serif under separate ConceptSystemRoman filenames and the native alias `Ouroboros System Reference`. Both font licenses are supplied. This is a metric match for mutable text, not a claim that a font reproduces every generated glyph exactly.

The font library contains the original reference face plus System regular and italic definitions. The build order is `embed_reference_font_r37.py`, then `embed_system_font_r63.py`, then copying the resulting library to both material overrides. ThemeLive respects the System field marker instead of resetting it to the global face.

Original dark source materials remain at their authored brightness. Complete frames and backgrounds are not tiled. Small live wells use source samples at their authored grain scale; where a larger well needs coverage, the existing continuous material treatment remains. The five rarity reference plates retain their original black leather and are not recolored by optional book materials. A modal veil is an interaction state, not a replacement dark background asset.

## Verification and evidence

These reports distinguish source/preview checks from installed-game verification. Test counts are not a substitute for visual comparison. The root review also opened the actual rendered tooltip comparisons and menu captures.

| Verification | Evidence |
| --- | --- |
| 68 synchronized tooltip checks at four viewport sizes, zero uncaught errors | `qa-r63-tooltips/report.json` |
| Five original tooltip masks and all twenty staged copies | `qa-r63-tooltips/mask-report.json` |
| Same-size source-versus-running comparisons for all five rarities | `qa-r63-tooltips/*-source-versus-render.png` |
| 43/43 portable native/source regressions | `qa-r63-portable/report.json` |
| 14 ActionScript entrypoints compiled; 52 runtime movies staged | `qa-r63-scaleform/report.json` |
| 44 world-route and interaction checks, zero uncaught errors | `qa-r63-world-functional/report.json` |
| 18 final targeted world/modal/visibility checks | `qa-r63-world-final/report.json` |
| Seven final Effects/Journal selection checks | `qa-r63-selection-final/report.json` |
| 12 actual PrismaUI dialogue checks | `qa-r63-dialogue/report.json` |
| 14 focused System interaction checks and scrollbar regression | `qa-r63-system/interaction-results.json`, `scrollbar-verification.json` |
| 30 System glyph-mask groups and font-copy verification | `qa-r63-system/glyph-mask-verification.json`, `font-verification.json` |
| Final authored-module synchronization and protected HUD payload check | `qa-r63-source.json` |
| Original assets, staged copies, quest families and protected HUD files | `qa-r63-assets.json` |
| Required package inputs and deliberate Windows build outputs | `qa-r63-source-preflight.json` |

The portable pass initially exposed two concrete issues in the test/implementation boundary. The retired layout test still required fixed captions to be absent, while R63 deliberately retains them. Its assertions now distinguish immutable caption artwork from live record apertures and check the original plaque position. The perk input test captured newly adjacent footer drawing; moving that drawing after the camera step preserved the real input branch and restored the focused test. A remaining stat-boundary assertion identified the three-pixel semantic overlap between Shock/Poison labels and their value apertures; their caption rectangles now end before the value fields. The final 43/43 result is from the corrected source with assertions enabled.

## Remaining required work and limits

1. **Windows native build and Skyrim validation.** The full C++ plugin has not been built or run in the target Windows/SKSE/D3D environment. Portable tests and compiled menu adapters do not replace that gate.
2. **Actual 3D item models.** Selected-instance identity, asynchronous model changes, comparison captures, transfers, close/reopen behavior, lighting and device recovery require an installed-game check. The source preserves those real owners; the browser cannot validate them.
3. **Genuine independent save-row screenshots and metadata.** The selected native screenshot has an existing verified owner. A genuine per-row provider still requires authoritative mapping from filtered/recycled native save entries to exact save files. The browser’s individual row screenshots and metadata are fixtures and are not injected into the native list. This feature remains missing for full concept parity.
4. **Native notification objective line.** The preview demonstrates the desired row; the locked native HUD/CNO payload remains unchanged. A verified objective-data/provider integration is still required.
5. **Native visual acceptance.** Hardware gamepad transitions, container transfers, equipped models, actor poses, native menus, localized long text and actual renderer composition require screenshot comparison in the game. Container/Loot has a native implementation but no fabricated browser fixture.
6. **Source resolution and live fields.** The eighteen menu sources are predominantly 1672 × 941; Journal and Actions are 1671 × 941. The five tooltip sources are 1536 × 1152. Displaying them at 2K or 4K does not create extra source detail. Dynamic fonts, text wells and live game contents can differ from the generated concept’s static examples.

## Build and handoff

Open `PC-Preview/START.html` from the intact source folder to review. The two standalone HTML filenames retain Fix62 for compatibility, but their embedded build and current authored modules are R63.

For the full Windows build, run `RUN-ME.bat` or `BUILD-AIO.bat`. The intended output is `dist/Ouroboros_UI_R63_Reference_Fidelity_FOMOD.zip`. The project needs its documented Windows toolchain and pinned dependencies. `BUILD-R63-UPDATE.bat` is an optional overlay build for an already complete installation; older update launchers remain aliases.

The complete source does not require an earlier R60 source folder or an Apply-Update hash check. If the source is delivered in multiple independent ZIP parts, extract all parts into the same fresh parent folder. The SHA256 source index and source manifest record the exact frozen handoff, with the native limitations above retained explicitly.
