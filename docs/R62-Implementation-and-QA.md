# R62 Concept Matched — implementation and QA

## Status and scope

R62 replaces the rejected R61 presentation with measured static artwork from the eighteen approved concept references. The original source PNGs are retained unchanged. The implementation keeps the existing owners of item records, portraits, game models, save data, quests, controls and callbacks.

**No Windows DLL was built in this environment and no Skyrim session was executed.** The evidence below covers portable native logic, source review, compiled ActionScript/movie assets and browser rendering. Those are useful checks with specific limits; they do not establish native visual or functional acceptance in the game.

The current handoff is source revision **R62 Concept Matched**, package version **0.62.62.0**. Navigation, source synchronization, asset verification, focused world/Inspect checks and the final staged-movie compile have passed the checks recorded below. The running-preview capture report contains seventeen captures with zero errors or missing referenced artwork. The standalone Inspect image is refreshed before archival; frozen-source indexing follows the final files and captures. **Exact concept feature parity remains incomplete: independent native save-row thumbnails are a required missing feature.**

## Artwork and rendering approach

`authoring/reference-concepts-v2/` contains all eighteen approved images. Sixteen are 1672 × 941; `06_Journal.png` and `15_Item_Actions.png` are 1671 × 941. Runtime copies feed native texture sampling, browser SVG masks and Scaleform image libraries. Masked components preserve the source's metal highlights, recessed channels, shaped edges and ornaments.

The source images are used for static UI detail. Baked names, numbers, portraits, items and scene imagery are removed from the relevant chrome samples so the live owners can render independently. No complete concept screenshot is used as a substitute for a functional menu. A material layer fills the live content wells behind the masked frame.

The default material is `black-leather-r62.png`, authored as a dark 1774 × 887 texture. It is sampled proportionally at its authored brightness. It is not a bright material made dark by a runtime overlay. Complete frames are not tiled. Corners and symbols retain uniform scale; only plain rail spans extend where a live layout needs additional room. Existing optional materials remain selectable.

Native and browser live text use supplied font resources. Liberation Serif is distributed unchanged under the `ConceptRoman` filenames, with its license in `docs/ConceptRoman-Font-License.txt`. Scaleform continues through the reference-font bridge. This is a live-text substitute for the concept image's generated lettering; it cannot be pixel-identical to that lettering for arbitrary names or localization.

### Main implementation files

| Area | Current sources |
| --- | --- |
| Browser shared masks/materials | `PC-Preview/concept-art-r62.js` and `.css` |
| Browser Inventory | `PC-Preview/concept-inventory-r62.js` and `.css` |
| Browser system family | `PC-Preview/concept-system-r62.js` and `.css` |
| Browser world family | `PC-Preview/concept-world-r62.js` and `.css` |
| Measured masks and layouts | `authoring/concept-inventory-r62.json`, `concept-system-r62.json`, `concept-world-r62.json` |
| Native Inventory | `OuroborosConceptInventory62.h`, generated `OuroborosConceptInventoryData62.h`, layout/stats/party/Grid adapters |
| Native world/modal/navigation | `OuroborosConceptWorld62.h`, `OuroborosConceptModal62.h`, `OuroborosConceptNavigation62.h`, `OuroborosPages.cpp`, `UIRoot.cpp` |
| Container layout and focus | `OuroborosContainerLayout62.h`, `OuroborosContainerFocus62.h`, `Grid.cpp`, `LootBarter.cpp` |
| Scaleform | `authoring/theme/OuroborosConceptArt62.as`, `OuroborosConceptSystem62.as`, `OuroborosConceptWorld62.as` and existing wrapper entry points |
| Actual Dialogue webview | `runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/` |

Native header paths in this table are under `native/GridInventory/src/ui/` unless otherwise stated. Party implementation also uses the existing `native/GridInventory/src/game/` owners.

## Coverage of all eighteen references

