OUROBOROS UI R80 - APPROVED MENUS / DEVELOPMENT SOURCE

This is the current working source, not an installable or game-verified release.
The replacement five-part source downloads are ordinary ZIPs containing EVERY
source file directly. Extract all five into the same fresh folder; then open
PC-Preview/START.html. No duplicate restoration or Windows build is needed to
open the preview. No older source version is required.
Five parts keep every ZIP below 500 MiB without omitting duplicate file paths.

The original R80 delivery omitted 571 duplicate file paths, including 342 images,
until a restoration step ran. That made a direct HTML launch fail during image
decoding. The small Preview_Repair.zip restores the missing files in an existing
extraction without overwriting anything, so a full redownload is unnecessary.
This correction changes packaging and recovery instructions only; approved art,
menu layout, controls, and native gameplay logic are unchanged.

The separate Working_Checkpoint.zip remains an alternative for applying R80 to
a complete R79 source copy. Its helper validates replacements and retirements.

The approved Inventory remains authoritative: tall left grid, clear central
actor and pedestal, party portraits above the actor, right stats, attached
book/banners and five centered prompts. The approved Inventory defines the
torn ink bottom; the thinner Magic frame defines the metal finish.

IMPLEMENTED IN WORKING SOURCE
- Shared weathered silver/charcoal frame and torn ink bottom across menus.
- Inventory initial selection, scoped RS tooltip, X equip / A move, weapon
  LT/RT hand selection, LS pose and one ring slot. The preview's quest/key
  tray now returns Up to its heading instead of jumping to party selection.
- Magic title-case lists, small text, Nordic rules, plain right-hand facts and
  corrected school sigils. Alteration and Restoration follow the supplied
  close-ups; Illusion has three inward spirals and Conjuration its inner curl.
  Active Effects, Shouts and Powers use matching original designs.
- Journal illustrated questline accordion reads the game's real records and
  retains native objective, tracking and map callbacks.
- System sidebar delegates to real native actions. Six taller save rows use
  the existing selected-save screenshot and native metadata.
- General Stats uses six real native categories in a two-column ledger.
  Paging, mouse wheel and controller navigation retain access to long lists.
- Roomier tooltips, smaller text, base-item rarity subtitles, an upper-right
  native model aperture and clearance above the ink bottom. Rotation is
  8 degrees/second, or 13 for Exquisite items.
- Both complete browser previews contain all 14 updated modules. Their
  sample records are offline fixtures, not proof of native game behavior.
- Removed 74 dependency-audited image files (93,672,123 bytes), two newly
  redundant preview copies, and five non-image files already retired by
  previous build manifests. Six unreferenced candidates are required authoring
  inputs and remain. Active HUD/loading/main-menu dependencies remain.
- Repaired stale installer requirements, the Windows option-group index,
  R80 build/archive naming, and source test expectations for the approved UI.

VERIFIED HERE
- Updated shared AS2 adapter compiled with MTASC; original stage preserved.
- Changed JavaScript passes syntax checks and matches both complete bundles.
- The Node checks configured by Build-AIO.ps1 pass, including source behavior
  checks for grid locks, equipment ownership, navigation and tooltip identity.
- Tooltip content, 24 header/model layouts and seven inventory viewport shapes
  pass focused C++ tests. Earlier portable checks: 47/49 passed; the other two
  require the actual ImGui dependency or Windows d3dcompiler.h.
- Texture audit passed for 1,767 rasters and 281 compiled movies; none of the
  audited raster dimensions exceeds 2,560 pixels. Existing 4K-named coordinate
  records describe logical authoring space, not remaining 4K bitmaps.
- Installer source validation passes for 20,160 valid option combinations.
  Eight generated DLL/font/movie outputs remain for the Windows build.
- The exact image-loading error was reproduced with the production loader
  against an un-restored extraction. All ten startup images load after repair;
  all original source hashes match, and a simulated local edit is preserved.
- All replacement ZIP members and hashes are validated directly after ordinary
  extraction. No repair/restoration helper is run in that delivery test.

STILL REQUIRED BEFORE RELEASE
- Windows SKSE DLL compilation and Skyrim checks of live data, focus paths,
  model rotation, animations, performance and all five menu compositions.
- Actual menu screenshots: browser security blocked the local preview URL.
  No browser-rendered or Skyrim screenshot is claimed for this update.
- 2560x1440 is the render target. The shared frame bitmap is 1672x941 and the
  sigil atlas is 1774x887; a 2K limit does not turn these into native 2K detail.
  Their final rendered sharpness still needs visual verification.
- Exact per-row save thumbnails have no verified native provider. The genuine
  selected-save screenshot is retained instead of invented thumbnails.
- Windows PowerShell repair/build scripts have not been executed here. The
  missing-file repair plan was checked with an equivalent Python implementation.
  The production JavaScript loader was tested with a file-backed PNG adapter;
  that source-level check is not a rendered browser capture.

HUD, loading and main-menu redesigns remain deferred, as requested.
