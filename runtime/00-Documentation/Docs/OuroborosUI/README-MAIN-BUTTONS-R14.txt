OUROBOROS — R14 MAIN-MENU RELIEF BUTTONS AND CANOPY LIGHT

Ultra Silver is the primary edition and is labelled (Recommended) in FOMOD.
Crimson and Silver remain available. All independent installer choices remain.

WHAT CHANGED
The main menu's four buttons now receive the same moving canopy and leaf
shadows as the main frame and fog, at their actual screen positions. The
12-second movement stays shared; 48 extra metal glints sit on the button rims.
Button borders reuse the exact main wallpaper bitmap: proportional carved
corners and rails, with cropped final rail tiles. No new generic frame, no
texture repaint, no font replacement and no global brightening of the image.
Off-screen leaf clips are omitted after checking the entire animation loop,
reducing the button leaf instances from 240 to 6. Original button engraving
stays readable in shade. Hover/focus retains the
existing 20 percent pop and letter glow. The embedded art uses the existing
theme's loaded-component interface so the old frames are not loaded over it.

INSTALL THE SMALL PATCH
Use Ouroboros_Main_Menu_Buttons_R14.zip with an existing complete Ouroboros UI.
Choose your existing material. Ultra Silver is first and Recommended.
Place the patch after the full mod in MO2's left pane; its startmenu.swf wins.
Use this instead of R13, or place this after R13. Restart Skyrim.
No DLL rebuild and no ESP/ESL changes are needed for this main-menu-only patch.
Disable the patch to restore the main mod's previous menu.

FULL SOURCE
Extract all four Full_Source_Part ZIPs into the same folder. Keep the resulting
Ouroboros_UI_Fix62_Full_Source tree together, then use RUN-ME.bat on Windows.
R14 is integrated in the shipped runtime and all three material choices.
Open PC-Preview/START.html to review; Ultra Silver opens the main menu first.
The separate PC Preview Update is an overlay for an existing complete preview.

VERIFICATION
- Decode all three main SWFs: four plates, eight material surfaces, 360 frames
  each; canopy matrices match the R11 loading/main light at each button position.
- Strip only R14 additions and recover the exact R13 startmenu byte structure.
- All 1,279 other native/runtime/installer-option files are byte-identical.
- Existing theme methods exercised with display-list doubles: no old artwork
  load over the embedded buttons; original callbacks, hover, focus and disabled
  handling retained for direct and nested main-list layouts.
- Production rendering shows bright/dark changes and glints on every button;
  seamless 12-second light loop; main fog retains independent 22/31-second drift.
- Preview lifecycle and all 8,640 full installer combinations checked.
These are source, decoded-movie and component-render checks. Skyrim, Windows
native execution and real browser rendering were not run in this environment.
The older broad menu-theme harness lacks its FogReveal registration; the R14
focused contract checks execute the actual relevant theme methods while
isolating the unchanged fog-transition controller.

AUTHORING
python authoring/main_buttons_r14.py
python build-tools/Build-Main-Menu-R14-Patch.py
python tests/check_main_buttons_r14.py --baseline <R13-tree> --output <qa-folder>
The backdrop authoring entry point now reapplies R14 buttons after rebuilding
main lighting. No ActionScript compiler or DLL compiler is required for R14.