Coverage in this table means the corresponding source route has an adapter. It does not mean that all illustrated native features are delivered. Independent save-row thumbnails remain missing, and native execution is an outstanding gate. Browser fixtures exercise the editable preview and do not replace the game owners.

| # | Approved scene | Implemented content and preserved owner | Preview boundary |
| --- | --- | --- | --- |
| 01 | Main Menu / Load | Shaped side panel and load frame around the original menu actions, character filter, save records, selected screenshot and load callbacks | Offline save records and thumbnail illustrations |
| 02 | Inventory | Party arches, player Ouroboros, square-cell board, Quest/Keys tray, vertical stats, connected equipment arch; actual inventory/actor/model owners | Fixture portraits, items and world; native model status is explicit |
| 03 | Magic | Measured school list, spell rows, selection, information and model area; real spell/equip/favourite owners retained | Sample spells and preview effect imagery |
| 04 | Perk Tree | Scene-specific navigation and supporting frame around the existing native skill/perk graph, actor values and confirmation flow | Interactive sample graph is not the Skyrim graph |
| 05 | World Map | Guarded native footer and location frame use verified SkyUI `bottomBar`, `buttonPanel`, `MarkerDescriptionObj` and `ClickSelectedMarker` owners. Actual camera, markers and travel are preserved; unsupported replacement maps retain their original presentation | Illustrative map fixture; no actual travel |
| 06 | Journal | Quest list, details, objectives and footer around the original quest selection/data; eleven original Skyrim quest-family ornaments retained | Sample quests use the available original family art |
| 07 | General Stats | Scene-specific frame, categories and values around existing game statistic lists | Sample category/value rows |
| 08 | System / Load | Original System, settings, mapping and save/load owners repositioned within the measured frame | Sample saves and settings; native callbacks are not executed |
| 09 | Mod Configuration | Original MCM options owner remains responsible for sliders, toggles, values and callbacks | Preview controls exercise DOM state only |
| 10 | Dialogue | NPC portrait well, name, subtitle and choice treatments; portrait preference and existing native portrait/dialogue provider retained | Actual PrismaUI HTML/CSS/JS is browser-tested with fixture data |
| 11 | Loading | Measured lore/title/level/progress treatment; original loading-record model and timing remain owned by the game | Model/scene fixture; no game loading process |
| 12 | Confirmation | Measured sculpted frame around real message text, buttons, default selection and callbacks | Confirmation fixture and live preview controls |
| 13 | Container / Loot | Native paired boards, live partner title, merchant gold, transfer rules, independent focus, complete page geometry and current material | **No browser Container/Loot fixture is supplied** |
| 14 | Quest Notification | Existing quest-notice queue/timing and original family emblem remain; concept chrome is passive | Notification fixture does not prove native event delivery |
| 15 | Item Actions | Scrollable native action rows keep real callbacks and disabled conditions; rows participate in gamepad navigation | Preview actions use sample inventory state |
| 16 | Item Inspect | Existing selected-object model capture, orbit, zoom and reset remain inside the measured frame | Distinct provider-backed browser Inspect preview covered by the focused QA run; native renderer unavailable offline |
| 17 | Forgotten Spells | Existing spell archive, restoration choices and confirmation owner retained in the measured layout | Sample archive state |
| 18 | Active Effects | Existing active-effect selection, description and live values remain in the measured Magic family | Sample active effects |

### Required missing feature: independent native save-row thumbnails

The Main/Load adapter retains the genuine selected save screenshot through its existing screenshot holder. A per-row hook can consume a supplied `ouroborosThumbnail` URL and contain that image proportionally, but no native provider supplies those URLs. **Different genuine screenshots on every save row are required for exact concept fidelity and are not implemented.** Browser row images are fixtures and do not close that gap.

