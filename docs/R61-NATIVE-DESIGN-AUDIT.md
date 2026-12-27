# R61 native design implementation and limits

## Implemented presentation

The native inventory retains its real 17×15 grid, native items, equipment, party owners, controller routing and live actor rendering. Its source geometry now places Quest Items/Keys above the full-height stats column, and the equipment sockets share one uniform transform with the generated arch. The arch's open center remains the game scene. The arch is drawn once in the foreground after the actor pass, so its metal can cover shoulders or weapons at the opening edge without painting a second socket frame.

The character column uses a measured 699-reference-pixel arch height. The resulting clear actor room is 259.159 reference pixels wide. Its vertical room remains 520 reference pixels. Compared with the previous 283-pixel room, width-limited poses may render approximately 8.4% smaller. This is a consequence of fitting the actual clear aperture, not an arbitrary shrink applied to every actor. Skyrim runtime checks are still required for head/feet visibility, rotated poses, unusual races and large equipped weapons.

Stats use actual actor values, a real portrait and the new transparent icon atlas. Primary cells consistently place icon above label above value. Carry Slots has a deliberate two-line label and one count. Regeneration and Gold remain compact rows. The 13-reference-pixel primary label size leaves actual serif clearance in all three columns, while primary numeric values remain 21 reference pixels. There are no duplicate Carry indicators.

Main navigation and party portraits use the thin shared silver family. The existing player ouroboros stays. Top terminals use the cropped Nordic dragon sculpture asset at a uniform scale. Retired floral party crowns and the older corner/rail artwork are absent from the active replacement path. The global top rail has a 4-reference-pixel inset; the expanded book is translated one ordinary-menu reference pixel to retain clearance below it.

The perk tree retains actual nodes, edges, prerequisites, ranks and rank pips. Controller zoom now works with a parked pointer and anchors to the tree center; mouse wheel zoom remains pointer-anchored and hover-gated. The existing Fit Tree action is retained.

## Shared Scaleform presentation

The seven fitted-frame wrappers and four rail wrappers now delegate to the new common-frame system. Corner raster artwork is preserved proportionally; straight rails use measured metal profiles. They do not repeat or stretch old ornamental strips. Each material surface samples the authored dark material independently from the frame, without an RGB darkening filter.

Normal menus use the already embedded `Ouroboros Reference` serif face. The global font aliases are left intact because their legacy behavior is still used by Player HUD and symbolic scripts. Dragon, Daedric, Dwemer, Falmer and controller glyph fields remain exempt. Existing baked menu-label art no longer hides live localized labels.

Confirmation dialogs preserve native choices, callbacks, wrapping and focus. They keep glyphs out of the button faces and show a separate platform-aware prompt. The prompt does not claim a B/Cancel action when the actual dialog lacks one.

## Main and Load owners

`OuroborosMainLayout61` places the passive concave leather plaque and the right-side save panel around the actual StartMenu objects. The original four native menu actions and the existing virtual Settings row keep their callbacks and controller order. Selected rows use a thin underline with a stable text size. The mountain JPEG is loaded behind the original passive wallpaper; that wallpaper is hidden only after a successful load. Native MenuHolder is never hidden as part of this replacement.

The save list remains the actual seven native renderers with native scrolling. There is one selected-save screenshot owner; no per-row screenshot feature is fabricated. The selected screenshot is uniformly contained, and native metadata fields, character selection, Select/Back/Delete actions, Continue/Load prompts and New Game options remain real objects. The actual New Game/settings source spans 1152 pixels, so that extent is fitted uniformly rather than treating it as the 920-pixel save frame. Footer spacing was checked against the native generic button bounds to avoid Select/Back overlap and a Delete button extending beyond the frame.

The separate pre-menu intro retains its existing artwork, audio clock, reveal timing and handoff. Only the settled Main/Load composition changes. The original title lettering is uniformly fitted above the live navigation rows. The intro prompt now distinguishes PlayStation Cross from Xbox A when the native platform value is available.

## Loading screen

The loading layout reuses the actual Level/XP fill, location field, lore text and platform prev/next buttons. The Level/XP, location and lore plates use shared thin frames and authored dark material. Their old passive frame owners are replaced while the existing loading visibility gates, fog ownership and native completion callbacks remain intact.

The old DataLoaded mutation that halved every load-screen record's model scale and translation is removed. The compatibility helper is a no-op. The engine now receives each record's authored scale and translation. No unsupported fixed camera translation or projection is invented. The desktop preview's illustrative model placement is not evidence of the engine's final loading-model viewport. Real loading records still need an in-game check alongside the right-side lore panel.

## Quest notification

The notification retains the exact original paired family Ornament and all eleven category timelines. Only its separate `BookContainer` is hidden, matching the approved frameless notification. Its two dedicated text fields use the serif face and a small readability shadow; Player HUD and quest tracker typography are untouched.

The notice uses a 660×120 host-pixel area centered at (640, 132) on the 1280×720 movie stage. It scales the original paired ornament uniformly. The quest name wraps in the original title gap. Exceptionally long names fit only down to 18 host pixels, then retain their full text height downward. Queue ordering, dwell/fade timing, sound observers, objective callbacks and the original native notification system remain unchanged.

## Verification performed

- Parent portable QA completed 43/43 tests after legitimate geometry expectations were updated.
- Targeted Layout, CharacterRules, Navigation, PortraitRules, ReferenceControls and LoadingScale tests passed with assertions enabled.
- MagicRules passed after its stale 2K shell-Y expectation was updated from 183 to 185. Original font-outline parsing, counter preservation, truncation and Dragon alphabet checks remain intact.
- The specific QuestNoticeQueue test passed after the view geometry change: Started/Completed/Failed order, all dwell/fade samples and long-gap behavior remain unchanged.
- Actual MTASC 1.14 compilation of the final theme source passed. The narrow final compile produced a 100,947-byte wrapper before the parent staged the full runtime/finish build.
- The existing source-derived perk camera regression and generated arch metadata consistency checks passed.
- The native tooltip agent independently reviewed the shared arch/socket transform and corrected foreground ordering in the render owner. Companion navigation and item tooltip verification belong to that agent's reports.
- Main/Load display-list tests execute the actual helper method bodies against native-owner doubles. They verify callback/focus retention, fixed labels/underlines, proportional image placement and fallback handling; they are not a Scaleform rendering claim.

## Remaining runtime gates

This environment did not build the Windows/MSVC native DLL or run Skyrim. Final game validation is still required for real engine model placement, large equipped meshes in the arch, actual save-screenshot delivery, real GFx texture/load timing, long localized labels, platform glyph selection and controller operation. The complete source is implemented; those engine-dependent visual/runtime checks are explicitly unverified.

The owned file list and hashes are in `docs/qa-r61-native-design/report.json`. Shared files such as `OuroborosParty.cpp`, `main.cpp` and `OuroborosTheme.as` also contain coordinated work by other agents.
