OUROBOROS UI — R26 FILL AND FOG REPAIR

Background fills now use the thin frame's inner bounds. Magic panel frames
retain the proper class and refit after resizing/category changes. The central
spell preview and compact native controls use the same frame geometry.

Frames and leather backings are excluded from fog transitions in the native
renderer, Scaleform menus and all three browser previews. Native full-menu
closes retain sharp frame artwork until the menu action commits. Leather stays
behind the native character model. Text in mixed Scaleform panels uses a
temporary passive paint layer; the original controls/callbacks remain in place.
The approved R25 frame pattern, textures and material colours are preserved.

INSTALL
1. Merge this ZIP into the parent of your complete R23 (or R23 + R25)
   Ouroboros_UI_Fix62_Full_Source folder, replacing matching files.
   This single cumulative source update includes the R25 changes.
2. Run RUN-ME.bat on Windows to rebuild the native plugins and package.
3. After SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip through MO2.

This is a source update, not a ready-to-install mod ZIP. No new Windows DLL is
included. Windows compilation and in-game testing were not performed here.

PREVIEW
Open PC-Preview/START.html after merging. Keep runtime, installer and PC-Preview
together. Normal-motion fog was checked in Crimson, Silver and Ultra Silver,
at mid-exit and mid-entry, including full scenes, category changes and resize.
The browser uses sample data and cannot certify Skyrim runtime behaviour.

AUTHORING
Run authoring/build_fill_fog_r26.py after any older artwork pass. MTASC and its
std/std8 directories are required. The rebuilt SWFs are already included;
Windows users only need RUN-ME.bat for the native build and final installer.

VERIFICATION
See docs/qa-fill-fog-r26/verification.json. Native render-state tests and actual
ImGui raster checks passed. The shipped AS2 collector and action gates passed.
All three previews passed normal/reduced-motion and once-only action checks.
Compiled artwork and original menu scripts/lighting passed regression checks.
All 8,640 installer combinations passed.
