OUROBOROS UI R82 — APPROVED FRAME AND MENU LAYOUTS

DELIVERY
This is the complete source tree based on repaired R81. Download every R82
source part and extract them into one fresh directory. No previous archive or
repair overlay is required. Compiled menu movies and artwork libraries are
included. This is not a compiled, tested Windows mod.

APPROVED FRAME AND MATERIAL
The final user-approved frame is the authority: weathered silver, blackened
recesses, the supplied interwoven pattern, and the dark ragged lower edge.
Inventory, Magic, Journal, System and General Stats use the same complete
frame. Proportional fitting preserves its geometry. Headings and controls are
moved clear of its visible metal. No separate recolouring or redesign was
applied after approval.

Exact approved generated master:
 authoring/approved-designs-r82/frame-bottom-approved.png
Supplied original pattern reference:
 authoring/approved-designs-r82/frame-pattern-authority-2k.png
Production RGBA frame, 2048 x 1152:
 authoring/original-assets-r82/menu-frame.png

2K TEXTURES
All 41 active original menu artwork exports have a 2048-pixel longest edge.
Frame and leather are 2048 x 1152; other textures keep proportional dimensions.
Production files are in authoring/original-assets-r82 and the two r82 runtime
artwork directories. Dialogue uses the identical leather export at its stable
compatibility path. All components use whole-image UVs and uniform fitting.

Some image-generation masters were below 2K, including the approved 1672 x 941
frame. They were exported proportionally using Lanczos resampling. Resampling
changes pixel dimensions; it does not add native detail. Larger masters were
reduced to the same tier. Export added no separate sharpening, recolouring or
artwork reconstruction. Raw masters are preserved in generated-assets-r82.

authoring/texture-exports-r82.json records both paths, dimensions and hashes.
Ten retained small interface glyphs and unrelated legacy/HUD assets are outside
this 41-texture artwork set. Historical R81 masters remain for provenance.

MENU CHANGES
Inventory retains its fixed 9 x 17 square-cell grid: 153 cells, 77 base usable
and 76 locked. Grid scrolling and paging stay disabled. Character, party,
equipment, identity, XP bar, six stat cards and controls fit inside the frame.
A stale CSS rule that hid equipment frames is overridden; complete equipment
and portrait frames are visible. The game still owns the live character view.
The offline fixture retains its existing 78/77 over-capacity sample state.

Journal has ten full-width illustrated family strips, one expanded family at
a time, and a faded gray Whiterun illustration. The duplicate content offset
is removed. The 13-record sample fits within its list; larger families remain
scrollable. Date, headings, vector chevrons, objectives and actions fit inside
the frame. Native quest records and callbacks are retained.

Magic has reflowed school, spell and detail columns, nine school categories and
six spell rows per page. Long descriptions use measured font advances and
existing Previous/Next actions; no words or Unicode code points are discarded.
The pager stays above the common footer. The actual spell model remains owned
by the native game provider; the offline preview identifies that limitation.

System and Stats headings, save rows, selected detail, six statistics groups,
decoration and prompts fit inside the shared frame. All six statistics groups
are visible in the selected reference state. Real native screenshot and text
owners remain above passive decorations.

BUILD AND CLEANUP
55 R82 artwork libraries and the actual menu controller were compiled using
MTASC. Stable R81-named loader interfaces and compatibility movie paths remain
where existing code requires them; they now consume current R82 artwork.
All 15 compatibility movie hashes were refreshed after the final build.

58 superseded R81 runtime PNG copies were removed. The cumulative retirement
manifest covers 491 paths. Asset gates check current hashes and reject retired
files, including renamed copies. Historical authoring masters are retained.
HUD, loading and main-menu design work remains outside this revision.

VERIFICATION
Current evidence is in docs/qa-r82. The portable native suite has 48 passing
executables. OuroborosBackdropTests requires ImGui headers unavailable here;
OuroborosJournalShaderTests requires Windows D3DCompiler headers. Those two
checks are recorded as not run. Focused checks cover Journal large-list input,
Magic pagination, System layout, scrollbars, preview routing and package gates.

Five 2048 x 1152 source renders are in docs/qa-r82-render, with source hashes,
asset references, measured text bounds and an index.html gallery. The recorder
executes shipping preview painters and fixtures, then composites their layout.
Final selected states have no missing referenced assets or measured overflow.
This is not a browser engine or Skyrim. Browser interaction, native 3D models,
live data and actual game rendering remain unverified. Browser startup was
blocked by the environment's socket restrictions; no browser capture is claimed.

Windows SKSE DLL compilation, game-font extraction, actual Scaleform execution,
controller/live-data checks and performance verification have not run.
Previously documented native gaps remain: an independently verified thumbnail
provider for each save row, extra concept-only save metadata, and the deferred
objective line in the protected native HUD. Real entry.ouroborosThumbnail URLs
are consumed when supplied; the selected screenshot remains game-owned.
Fixture data is not claimed to be a native provider. The earlier main-menu
animation failure is historical; its animation was not changed in this revision.

BUILD AND INSTALL
Use Windows with the project's Skyrim AE/SKSE, Visual Studio C++, CMake and
vcpkg requirements. RUN-ME.bat performs the full build and gives specific
missing-prerequisite errors. It creates:
 dist/Ouroboros_UI_R82_Approved_Frame_FOMOD.zip
Install that generated archive with MO2 or your mod manager. Replace the older
Ouroboros installation so retired artwork cannot survive a merged mod folder.
Do not install the source ZIPs directly as mods.

AUTHORING ORDER
Current PNGs and compiled artwork are supplied; ordinary Windows builds do
not require running image generation again. For a deliberate artwork rebuild:
 1. authoring/export_textures_r82.py
 2. authoring/publish_assets_r82.py
 3. authoring/build_assets_r82.py --mtasc PATH --std PATH
 4. authoring/sync_approved_r80.py
 5. authoring/compile_theme_r82.py --mtasc PATH --std PATH

The final theme wrapper verifies all 55 libraries before atomically installing
the controller and refreshing compatibility movie hashes. Use MTASC with its
matching standard library. Do not run historical generators to restore retired
images. Regenerate source manifests after any intentional source changes.

README.md, START-HERE.txt and this file describe the current release.
SOURCE-MANIFEST.json and SOURCE-FILES-SHA256.json describe the delivered tree.
Older release notes and QA directories are historical.
