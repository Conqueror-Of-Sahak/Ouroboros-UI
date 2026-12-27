# R82 System and General Stats

The System and General Stats layouts are implemented in both the desktop preview and the native AS2 controller. The source follows the approved three-column composition and adapts its live content to the aperture of the final approved whole-image frame. The frame and other artwork keep their original aspect ratio.

## Layout

The coordinate source is `authoring/system-stats-layout-r82.json`, on a 1672 × 941 design canvas. `OuroborosSystemLayout82.as` and the preview's `layout82` object carry the same values.

| Area | Implemented placement |
| --- | --- |
| Page headings | y = 180; 32 px type with compact leading, clear of the metal and ornamental rules |
| System sidebar | y = 235; 49 px rows, with a separate gap before Quit |
| Save list | y = 225–801; six 96 px rows visible, additional saves remain in the scrollable native list |
| Selected save | Existing screenshot owner contained above live name, race/level and save facts |
| General / Quest / Combat | Left ledger column, section starts y = 240 / 437 / 634 |
| Magic / Crafting / Crime | Right ledger column, section starts y = 240 / 437 / 634 |
| Ledger records | Four visible rows per category, 32 px spacing with unchanged 23 px type; the final rule ends at y = 802, clear of the footer. Additional records remain accessible through paging and scrolling |
| Footer | y = 810–840; live native actions retained |

Headings, sidebar actions, ledger rows and save information are live text. Hanging banners, standing-stone decoration, landscape and ornamental rules use independent whole images. Native decoration loads into the existing passive ornament underlay so image edge pixels cannot cover the native data owners.

## Native data and controls

The System adapter keeps the native save array, selected index, scroll position, row callbacks and save/load actions. It repositions the actual label and save-number fields. Selected-save details use the existing `PlayerInfoText` fields, including the real race, level, location, play time and date. The selected screenshot remains the game's `ScreenshotHolder`.

The Stats adapter reads `StatsPage.CategoryList.entryList[*].stats`. It displays all six categories together and retains the original records. Category selection, right-stick input, mouse-wheel scrolling and paging call the existing native owners. Values are not replaced by desktop fixture values. A genuine native character-identity field is repositioned only when the page exposes one.

The desktop preview intentionally uses its existing sample save/stat records and independent whole-image landscape fixtures. These pictures are not captures from the user's saves. Their fixture status is recorded in the DOM and accessible descriptions.

### Per-row save screenshot boundary

A verified native provider for a screenshot URL on every save-list entry is still absent. The controller consumes `entry.ouroborosThumbnail` only when that exact real entry supplies a string URL. Without it, the thumbnail slot remains empty. The shared selected-save URL is never copied into every row, and no save-file-to-row identity mapping is invented. A recycled row clears its old image before loading another; a delayed callback from its previous save is rejected.

## Build and verification

Use the existing MTASC compiler and standard library:

```sh
python authoring/compile_theme_r82.py --mtasc /path/to/mtasc --std /path/to/mtasc/std
```

The optional `--check-only` flag compiles and validates a temporary movie without installing it. `--protected-theme /path/to/preserved/ouroboros_theme.swf` also records and checks the preserved movie's hash before and after the operation.

The wrapper refuses stale or incomplete AS2 metadata, missing asset keys, changed image libraries, incorrect exported symbols and PNG dependencies that changed after compilation. It validates all 55 current image libraries separately from the theme controller. It records the actual authoring source hashes, rejects sources that change during the build, validates the compiled Flash 8 movie and required R82 references, then atomically replaces the destination. It never compiles directly into an existing hardlinked movie.

The actual build result and preserved-baseline evidence are recorded in `docs/qa-r82/native-theme-build.json`. Image-library hashes remain in `build-tools/R82AuthoredAssets.json`; the compatibility movie hash gate remains `build-tools/R81RuntimeAssets.json`.

The focused source checks run with:

```sh
node --check PC-Preview/concept-system-r62.js
node --test tests/system-layout-r82.test.cjs tests/system-scrollbar-r79.test.cjs
```

They execute the edited AS2 methods against display-list doubles and check native data/selection preservation, all six ledger groups, paging, scrollbar behavior and asynchronous thumbnail recycling. They do not emulate Skyrim.

The accompanying menu images are static renders of the shipping source geometry and fixture data. A local headless browser could not start because its socket creation was denied by the environment. MTASC compilation, source checks, asset integrity and static layout inspection do not establish in-game execution or a Windows SKSE DLL build; those remain separate validation boundaries.
