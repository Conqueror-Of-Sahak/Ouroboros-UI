# R61 Modern ARPG — implementation and verification

## Release state

The approved visual design and live-item-tooltip path are implemented in the editable R61 source. The supplied art, browser previews, portable native logic, Scaleform authoring and installer contracts have been checked. **A complete Windows plugin build and an actual Skyrim test remain required.** No existing DLL was relabelled as a newly compiled R61 plugin, and browser captures are not described as game screenshots.

The starting point was the complete R60 2K source. Its 5,860 manifest records were verified before editing. That baseline remains separate. The current complete source has its own freshly generated index; it does not depend on applying a partial patch to an uncertain R60 folder.

## Actual 3D item tooltips

The native tooltip uses Skyrim's `Inventory3DManager` inventory-entry loader. Selection carries the inventory owner, base form, unit UID/signature, worn hand and scope. An unresolved selected unit is reported as unavailable rather than silently replaced with a different copy. The tooltip never substitutes its inventory icon or generated artwork for a missing model.

The item occupies a dedicated proportional viewport. Capture and display stay on the GPU. Selection generations and source/capture stamps reject stale frames after an item change. Loading and unavailable states are explicit. The selected inventory-entry wrapper and its owner remain alive through pending asynchronous loads. Borrowed engine extra data is not deleted by the tooltip.

Compare Equipped retains two actual GPU model renders. Skyrim exposes one live scene here, so the focused card owns the live model while the other card retains its last real render. Moving focus transfers the live scene. This is not two independently animated native scenes. Capture is paced at 24 frames per second, and thumbnail rendering pauses while the tooltip owns the scene.

The browser cannot execute Skyrim's renderer. Its model well therefore reads **“3D model — Available in Skyrim”**. This is an honest offline state. The browser verifies the surrounding layout and interaction without manufacturing evidence that a mesh ran in the game.

The existing rarity logic remains Common, Uncommon, Rare, Exquisite and Gold. Each tier has a distinct generated metal frame; the scoring still follows actual enchantments rather than item price or an invented material rule. Long names and descriptions scroll at readable font sizes. Full Details and Compare Equipped are available through Item Actions with D-pad navigation and B to return.

## Visual implementation

### Inventory and character

The player ouroboros remains. Nordic dragon terminals replace the old top ornaments. The new arch incorporates all ten equipment sockets into its two structural sides. One measured transform drives the visible sockets, item placement, masks and hit targets, avoiding detached connector lines and independently stretched boxes.

The native arch opening reveals the current game scene. It is not filled with a mountain illustration in the plugin. Browser screenshots use an explicitly identified world fixture. The actor is rendered behind the arch's metal foreground so poses and weapons cannot simply paint over the rim.

The measured clear actor width is 259.159 reference pixels, versus 283 previously; the vertical allocation remains 520. A wide pose that is limited by width may therefore fit approximately 8.4% smaller. This is recorded as a specific in-game acceptance item, rather than claiming that every actor pose has already been verified at unchanged apparent size.

Quest Items and Keys occupy the raised tray, with a separate gap before the character panel. Primary stats follow **icon, label, value**, including the four resistances. Carry Slots has one count. The backpack remains 17 by 15 cells, with 153 starting cells; capacity, stack footprints and permanent Stamina investments retain their existing behavior.

Companion inventory now keeps 15 visible rows and scrolls its real inventory. Large inventories no longer shrink every cell to fit or leave overflow unreachable. Equipment sockets are also in the gamepad navigation graph. The five visible party portraits remain a paged view, not a five-member roster limit.

### Materials, frames and typography

The main leather was generated as a dark, fine-grained material. Its generated pixels are preserved and it is displayed at gain 1. Seven authored-dark background choices remain. Whole frame images are not tiled over panels. Complete corners scale proportionally, and continuous edge profiles join them around the actual component bounds.

All five rarity frames, the shared frame, material, equipment arch, dragon terminal and stat atlas match their generated source bytes in the native, browser and Dialogue asset locations. The 12 stat icons use measured uniform containment. The new reference serif is selected explicitly; existing native language and symbol glyph merges remain.

