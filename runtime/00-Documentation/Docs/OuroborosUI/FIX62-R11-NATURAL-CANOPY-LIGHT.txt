OUROBOROS UI — FIX62 R7 / NATURAL CANOPY LIGHT R11
28 October 2026

LOADING LIGHT
The scene stays in shade. Light passes through irregular openings in two
overlapping tree-canopy projections, with independent branch sway and moving
leaf shadows. Openings merge, break apart and drift; there is no straight
stripe or repeating set of straight shafts. Fine metal glints catch the same
unobstructed light. The loading cycle is 12 seconds, replacing its 40-second
R10 cycle. The main-menu appearance remains the accepted R10 version.

The light also reaches the existing bottom-right sword/hand, water, ripples,
trails and both rising mist layers. Lit mist receives an additional scattering
pass using its own painted silhouette. Its movement and fading remain intact.
The loading backdrop and indicator use one native animation clock. The native
3D loading model, its camera/size/position, loading progress, labels, controls
and menu-transition logic are retained. This does not relight the engine's
3D model or unrelated in-game atmospheric effects.

COMPLETE SOURCE
Extract all FOUR current Ouroboros_Fix62_Full_Source_Part_N_of_4.zip files into
the same empty parent folder on F: or another non-system drive. Open their
shared Ouroboros_UI_Fix62_Full_Source folder and run RUN-ME.bat on Windows.
No older source or patch downloads are required for this complete source kit.

EXISTING SOURCE
If the previous complete R7/R10 source is already extracted, apply the current
Ouroboros_Fix62_R7_Animated_Lighting_Source_Update.zip beside RUN-ME.bat and
replace matching files. This patch also includes the prior lighting/controls
update. Rebuild with RUN-ME.bat: R11 changes GridInventory's loading-light
synchronization, so copying only the new SWFs will not update the native clock.
Install dist/Ouroboros_UI_PC_FOMOD.zip after the Windows builder reports SUCCESS.

PREVIEW
The complete source includes PC-Preview/START.html. For an existing separate
R7 preview, apply the current PC_Preview_Update ZIP to the same parent folder.
The existing Water motion control still supports manual inspection. At normal
play speed, indicator motion and lighting share the preview clock.

The accompanying 36-second video renders the production backdrop and actual
indicator artwork: Ultra Silver 0–12s, Silver 12–24s, Crimson 24–36s.
It is a lighting demonstration rendered through Skia, not a Skyrim recording
or a full interactive-browser capture.

AUTHORING AND CHECKS
python authoring/loading_sunlight_r11.py
python authoring/build_loading_backdrop_r7.py
python authoring/light_loading_indicator_r11.py
python tests/check_loading_sunlight_r11.py
python tests/check_loading_backdrop_r7.py
node tests/render-sunlight-r11.cjs
node tests/check-sunlight-preview-lifecycle-r11.cjs

The render checks need @napi-rs/canvas. The shipped compiled SWFs do not require
Python/Node to build the Windows installer. The existing Windows toolchain and
game-font requirements are described in START-HERE.txt.

Current checks and limits: docs/qa-sunlight-r11/verification.json.
Older R9/R10 lighting tests describe those historical releases; the R11 movie
checks supersede their loading-light expectations. Main-menu R10 is retained.
The native clock test executes production hook code with typed engine doubles.
Rendering tests execute the production Canvas renderer and inspect actual
glistening and fog pixels. DOM/event doubles check preview lifecycle behavior.
No Windows DLL compilation, interactive-browser run or Skyrim execution was
performed here. Native in-game appearance and performance remain unverified.
The retained background textures remain 1672 x 941, not native 4K.
