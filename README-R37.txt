OUROBOROS R37 — REFERENCE SCREENS AND WATER CAUSTICS

Merge this cumulative update into your complete R23 source, replacing matching files. R25–R36 changes are included. Run RUN-ME.bat on Windows. Only install dist/Ouroboros_UI_PC_FOMOD.zip after the build reports SUCCESS. A Windows build and in-game verification are still required; this download does not claim an in-game-tested DLL.

Open PC-Preview/START.html for the three-material browser preview. The independent Ultra Silver preview is a separate complete download. The toolbar must show R37. Screenshots and verification records are in docs/qa-r37/.

AMBIENT EFFECT — EXACT SCOPE
Slow water caustics replace ambient fog/canopy lighting on the loading screen, main menu and intro only. Crimson has crimson reflections; Silver and Ultra Silver have cool silver-blue reflections. Pause/Journal, Inventory, Magic, Dialogue, HUD and popups have no caustics. The browser reflection clock stops when those three screens are hidden. The background image exposure is not adjusted.

The caustic renderer uses one immutable transparent water-light texture, two slowly moving projections, cached material tinting and a capped update rate. It does not add blur filters or per-frame image processing. Native assets use the same texture and colours.

REFERENCE SCREENS
Journal, Dialogue, Confirmation and Loading use narrow silver borders fitted from the supplied references, readable serif text and plain action prompts. Frame corners retain their proportions; native data fields and input handlers remain live. Loading's original model pass remains intact. Its old animated mist placements are removed. The loading border uses clean reference carving regions so no baked fog or neighbouring UI is copied into its corners.

TRANSITIONS AND CONTROLS
Fog-morph transitions are separate from ambient water reflections. Existing transition timing and component ownership remain: changing content, backgrounds and frames morph together; unchanged navigation stays steady. Inventory/Magic use main-menu Load timing: 1,075 ms exit and 995.37 ms entry. Quest started/completed/failed morph behaviour is retained.

All 264 inventory slots (132 unlocked and 132 locked in the preview) remain visible with no scrolling. LB/RB flank menu tabs; LT/RT flank party tabs; other shortcuts are in the footer. R3/P cycles pose. L3/U unequips all armor, clothing, shields and jewelry while retaining weapons and inventory items. The preview mouse remains visible even with gamepad prompts selected. Keyboard prompts are monochrome; gamepad face prompts retain their colours. Manual prompt selection is retained.

INTRO
Skyrim forms first, Ouroboros forms after it, then the start prompt appears at six seconds. Connected gamepad uses Press A to start, with a manual preview override. The title fog-morph reveal remains; ambient fog has been replaced by water reflections.

VALIDATION
17 native-controller/title/audio tests passed. Browser functional checks passed for all three materials, including inventory grid, controls, modal actions, party switching, main-menu Load, journal switching and quest statuses. Dedicated caustic checks verified only the three requested screens, material tint, inactive-screen suspension and clean asset loads. Preview performance checks passed rapid-switch cleanup and visible-pointer checks. SWF structure checks verified no caustics in Journal, Dialogue or Message decorative assets. Native loading rebuilding is repeatable. Actual Skyrim rendering and Windows C++ compilation still require your Windows build and in-game check.

The browser uses sample game data, a reference character image and spell artwork. It cannot demonstrate Skyrim's actual actor/model capture. The native core inventory/model code and transition timings were not changed. The new loading backdrop joins the existing browser morph owner.