The old active frame owners have been replaced. Historical source artwork can remain in the full editable kit without being drawn by the current presentation. No global darkening filter was added to manufacture dark material variants.

### Other menus

- **Magic:** the shared frame, legible category and spell lists, nine categories, hand assignment, favorites, forgotten-spell archive, active effects and original Dragon alphabet paths remain.
- **Journal:** the existing eleven Skyrim quest-family ornament sets remain, verified against the baseline in both preview finishes and the native quest movies.
- **Dialogue:** the NPC portrait is restored beside the actual live subtitle content. The portrait remains proportional, long text remains accessible, existing portrait preferences and fallback behavior work, and the removed decorative clasp is not reintroduced.
- **Main and Load:** the Main navigation remains visible while the real save list, save preview and metadata occupy the adjacent panel. Intro timing and existing callbacks remain owned by the original menu. The browser uses a labelled save-preview fixture because it has no engine save capture.
- **Loading:** level/XP, location and lore controls use the shared frame. The former global half-scale/half-offset model patch is removed. Actual loading-model scale, rotation and placement remain record-authored and require in-game review across representative records.
- **Messages:** the confirmation controls retain their real callbacks and default selection. Input hints are outside button labels. Quest notifications preserve the original family ornaments, queue and timing in their separate owner.
- **Map and Perks:** the existing native handoff is retained; a browser illustration is not presented as functional game-engine behavior.

The player resource HUD and tracker were outside this redesign. All 276 files in the protected native and runtime HUD directories match the verified baseline byte for byte.

## Defects found and corrected

| Finding | Correction and evidence |
| --- | --- |
| Old modal decoration expanded over the comparison area and obscured text | Its button art now has its own positioned containing block; refreshed comparison captures show both cards clearly. |
| Item Actions buttons were inside the background-disabled scope | Action controls render outside that scope and remain actionable. |
| Closing Full Details while holding the D-pad immediately changed the underlying selection | Held navigation is suppressed until release during the modal handoff; the production controller regression covers it. |
| Companion inventories shrank or clipped large inventories | Fifteen visible rows plus real scrolling; portable navigation reaches all 1,105 cells in a 65-row fixture. |
| Companion gear was absent from gamepad focus targets | All ten measured equipment sockets publish aligned targets. |
| A stale player-only tray/stat focus index could survive a companion transition | Focus restoration now respects the active owner and available target set. |
| Actor weapons could cover the arch metal | The arch draws once after the actor and before equipment contents. |
| Main navigation and expanded folio could touch | A small measured gap was added without reducing the content scale. |
| The loading XP bar inherited an obsolete translation | It now stays inside its level header. |
| A legacy loading patch reduced all models to half scale | That global scale/offset mutation was removed. |
| Some tests expected old grid, font, frame and geometry contracts | Expectations were updated to the approved implementation while retaining interaction, callback, reachability and failure-path assertions. |
| Old Journal/System/General Stats footer raster and repeated vine row separators remained active in the browser | Replaced the retired chrome with the continuous shared rail; original quest-family emblems remain. |
| Tall hover cards could cover the bottom controller prompts | Native and browser placement now reserve the actual action-footer bounds plus a safe gap. Long text scrolls without shrinking model, font or corner scale. |
| Previous preview export could depend on a tainted canvas | The current frame renderer uses live canvas drawing and avoids the failing export path; normal file and HTTP checks run without disabling browser security. |

## Verification evidence

The individual JSON reports are the authoritative counts. They distinguish executed checks from platform gates.