The precise missing prerequisite is an authoritative binding between each native Scaleform entry, after character filtering and list recycling, and its exact save filename. Displayed save numbers and row positions are not verified filename identities. Reusing the shared selected-screenshot URL would duplicate the selected image, not produce genuine per-save thumbnails. `docs/R62-Save-Thumbnail-Provider-Gap.md` records the verified APIs, native SWF evidence, missing identity contract and acceptance requirements. The R62 finalizer therefore declares `all_concept_features_implemented: false` and lists this required native feature gap for the final manifest.

## Inventory geometry and input

The logical player board remains **17 × 15 = 255 cells**, starting with **153 unlocked cells**. The main viewport displays fourteen complete rows of 43.25-source-pixel square cells. The original generated example has inconsistent subdivisions; the functional board uses consistent square geometry. The measured fit is 2.23% smaller than the initial 44.235-pixel fit so the final visible row clears the unchanged capacity plaque. The fifteenth logical row and overflow remain accessible by scrolling and focus movement.

Plain side rails continue fourteen source pixels farther down while corners and the capacity plaque retain their source proportions. The plaque reports live capacity. A separate slim gutter indicator reports scroll position. Quest/Keys uses a centered six-by-three set of square cells in its original wider frame; item art is uniformly contained.

Statistics keep icon, label and value at distinct vertical levels. The Carry Slots label fits its allotted width. Resistance source masks remove the baked values, including the faint duplicated Shock percentage found during review. Character/world rendering remains inside the true native arch aperture, with the actual equipment owner supplying the ten socket contents.

Follower storage keeps its full cell count and scrolls rather than shrinking. Container screens use fifteen visible square rows. The partner board explicitly publishes its own cell size and geometry, so it cannot inherit a small Quest/Keys or popup fit. Its focus belongs to the current source reference and is independent of player focus. Switching boards restores the corresponding logical point; D-pad movement across a partner page boundary stays within its visible viewport.

Modal routing keeps directional input with the active quantity/confirmation owner. Compact up/down now follows the same modal routing as left/right, and queued grid movement is cleared while a modal is open. This prevents hidden D-pad repeats from being replayed when the modal closes.

## Item tooltips and actual models

R62 retains the five authored sculpted rarity frames from the previous functional implementation: **Common, Uncommon, Rare, Exquisite and Gold**. Their material and typography now follow R62. These frames are separate authored assets; the eighteen approved scene images do not contain a separate complete five-card rarity sheet.

The native tooltip/model lifecycle still selects the actual inventory entry, including owner and unit identity. It uses Skyrim's `Inventory3DManager` and retains actual GPU captures for comparison. The engine's single live scene belongs to the focused comparison card; the other card retains its own real render until focused. No item-icon substitution was added to that pipeline.

Hover placement reserves the actual action-footer bounds. Full Details and Compare Equipped keep complete, scrollable text. Both card backgrounds follow the selected material, including the outer comparison surface. Browser material changes update the live card and mask underlays instead of allowing an older renderer to restore the retired background.

The offline preview reports that actual 3D rendering is available in Skyrim. It has no native NIF renderer. The source review and portable model-rule tests do not establish that GPU capture, asynchronous model loading, enchantment presentation or device recovery works on a particular installation; those remain game-runtime checks.

## Defects corrected during this pass

