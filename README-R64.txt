OUROBOROS UI — R64 UNIFIED INVENTORY HEADER

This is the complete editable source tree. It includes the R63 implementation,
the common Inventory-derived tab/header correction, and the smaller inventory
stats contents. No earlier source archive or source-hash bypass is required.

CURRENT CHANGES
- Flat dark-grey preview background for inspecting menu edges; the preview
  toolbar can restore the world view. Native Skyrim world rendering remains
  controlled by its existing game owner.
- One original Inventory dragon/tab/pendant assembly for the tabbed menus.
- The matching raised Inventory top rim replaces competing menu-specific rims.
- Each menu retains its real title, navigation callbacks, and input bindings.
- Smaller original stats icons and captions, and smaller live values, within
  the existing stats frame. Cards retain icon above label above value.
- The five R63 rarity tooltip plates and native selected-item model path remain
  part of the complete source.

PREVIEW AND NATIVE STATUS
The PC-Preview screenshots are captures of executable browser UI code. Their
offline game records, actor imagery, and scene fixtures are not an in-game test.
Native Windows DLL compilation and final verification in Skyrim remain required.
No compiled Windows DLL is supplied or represented as tested.

BUILD
Extract every source archive part into one fresh parent folder, then run
RUN-ME.bat or BUILD-AIO.bat on Windows. The complete build target is:
Ouroboros_UI_R64_Unified_Inventory_Header_FOMOD.zip

BUILD-R64-UPDATE.bat is the optional compiled game-update route for an existing
complete installation. It is separate from the complete-source handoff above.
The older BUILD-R63-UPDATE.bat entry point forwards to the current R64 builder.

REVIEW
See docs/R64-Header-and-Stats-QA.md for the measured changes, executed checks,
actual preview images, and remaining native integration limits.
Historical R63 QA documents retain their original revision and are not new
evidence for R64. Current R64 reports use qa-r64 paths.

The retained native gaps include independent authoritative thumbnails and extra
metadata for every save row, and the additional quest-notification objective
line in the protected native player HUD. Existing source and original art are
preserved; this update does not claim those missing native providers are built.
