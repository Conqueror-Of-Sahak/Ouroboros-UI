# R62 system menus: implementation and verification boundary

## Delivered scope

The six approved 1672 × 941 system concepts are implemented as separate live UI owners. Their sculpted silverwork is sampled from the original, unchanged reference images, with masks that remove baked labels, counters, controls, and world imagery. The source coordinate layout is uniformly mapped to the native 1280 × 720 stage using 720/941. A concept screenshot is not installed as a substitute for an interactive menu.

| Scene | Browser preview implementation | Native implementation |
| --- | --- | --- |
| Main menu / Load Game | Original curved plaque silhouette, unchanged silver perimeter and branding, live menu actions, scrollable save entries, selected screenshot, metadata, and Characters mode | `OuroborosMainLayout61` and `OuroborosMainMenu` preserve the title intro, native menu callbacks, save list, character filtering, and selected engine screenshot owner |
| General Stats | Measured sidebar, all eight General fixture rows, selected category, character identity, source heading and corner work | `OuroborosConceptSystem62` repositions the existing category and statistics lists; it does not substitute browser fixture values |
| System / Load | Measured System categories, aligned save number/location columns, original full-width selection bevel, scrollable list, count, controls | Existing System and Save/Load lists, selected indices, native entries, settings, and input mapping owners remain responsible for their operations |
| Mod Configuration | Real checkbox and range inputs with source checkbox/slider artwork; value and thumb update with input | Existing SkyUI/MCM control owners remain interactive; the adapter places their native content in the measured source well |
| Loading | Separate level/XP, location, title/body lore, previous/next controls, and source loading ring; clearly marked model fixture | Native loading model, level, XP, location, lore data, and loading lifecycle are retained; passive source ring follows the existing spinner frame clock |
| Confirmation | Source frame with live headline, body, focus underline, and Yes/No callbacks | Existing native message choices and handlers remain; short two-choice messages use source geometry, while longer/multiple-choice messages use fixed-size source corners and extend only plain rails |

## Visual implementation decisions

The UI uses static painted relief artwork for its sculpted appearance; the frames are not geometry rendered by Skyrim's 3D engine. Their bevels, corners, highlights, and ornament proportions come directly from the approved concepts. Native character and item model owners elsewhere in the UI, and the loading screen's native model, are not replaced with painted frame art.

One continuous, newly authored black material lies under the Stats/System/MCM chrome. Large strips of the old concept leather were removed from those overlays because their scale differed from the new material and produced rectangular seams. The mask keeps the metal rails, corners, title plaques, divider, and etched flourishes. Main menu typography is live; the original static Skyrim/Ouroboros branding remains artwork.

Two generated assets fill regions that could not be reconstructed cleanly by masking alone:

- `main-plaque-clean-r62.png`: the continuous Main plaque interior, with the five action texts and old Load selection removed. The original concept's metal perimeter is layered unchanged above it.
- `confirmation-world-r62.png`: a clean offline world fixture behind the confirmation modal. It removes the previous baked panel so no gray wedges or old ornament remain around the crown. Native confirmations continue to reveal the actual game world.

The frame corners are never repeated or stretched independently. Browser SVG art uses uniform aspect-ratio-preserving placement; native masks use the shared vector atlas helper. The System selection highlight has its own measured 902 × 54 artwork box, separate from its 41.5-pixel text-row spacing. This prevents the bevel from shrinking horizontally to fit a shorter row.

The reference Roman font is used at deliberate, fixed sizes. Long Main/native save labels use horizontal reveal/scroll at that size. The measured Mod Configuration label has its own fixed caption size. Text is not scaled down until it fits. Long native confirmation content takes the adaptive layout path instead of compressing the original two-choice design.

## What the browser fixtures do and do not prove

The offline preview contains demonstration values, concept save thumbnails, world imagery, and a source loading model image. These fixtures make the authored composition visible without Skyrim running. Selecting another save changes the preview screenshot and its corresponding level, play time, and location. The first four entries match the approved concept; the expanded save list exercises scrolling.

The browser fixtures are not evidence that the native engine supplied those values or models. Native statistics, saves, selected save capture, MCM options, lore, and loading model continue to come from existing engine/SkyUI owners.

### Per-row save thumbnails: required feature still missing

The selected native save screenshot owner (`ScreenshotHolder` / `ScreenShotRect_mc`) is retained and placed in the measured detail frame. There is **no newly implemented native provider for an independent screenshot on every save row**.