| Concrete finding | Correction |
| --- | --- |
| Retired backing canvases remained visible behind the source chrome | Route-owned R62 layers suppress the retired presentation without replacing live content |
| Legacy navigation transforms and backing layers survived menu changes | Scene-specific navigation is remapped uniformly; route cleanup removes stale family layers |
| Font override lost to an earlier CSS layer | Owned live text overrides are applied in the relevant font layer |
| Capacity plaque was obscured by the last row | Fourteen complete square rows use the measured 43.25-pixel fit; capacity remains in the original plaque |
| Carry Slots text was truncated and Shock showed a faint baked duplicate | Corrected label width and source mask wells |
| Tray rails ended before their intended boundary | Closed and centered the complete tray grid |
| Full Details could restore the old material or hide sculpted card metal | Material refresh and card-specific chrome visibility now remain consistent |
| Container cells could inherit an unrelated tray fit | The inventory-only tray branch is scoped correctly; partner cell fit is explicit |
| Switching to the partner board was overwritten by player focus on the next frame | Added separate source-scoped partner focus and routed compact movement by active side |
| Partner child allowed a strip of the next page to draw below its last row | Removed the extra pixel from concept child bounds |
| Compact modal up/down could accumulate deferred grid movement | Route those directions to modal keys and clear pending grid nudges while modal |
| Native action rows excluded gamepad navigation | Added navigation participation while retaining callbacks and disabled gates |
| Locals named `concept` were invalid in C++20 | Renamed the offending identifiers in the reviewed files |

## Recorded verification

The reports are the authoritative evidence. Current counts are separate suites, not a single total of unique end-to-end scenarios.

| Suite | Recorded result | Evidence |
| --- | --- | --- |
| Portable native and production-input regressions | **43/43 pass**, assertions enabled; native Windows/renderer gates remain outside this run | `docs/qa-r62-portable/report.json` |
| Actual PrismaUI Dialogue HTML/CSS/JS | **12/12 checks pass**, zero JavaScript errors; file and HTTP launch, five viewport shapes, long text, portrait fallback and preference | `docs/qa-r62-dialogue/report.json` |
| Browser rarity tooltip and comparison checks | **24/24 pass**, zero JavaScript errors; four viewport shapes, all five bands, model/status bounds, material change and route restoration | `docs/qa-r62-inventory/browser-tooltip-results.json` |
| Inventory-specific native geometry and review | Portable layout/focus checks and source review; no Windows runtime claimed | `docs/qa-r62-inventory/native-results.json`, `native-review-r62.json` |
| System preview interactions | **13/13 pass**: saves/characters, stats, MCM, loading and confirmation | `docs/qa-r62-system/interaction-results.json` |
| Scaleform wrappers | **14 entry points / 52 staged movies compiled successfully**, including the guarded native Map adapter | `docs/qa-r62-scaleform/report.json` |
| Atlas/mask checks | **25 libraries rebuilt**; original source dimensions/hashes and mask coverage recorded independently | `docs/qa-r62-art/atlas-build.json`, `mask-coverage.json` |
| Shared navigation | **50/50** route/viewport/finish cases pass, including assertions that retired navigation backing canvases remain hidden | `docs/qa-r62-navigation/report.json`; runner `authoring/qa_concept_navigation_r62.cjs` |
| Source synchronization | **Pass:** 42 embedded module copies, twelve changed authored modules and two protected HUD payloads | `docs/qa-r62-source.json` |
| Asset identity and staging | **Pass:** 18 approved concepts, 29 canonical assets across four owners, seven materials, eleven original quest families and 22 finish mappings | `docs/qa-r62-assets.json` |
| Focused world/Inspect QA | **44/44 pass**, zero JavaScript errors; world-menu interactions and distinct provider-backed browser Inspect preview | `docs/qa-r62-world/report.json` |
| Running-preview captures | **17 captures**, zero JavaScript errors and no missing referenced artwork; Container/Loot is explicitly excluded because no browser fixture exists | `docs/qa-r62-preview/report.json` |
| Source package preflight | Checks 631 supplied inputs against 639 requirements; five generated font outputs and three DLL outputs belong to later build steps | `docs/qa-r62-source-preflight.json` |

The shared-navigation runner covers five viewport shapes from 1280 × 720 to 3840 × 2160, including 3440 × 1440 ultrawide, both finishes, and five route transitions. It checks label bounds, overlap, inherited transforms, stale family backing layers and hidden retired canvases.

The expanded `OuroborosCompanionNavigationTests.cpp` checks all **1,105 follower cells** across 65 rows with fourteen visible, and all **1,105 partner cells** across fifteen-row pages. It checks independent positions after side switches, page crossings, resized surfaces and source invalidation. It compiles with assertions and `-Wall -Wextra -Werror` in the portable environment.

