# R64 — Unified Inventory header, stats spacing and edge review

## Result and scope

R64 applies the original Inventory header artwork to the eight tabbed menu routes, reduces the contents of the existing Inventory stats frame, and adds a flat `#303030` preview background for inspecting menu edges. It also corrects the clipping and residual artwork found during that inspection.

The screenshots in this review are captures of the executable PC preview. They are not new image-generation proposals and they are not captures from Skyrim. The browser uses offline records, scene fixtures and actor imagery. Native source changes are included, but a full Windows/SKSE/D3D build and an in-game run have not been performed.

The complete editable source is retained in `Ouroboros_R64_Unified_Inventory_Header`. It does not require an R60, R61, R62 or R63 source archive to be applied first. The previous R63 tree was used as an immutable comparison baseline.

## 1. One Inventory header across the tabbed menus

The earlier implementation used separately generated header artwork for different menu scenes. Those sources varied in their terminals, chevrons, rim shape and proportions. R64 separates the menu's identity from the artwork source: each tabbed route now reads the original `02_Inventory` assembly.

The canonical rail occupies `[379, 7, 916, 92]` in the original 1672 × 941 coordinate space. Its dragon terminals, tab chevrons, raised lower bevel, centre pendant, selected underlight and metal thickness are shared. The original Inventory captions remain literal artwork on Inventory. Other routes render their own labels inside the same slots; long labels fit within those slots by adjusting the live type size.

| Tabbed route | Header source | Rim behaviour |
| --- | --- | --- |
| Inventory | Original Inventory | Original raised shoulders and connecting spans |
| Magic | Original Inventory | Same sculpted shoulder pieces at the same source scale |
| Perk Tree | Original Inventory | Two shoulder pieces fit its narrower central panel |
| Map | Original Inventory | Same rail and shared source pieces |
| Journal | Original Inventory | Same rail and shared source pieces |
| General Stats | Original Inventory | Same rail and shared source pieces |
| System | Original Inventory | Same rail and shared source pieces |
| Mod Configuration | Original Inventory | Same rail and shared source pieces |

Sculpted pieces are uniformly scaled. Only straight connecting spans are cropped to the available width; corner knots and dragons are not stretched. The browser SVGs, generated native UV geometry and AS2 masks use the same measured source-coordinate data.

The shared navigation host includes the full rail and rim union. In native code, current-frame visible modal bounds clip only the recorded header draw-command range. The implementation retains the original vertices, UVs, textures and index offsets, while preserving the existing focus, cursor and input owners. This prevents raised header pieces from drawing over dialogs and avoids stale holes after a dialog closes.

The Perk title is moved down by 14 source pixels in both browser and native layouts to clear the shared header.

Principal source: `authoring/build_reference_navigation_r63.py`, `authoring/reference_menu_edges_r64.py`, `authoring/reference-navigation-r63.json`, `PC-Preview/concept-art-r62.js`, `PC-Preview/concept-art-r62.css`, `native/GridInventory/src/ui/OuroborosModalOcclusion.h`, and their generated native/AS2 data.

## 2. Smaller stats contents inside the original frame

The stats frame remains 264 × 612 source pixels at its original position. The change is inside the frame, so the inventory, quest grid and equipment architecture keep their existing proportions.

| Content | R64 scale relative to the previous contents | Reduction |
| --- | ---: | ---: |
| Stat and resistance icons | 82% | 18% |
| Original stat captions | 86% | 14% |
| Live stat values | 86% | 14% |
| Race, level and XP text | 90% | 10% |

All ten main stat/resistance cells keep the requested vertical order: **icon, label, value**. The Shock icon remains above `SHOCK`, and its percentage remains below the label. Regeneration remains a compact list. The nameplate, portrait and surrounding frame retain their existing roles.

The transformation reuses 28 measured pieces from the approved artwork instead of replacing the icons with flat symbols. Source-mask feathering and narrowly scoped repairs preserve the card arches, XP bevel, regeneration dividers and gold coin artwork. The smallest measured source-coordinate gaps are 2.19 pixels from icon to label and 2.84 pixels from label to value. Position tests cover seven viewport shapes, and the browser checks the actual live DOM values and positions, including a follower change.

The Inventory source image remains byte-identical to R63:

`eee4a59e8831e22041953858fc603273ede3f011b4a9f33c4a9fbb14cd4fce8b`

Principal source: the `stats` record in `authoring/concept-inventory-r62.json`, its builder, `PC-Preview/concept-inventory-r62.js/.css`, native Inventory/Stats layout code, and `OuroborosLayoutTests.cpp`.

## 3. Flat dark-grey inspection background

The PC preview opens in flat **#303030** inspection mode. The toolbar toggle restores the world view and can return to grey after changing menus. The optional `?backdrop=world` launch parameter opens directly in world mode.