The row adapter accepts an `ouroborosThumbnail` URL on an actual native entry. It uses an asynchronous `MovieClipLoader`, caches its state, and uniformly contains a supplied image. This is an unconnected input contract, **not a completed native feature**. The project does not populate that field through an ESS parser or native texture provider. Native rows therefore lack the independent screenshots required by the approved Load concept; browser row thumbnails are offline fixtures. The native Load screen cannot be described as an exact completed match until this gap is resolved.

The investigation in `docs/R62-Save-Thumbnail-Provider-Gap.md` identifies the verified file-path and texture APIs and the remaining authoritative row-to-file binding. It also records why reusing the selected screenshot callback or treating the displayed save number as a list index would be incorrect. No native save/load callbacks or screenshot ownership were changed during that investigation.

## Checks performed

`docs/qa-r62-system/interaction-results.json` records the browser interaction checks and their measured evidence. The pass used headless Chromium at 1672 × 941, loaded from `file://` under ordinary browser security. No `--disable-web-security` flag or canvas-origin bypass was used.

The recorded checks cover:

1. The first four concept save names fit their fixed-size title fields.
2. Selecting Riverwood updates selected index, screenshot fixture, level 23, location, and play time 28:11:09.
3. Characters mode remains accessible.
4. Selecting the character restores the expanded save list.
5. General Stats contains eight rows, the first sidebar row begins at source y≈199, and the last value row stays above the footer.
6. Selecting Combat changes the actual category route and heading.
7. An MCM checkbox changes its real input state.
8. The MCM range changes from 65 to 66 and its value reads 66%.
9. Loading has independent title/body owners, a ready source ring, and no main menu navigation.
10. Next Tip changes the actual lore text to the next entry.
11. Confirmation contains live headline/body, with the legacy `choice-metal` frame hidden.
12. No invokes the existing return-to-HUD callback.

A thirteenth check selects the last of the 16 preview saves and verifies that its location is High Hrothgar and its play time is the matching extended fixture value, rather than the first concept save's metadata. The final recorded interaction run passed all 13 checks with zero page errors.

The screenshot pass covers `main-load.png`, `stats.png`, `system-load.png`, `mcm.png`, `loading.png`, and `confirmation.png` in the same QA directory. Inspection caught and corrected the Main plaque seam, selected-row rectangular backing, clipped XP text, loading first-line font override, legacy confirmation frame, gray world wedges, clipped confirmation corner knots, shrunken System selection bevel, and long sidebar caption. Shared navigation overlap was reported to the root integration owner and corrected in the shared helper before the final capture.

The owned ActionScript source compiles with MTASC version 8 and a 1280 × 720, 30 fps header. That compilation includes the Main, Loading, and System adapter dependencies. Numeric font-size markers are used consistently so the shared ThemeLive font pass does not interpret a Boolean marker as a one-pixel size. ThemeLive recognizes the concept spinner and does not reapply the old lake-spinner geometry.

## Native runtime gates still required

This environment does not have Windows or Skyrim. Compilation, source inspection, browser input checks, and image comparison do **not** establish a successful in-game render or a hardware gamepad pass.

Before calling the native mod fully validated, run these concrete gates on the intended Skyrim build and mod stack:

- Confirm native Journal/Stats/System/MCM display-list names resolve to the intended owners. The adapter uses the known fields plus compatibility aliases, but every runtime namespace cannot be verified here.
- Open Main Load and System Load with a real collection of saves; verify selected capture arrival, metadata, row recycling, scrolling, character filtering, and the original save/load callbacks. Independent row thumbnails remain unavailable until a provider is implemented.
- Inspect actual localized or unusually long labels and long lore. Verify fixed-size horizontal/vertical reveal and that every choice in adaptive messages remains reachable.
- Exercise MCM pages from the actual installed mods. Arbitrary native option layouts are kept inside their real owner and uniformly fitted; this is not a claim that every mod's custom option layout has been visually compared with the True Flasks reference.
- Inspect the loading model, source ring, XP updates, lore changes, caustic/light reveal, and completion transition in Skyrim. The adapter deliberately retains engine ownership and does not estimate loading progress.
- Navigate the six routes with the actual controller mapping, verify focus and return paths, and then verify the optional keyboard path. Browser key/input testing is not hardware gamepad testing.

These are runtime acceptance gates, not completed tests. No native screenshot, game render, or hardware input result is represented by the offline preview captures.