| Check | Result and scope | Evidence |
| --- | --- | --- |
| Portable native and production-input regressions | **43/43 pass**: 39 engine-independent C++ targets plus Magic frame alpha, saved-grid reflow, controller translation and perk-camera input | `docs/qa-r61-portable/report.json` |
| Browser menu regression | **56/56 checks pass, zero JavaScript exceptions.** Viewports include 720p, 1080p, 2K, 4K, 16:10 and ultrawide; both finishes, file/HTTP security, rarity, scrolling and menu functions | `docs/qa-r61-preview/` |
| Actual Dialogue runtime | **12 checks pass**, zero JavaScript errors; five viewport shapes through file and HTTP launch, long subtitles, portrait fallback and preference | `docs/qa-r61-dialogue/report.json` |
| Asset identity and protected content | Ten generated source records verified; seven materials at gain 1; five assembled frame roles; ten sockets; twelve icons; eleven quest families; 276 HUD files unchanged | `docs/qa-r61-assets.json` |
| Scaleform authoring | Fresh shared frame/material wrappers and theme adapters compiled; original protected quest artwork retained | `docs/Book-Cover-Scaleform-QA.json`, `docs/qa-r61-scaleform/report.json` |
| Installer choices | **40,320 combinations valid**, 1,199 supplied base files | `docs/FIXED-PACKAGE-VALIDATION.json` |
| Installer regressions | **24 tests pass, zero skips**, including real PowerShell validator/stager checks | `authoring/R61_BUILD_AND_PACKAGE_REVIEW.md` |
| Source preflight | Three dependency manifests, actual FOMOD template, 518 supplied runtime inputs, launcher/archive revisions, and every PowerShell script's syntax pass | `authoring/R61_BUILD_AND_PACKAGE_REVIEW.md` |
| Update staging | 1,792 authored entries resolve; all FOMOD references have payloads; no stale DLL is presented as rebuilt | `authoring/R61_BUILD_AND_PACKAGE_REVIEW.md` |
| Exact frontend build gate | **31 files, 317 tests pass, zero failures or skips**; final Main helper and real title fitter included | `docs/qa-r61-frontend/report.json`, `authoring/R61_BUILD_AND_PACKAGE_REVIEW.md` |

The visual review checks sharpness, complete corners, proportional equipment apertures, content clearance, icon/text order, long text, clipping, footer placement, stale frames and unwanted legacy art. No reviewed browser screen is used to certify GPU rendering or native font metrics inside Skyrim.

## Remaining release gates

1. **Build on Windows.** Run the complete build against the pinned dependencies, supported Skyrim inputs, Visual Studio C++ toolchain and Windows SDK. The installer correctly leaves three DLLs and five game-font extraction outputs as build-time requirements. The source checks here are not that build.
2. **Validate actual tooltip meshes.** Test plain, enchanted, tempered, poisoned, left/right worn and follower-owned copies, plus modded and model-less forms. Confirm the real selected instance appears and comparison focus changes the live model correctly.
3. **Exercise asynchronous lifecycle changes.** Rapidly change selection, close/reopen, open a book or console, and remove/drop/transfer the item while a model loads. The entry wrapper is retained, but the underlying ExtraDataList remains engine-owned; actual removal timing requires engine evidence.
4. **Review actual rendering.** Check transparent NIFs, enchantment effects, lighting, Community Shaders/ENB combinations, device/window recovery, actor poses, and representative loading records. Confirm the world aperture really shows the current scene at the user's game settings.
5. **Complete native input acceptance.** Verify the gamepad paths, held-button modal handoff, comparison scrolling, companion gear, party paging, actual save/load callbacks and restored focus in Skyrim. Review in-game captures at 2K and at a narrow and ultrawide resolution.

These are explicit release gates, not a claim that defects remain in every case. They identify behavior that the available environment cannot execute. The detailed model ownership review and reproducible commands are in `authoring/NATIVE_TOOLTIP_IMPLEMENTATION_REVIEW.md`.

## Source and build use

The source archives are independent parts sharing one `Ouroboros_R61_Modern_ARPG` root folder. Extract all parts into the same fresh parent folder. `SOURCE-MANIFEST.json` covers all source files and the SHA256 index; `SOURCE-FILES-SHA256.json` excludes itself and the manifest to avoid circular hashes. Each archive has its own SHA256 and CRC verification receipt.

Use `BUILD-AIO.bat` for the complete Windows build. `BUILD-R61-UPDATE.bat` is the source-driven overlay build for an already complete compatible installation. The complete source itself does not require the older Apply-Update script that failed on `PC-Preview/character-stats-overlay.css`.