This mode replaces preview world surfaces and suppresses legacy sunlight, mist and caustic layers that would otherwise interfere with edge inspection. Frame materials, original metallic highlights, portraits, item art and interior panel textures retain their own pixels. The Inventory arch exposes the grey scene surface in inspection mode. Its normal world opening returns when world mode is selected.

The native Skyrim world policy is unchanged. This preview inspection aid does not replace the live game scene with a permanent grey texture.

The public preview control is `OuroborosEdgeReview64.set('grey' | 'world')`; `state()` reports the mode and `refresh()` reapplies it after a route change. Implementation: `PC-Preview/edge-review-r64.js` and `PC-Preview/edge-review-r64.css`.

## 4. Edge and rendering defects corrected

The grey-background inspection was used to distinguish the actual metal outline from source scenery and rectangular crop remnants. Corrections were made to the contour data or to the specific owner causing the defect.

| Area | Correction |
| --- | --- |
| Inventory outer frame | Removed source-scene strips beside the rails and an upper-left triangular remnant while retaining the actual projecting metal tip. |
| Inventory arch | Tightened the inner opening around the pendant and rails, removing a broad blue/orange scenery crescent. |
| Preview character | Moved the existing offline character fixture down 15 source pixels so its feet rest on the plinth. The native actor viewport is unchanged. |
| Shared top rim | Retired competing menu-specific upper rims and old Perk corner remnants; retained complete original shoulder tips. |
| Live tab labels | Corrected source-material sampling, wrap stripes and visible sample joins beneath replacement labels. |
| Optional keyboard navigation | Retained focus on the visible shoulder after Arrow/Home/End route changes and made the hidden legacy tab row inert and absent from the tab sequence. |
| Magic, Journal, Stats, System and MCM | Replaced broad rectangular body crops with measured outer contours to remove source scenery without trimming the silver edge. |
| System save list | Shortened a blank material sample from 48 to 42 source pixels so it no longer included fragments of the old “16 SAVES” lettering; applied the correction in browser and AS2. |
| Journal | Expanded the passive artwork viewport to include the complete lower corner tips. |
| Perks | Restored its central side bevels and removed the old blue scenery crop. |
| Map | Corrected the footer contour and projecting tips; removed blue fringe and the stale Inventory footer after System → Map. |
| Preview Map symbols | Applied individual source-art silhouettes to five city symbols and the north indicator, removing rectangular terrain backings while retaining the original symbol pixels, hit targets, labels and selection glow. Native map markers are unchanged. |
| Dialogue | Preserved the lower speech-panel pendant and guarded hidden/zero-sized layout calculations to prevent invalid SVG values. |
| Loading | Applied shaped outlines to the level, location and lore plates instead of rectangular source crops. |
| Confirmation | Preserved the lower pendant, removed surrounding scenery and replaced separate text-cleanup rectangles with one continuous existing authored dark material inside the relief frame. |
| Native modal overlap | Clipped only the header draw range against actual current-frame modal artwork bounds. |

The Loading and Confirmation outlines are generated from `authoring/surface-outlines-r64.json` for both browser and AS2 use. Original scene PNGs were not edited. The Confirmation interior uses the retained authored `black-leather-r62` material; it is not a newly generated or darkened background.

Full frames and direct 3× crops were inspected. The captures include the raised headers, outer corners, stats contents, character feet and dialogue pendant. Visual acceptance here applies to the tested preview states and dimensions; it does not establish a universal absence of rendering defects in untested native states.

## 5. Existing functionality and art retained

The five original rarity tooltip plates remain in the source: Common, Uncommon, Rare, Exquisite and Gold. Their full sculpted corners, gems, coloured inlays and divider diamonds retain their original aspect and source pixels. Long descriptions scroll inside the fixed frame rather than compressing the artwork.

The native tooltip model path still targets Skyrim's selected inventory instance through `Inventory3DManager`. The browser has no native model provider and explicitly reports that unavailable state. It does not substitute a painted ring or an inventory icon and call it a real selected-instance model. The retained GPU capture and comparison paths still require in-game validation.

The original eleven Skyrim quest ornament families remain present, with 22 preview mappings. The player Ouroboros, NPC dialogue portrait, gamepad-first prompts and optional keyboard route remain part of the source. The locked native player HUD and its runtime files are byte-identical to the immutable baseline: 276 files in total. The two embedded preview HUD payloads are also unchanged.

## 6. Executed validation

The following results are current R64 evidence. Historical R63 reports remain labelled R63 and are not counted as new tests.