`OuroborosPackingTests.cpp` also verifies the full 255-cell board and reachability of its final logical row. Tooltip layout and model-rule tests cover the preserved geometry/ownership contracts. `docs/qa-r62-inventory/native-review-r62.json` records the final focused review of native modal, navigation, inspect, container and input changes.

The final protected PlayerHUD comparison against the **R60 baseline** found **173 native files and 103 runtime files unchanged: 276 total**. That is preservation evidence for those directories, not a test of the new menus. The build package now declares **639 required inputs**. Preflight checks the **631 supplied files**, deferring five font outputs and three DLLs to their generation/build steps.

### Captures suitable for current review

Use the current final captures, not the numbered intermediate inventory iterations:

- `docs/qa-r62-inventory/11-final-inventory.png`
- `docs/qa-r62-inventory/10-tooltip-common.png`, `10-tooltip-uncommon.png`, `10-tooltip-rare.png`, `10-tooltip-exquisite.png`, `10-tooltip-gold.png`
- `docs/qa-r62-inventory/12-compare-details.png`
- Seventeen running-preview scene captures under `docs/qa-r62-preview/`, with system/navigation reports and focused world/Inspect captures under `docs/qa-r62-world/`. The standalone Inspect capture is refreshed before final source archival.

Screenshots establish the state of the browser implementation at capture time. They do not establish that a native container, model, save or dialogue callback executed in Skyrim.

## Remaining build and game gates

1. **Compile the complete Windows native projects** against the pinned dependencies and run the declared regression targets. The portable C++ run does not compile the SKSE/D3D integration translation units.
2. **Exercise all native menu routes in Skyrim.** Check actual Scaleform clip names, transforms, mask order, text, input focus, callbacks and control prompts at the target display sizes.
3. **Verify actual model lifecycle and identity.** Include modified instances, equipped/unequipped comparisons, rapid selection, close/transfer while loading, lighting, enchantments and device recovery.
4. **Verify gamepad transitions and live layout.** Include party changes, inventory scrolling, partner side switching, large containers, quantity/confirmation dialogs, model orbit/zoom, actor poses and arch clipping. Confirm keyboard/mouse handoff remains usable.
5. **Implement the required independent native save-row thumbnail provider.** Establish the exact filtered-row-to-save-filename identity first, then validate distinct screenshot ownership and lifetime without altering Load/Save/Delete/Characters behavior. The selected detail screenshot already remains game-owned. See `docs/R62-Save-Thumbnail-Provider-Gap.md`.
6. **Complete final visual acceptance against the references.** Static source relief is retained, but live text, data, portraits/models, uniform grid corrections and finite source resolution prevent a universal pixel-for-pixel screenshot match.

## Source handoff

Run `RUN-ME.bat` in a fresh non-system-drive folder for the complete Windows build. Successful output is `dist/Ouroboros_UI_R62_Concept_Matched_FOMOD.zip`. The optional `BUILD-R62-UPDATE.bat` produces `dist/Ouroboros_R62_Concept_Matched_Game_Update.zip` for an existing complete installation. That overlay builds GridInventory and OuroborosHUD, stages current dialogue resources, and does not supply a newly compiled Dialogue DLL.

The current build consumes the supplied art and movies. The R62 atlas/mask generators and `PC-Preview/sync-modern-preview.py` are the deliberate authoring path. Older generators and reports remain historical material and are not evidence for new R62 output.

`authoring/finalize_r62_source.py` is prepared to write the frozen source hash index/manifest and, optionally, source ZIP parts outside the source tree. It verifies the eighteen original native/browser copies before indexing and records actual available report paths/counts. **Preparation of that script does not execute indexing or create archives.** Final hashes belong to the last frozen source state; any later edit requires reindexing.
