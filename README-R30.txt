OUROBOROS UI — R30 CONTROL AND FOG REPAIR

CHANGES
- Selection frames, labels and control fills dissolve together. Permanent
  housing frames remain sharp; changing rows no longer leave a frame behind.
- Inventory and Magic use the actual fog morph again: 150 ms exit and 200 ms
  entry. Changed content is grouped, keeping unchanged navigation and housing
  outside local transitions. Whole-menu transitions include their controls.
- Journal navigation keeps its existing buttons during content swaps. The
  requested selection responds immediately, including rapid tab changes.
- Removed inherited CSS button borders and duplicate preview overlays.
- Main-menu button art pops out 20%; tab icons 12%; other control art 8%.
  Input regions remain fixed. Focus light sits above and below the plates,
  with no side glow. R29 inventory/Magic tint and intensity are retained.
- Inventory/Magic control rails have 40% more visible metal thickness and
  proportional source sampling. Permanent inventory housing size is retained.
- Main-menu/loading outer borders are about 2.2x thicker, using the existing
  approved hooked carving. Background leather pixels and exposure are retained.
- The HUD compass now uses rails, endcaps and a finial sampled from the
  approved potion housing. Native heading/marker ownership remains unchanged.
  The potion housing file is unchanged in Crimson, Silver and Ultra Silver.

RETAINED
- Quest emblem side frames for every notification status; borderless HUD
  quest titles; original materials, fills and foreground canopy lighting.
- Main fog periods (22/31 seconds), loading mist timing and 12-second canopy
  cycle; logo at 4 seconds and Press Start at 6 seconds.
- Loading handoff follows the game. No artificial two-second wait is added.

INSTALL SOURCE UPDATE
1. Merge this ZIP into the parent of the complete R23 source folder,
   replacing matching files. Later R25-R29 updates are included cumulatively.
2. Run RUN-ME.bat on Windows to rebuild the native plugins and installer.
3. After SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip through MO2.

This is a SOURCE update. Changed SWFs are rebuilt. No newly compiled Windows
DLL is included. A full Windows build and Skyrim/Scaleform check are required.

PREVIEW
Open PC-Preview/START.html after merging for all three materials. The toolbar
must display R30. Keep runtime, installer and PC-Preview together.
The separate Ouroboros_R30_Ultra_Silver_Preview.zip is complete: extract it
into a fresh folder and open START.html. All scenes and audio are included.
Screenshots show the real HTML preview with sample data, not Skyrim footage.

AUTHORING AND VALIDATION
  authoring/build_repair_r30.py --mtasc PATH --std PATH
  authoring/build_preview_r30.py
See docs/qa-repair-r30/verification.json for checks and their limits.