| Gate | Observed result | Evidence |
| --- | --- | --- |
| Portable regression suite | 44/44 passed, including the new modal-occlusion regression | `qa-r64-portable/report.json` |
| Native header geometry/draw adapter | 64 cases passed: 8 routes × 4 viewports × 2 input modes | `qa-r64-header-native/result.json` |
| Tooltip browser integration | 68/68 checks passed, zero recorded errors | `qa-r64-tooltips/report.json` |
| AS2 compilation and staging | 14 entry points compiled, 52 movie outputs staged; original stages preserved and no legacy bitmaps embedded | `qa-r64-scaleform/report.json` |
| Original-art identity | 18 scene sources and 5 rarity originals unchanged; 32 staged asset groups checked | `qa-r64-assets.json` |
| Locked-HUD identity | 276 native/runtime files and 2 embedded browser payloads unchanged | `qa-r64-assets.json`, `qa-r64-source.json` |
| Source and PowerShell installer validation | Passed: 663 required inputs, 655 supplied runtime inputs, no source-check problems | `qa-r64-source-preflight.json` |
| Embedded preview module identity | 52 copies match the authored modules; all 9 changed modules are covered | `qa-r64-source.json` |
| Delivered browser preview | 150/150 assertions passed in the combined full-audit/focused-follow-up report; zero page errors, console errors or failed runtime asset requests | `R64-Browser-Review.md`, `qa-r64-header-stats/report.json` |

The tooltip suite covers 1280 × 720, 1920 × 1080, 2560 × 1440 and 3440 × 1440; all five rarities; hover; Details and Compare; long-text scrolling; frame bounds/aspect; gamepad return/focus; and menu ownership cleanup.

The controller translator regression was rerun successfully after the final keyboard-focus correction. The 14 AS2 entry points and 52 staged movie outputs were also rebuilt after the final System material-sample correction.

The final UI audit loads the actual delivered standalone HTML through `file://`. It covers 16 routes, full captures at 1672 × 941, additional Inventory/Magic/Journal/System captures at 1280 × 720 and 2560 × 1440, and direct 3× detail captures. It checks the common header source and measured geometry, full rim pieces, actual stats positions, live follower records, modal/hidden-header handling, route changes, grey/world restoration and browser errors.

The initial 125-check run found a real keyboard-focus defect and a test assumption that incorrectly required four rim pieces for the narrower Perk panel. The raw outcomes remain in `initial-full-audit.json`. After correcting the focus owner and the Perk assertion, a 27-check focused follow-up revalidated affected behaviour and refreshed the System and Map captures. The combined report retains 123 still-applicable initial assertions and 27 follow-up assertions, all passing. It identifies the evidence phase for each assertion and links the superseded results rather than erasing them. This is a combined audit, not a claim that every original check was rerun after the last scoped fixes.

The source validation preserves the package's normal unfinished-file guard. Abandoned transfer artifacts were moved out of staging only after their complete legitimate counterparts were verified against the immutable baseline. The guard was not weakened or bypassed.

## 7. How to view and build this source

Open either delivered Silver or Crimson PC preview using the supplied preview launcher. Grey inspection is the default. Use the preview's backdrop toggle to compare with the world view. The screenshot evidence in `qa-r64-header-stats` and `qa-r64-tooltips` comes from that executable code.

For the complete source handoff, extract every independent source ZIP part into the same fresh parent directory. Each part shares the same `Ouroboros_R64_Unified_Inventory_Header` root. Run `RUN-ME.bat` or `BUILD-AIO.bat` on Windows. The full build target is `Ouroboros_UI_R64_Unified_Inventory_Header_FOMOD.zip`.

`BUILD-R64-UPDATE.bat` is an optional compiled game-update route for an existing complete installation. It is separate from the complete source delivery. The older `BUILD-R63-UPDATE.bat` wrapper forwards to the current R64 builder. No R60 source hash gate is part of this full-source handoff.

The final source manifest and SHA-256 index describe the supplied files. Each source ZIP is CRC-checked and has its own SHA-256 recorded after creation. No compiled Windows DLL is included or represented as tested.

## 8. Remaining limits

R64 does not claim that every generated concept detail is now a fully verified native feature. The material frame artwork is retained, but live font glyphs, dynamic records and the clean surfaces beneath removed generated lettering are not pixel-identical copies of the concept image.

Three Windows DLL outputs and five generated game-font outputs remain dependent on the supplied Windows build workflow. The portable native checks exercise geometry and isolated logic, not the complete Windows plugin or Skyrim's renderer.

The following native work remains open from the prior source and is not concealed by the browser fixtures:

1. An authoritative provider for a separate genuine screenshot on every save-list row, including filtered/recycled row identity and lifetime. The selected game-owned save screenshot is retained.
2. A verified native provider for the additional save metadata fields displayed in the concept/browser fixtures.
3. Integration of the additional quest-notification objective line into the protected native player HUD. The locked HUD was not changed during this pass.
4. In-game verification of selected-instance model identity, asynchronous model loading, GPU capture/comparison, lighting, device recovery, gamepad/keyboard transitions, container transfers, actor poses and native menu callbacks.

Most approved scene images are 1672 × 941; Journal and Item Actions are 1671 × 941. Tooltip originals are 1536 × 1152. Higher-resolution display does not create additional detail beyond those sources.

These limits are also recorded in `SOURCE-MANIFEST.json`. They are the boundary between the implementation and preview checks completed here and the remaining Windows/game integration work.
