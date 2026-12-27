OUROBOROS UI — FIX62 R6 / SCOPED MIST + BLUE-SILVER XP

INSTALL THE SOURCE UPDATE
1. Close the builder.
2. Extract Ouroboros_Fix62_R6_Scoped_Mist_Update.zip directly into your existing
   complete Fix62 source folder, beside RUN-ME.bat. Replace matching files.
3. Run RUN-ME.bat and install the newly built dist/Ouroboros_UI_PC_FOMOD.zip.

The update includes R3, R4 and R5. Keep your existing source, dependencies and
build cache. This ZIP is a source update, not an archive to install in MO2.
It contains compiled menu SWFs, but the native inventory changes require the
Windows builder to produce GridInventory.dll. No Windows DLL build or Skyrim
execution was performed in this environment.

PREVIEW
Open PC-Preview/START.html after applying the source update. Both Crimson and
Silver are included. The separate complete preview comes as two ordinary ZIPs;
extract BOTH into the SAME empty folder, then open its START.html. A Windows
build is not needed for the browser preview. It uses sample data; native
Skyrim models, input dispatch and game performance are not reproduced.

MIST BEHAVIOUR
- Opening Load forms the save panel while the main buttons stay visible.
  Back dissolves that panel and restores the native menu focus.
- New Game keeps the surrounding menu during confirmation/settings. The full
  exit runs when the native game-start command is actually committed.
- Inventory/Magic switches retain shared top tabs, their water and rising mist,
  and the backdrop. Changing magic categories also retains category tabs and
  panel artwork; only changed content dissolves and reforms.
- Journal page changes affect their content. Full screen exits retain the
  existing sequential dissolve and reveal; the 1075 ms timing is preserved.
- Repeated input cannot duplicate the queued native action. Delayed save/load
  callbacks, native validation, Back press/release pairs and controller
  confirmation routes are retained. A resize clears masks without losing the
  queued action. Reduced-motion preview activation also works.

FRAMES AND BARS
- Loading uses full book-cover corners around the screen and separate source
  crops for small panels. Long rails keep their proportions and crop the last
  section. The full screen's 100-pixel source corner occupies 100 pixels at
  3840 x 2160; it is no longer shrunk to a tiny bright border.
- Border gain is 1.65 instead of 2.8. The loading level frame has sufficient
  room for its existing text. The approved artwork is used directly.
- Stats resources use the actual HUD health/magicka/stamina textures and
  continuous glass shading. XP uses the HUD's original neutral energy art
  with a blue-silver tint and a stronger glass reflection.
- The material spans the full cavity. Changing a value moves its clipping
  boundary; it never scales or repeats the texture according to the value.
- Stats, loading and fitted menu XP meters share this treatment. The original
  native XP owner, progress timeline and loading actions remain intact.
- Both material options are packaged. The existing HUD artwork is byte-for-
  byte unchanged. Main wallpaper source resolution is unchanged; this update
  does not claim newly generated native-4K wallpaper detail.

VALIDATION
See docs/qa-fix62-r6/validation-summary.json for the final checks and limits.
Checks cover real AS2 handler bodies, compiled menu SWFs, real-ImGui draw calls,
scoped native render flow, artwork hashes, matching native/preview frame
geometry, both browser themes, and the installer/source preflight.

IN-GAME CHECK STILL NEEDED
After rebuilding: open Load and Back; cancel New Game; switch Inventory/Magic
and several magic schools; then load a save and inspect the loading XP/frame.
Confirm mouse, keyboard and your gamepad. Browser/engine-free tests do not
establish Skyrim input compatibility, GPU output or FPS.


OUROBOROS UI — FIX62 R5 / SEQUENTIAL MORPH + SHARED HUD REVEAL

EXISTING FULL FIX62 SOURCE
1. Close the builder.
2. Extract Ouroboros_Fix62_R5_Sequential_Morph_Update.zip directly INTO your
   existing full source folder, beside RUN-ME.bat. Replace the matching files.
3. Run RUN-ME.bat, then install the newly built Ouroboros_UI_PC_FOMOD.zip.
This is a cumulative source update from the original complete Fix62 package.
It includes the previous R3 and R4 fixes. Do not install this source ZIP in MO2.

FRESH FULL SOURCE
Download all FOUR Ouroboros_Fix62_Full_Source_Part_N_of_4.zip files from this
revision. Extract all four into the SAME empty parent folder, then run
Ouroboros_UI_Fix62_Full_Source/RUN-ME.bat. These are ordinary ZIP archives with
complementary contents, not a numbered .001 archive. All four are required.

CHANGES IN R5
- Navigation dispatch waits for a completely dissolved source frame. The old
  page/category stays active until that frame has been drawn. The actual action
  runs once, then the destination UI forms in. There is no concurrent page
  crossfade. Each exit and entry uses the existing 1075 ms duration.
- Apply this ordering to owned top tabs, magic categories, native menu routing,
  main/save/load actions, journal/system pages, confirmation and Back handlers.
  Retain delayed native validation/save callbacks; consume repeat activation.
- Initial loading/HUD/journal/confirmation paint waits for component masks.
  Loading begins after the source action's exit; its UI then forms in.
- After the game is ready, the resource HUD, native compass and quest UI share
  one post-load reveal deadline. Prepare the browser artwork before starting
  that clock. Native and browser components use the same duration and easing.
- Replace the repeated flat bar polygons in loading and inventory stats with
  the ACTUAL HUD blood/energy material images and continuous glass-depth shade.
  Crop to preserve proportions, keep the material fixed as the fill changes,
  and retain an almost-black unfilled ruby channel in the loading screen.
- Refresh both material branches of the installer previews. Keep Perk Tree,
  existing art/layout, ring shapes, fixed neighbours, crystal resource colours,
  component-only masks, framed fills and the previous cumulative fixes.

CHECKED
Both material themes and main/loading assets compiled with MTASC. Loading
progress timelines, masks and native AVM1 actions remain unchanged by the bar
art replacement. The 29 engine-free native tests passed. Tests execute the
actual AS2 handler bodies for exit-first dispatch, one-shot load/save/quit,
Back, journal changes, delayed callbacks and the first-paint wait. Native fog
render flow and actual bar draw calls passed against real ImGui declarations.
Both material previews pass action-order checks and component-only visual
checks; wallpaper pixels remain identical during the morph. The production
HUD test uses live heartbeat updates and verifies one readiness deadline.
All 24 Python and 18 Node installer checks passed. PowerShell validates 210
supplied runtime inputs, dependency manifests, launcher and script syntax.

LIMITS
Windows DLL compilation, Skyrim execution and in-game FPS were not run here.
Rebuild on Windows. Engine-driven teardown, gamepad input, Infinity UI/CNO and
third-party menu callbacks still need verification in the installed game.
The existing main texture remains 3840x2160, upscaled from its original
1672x941 image-generation source; no new native-4K detail is claimed.

HISTORICAL CHANGES (R5 above takes precedence)

OUROBOROS UI — FIX62 R4 / COMPONENT MORPH

If you already have the complete Fix62 source:
1. Close the builder.
2. Extract Ouroboros_Fix62_R4_Component_Morph_Update.zip directly INTO the
   existing source folder that contains RUN-ME.bat. Replace matching files.
3. Run RUN-ME.bat. Keep the existing .build dependency/compiler caches.
4. After SUCCESS, install the newly built dist\Ouroboros_UI_PC_FOMOD.zip in MO2.

For a fresh full-source installation:
Extract all FOUR current full-source ZIPs into the same empty parent folder.
Open Ouroboros_UI_Fix62_Full_Source and run RUN-ME.bat. These four parts already
include R4 and the prior Fix62 changes; no older patch/source is required.

Preview: PC-Preview\START.html. Sample UI states, not a Skyrim recording.

R4 CHANGES
- Rename the visible Skill Tree destination to PERK TREE. Both material sets
  include newly engraved labels, current previews and compiled button assets.
  Internal skill_tree asset names and the native Skills destination stay compatible.
- Morph only authored UI: frames, ornaments, text, bars, panel fills and their
  book borders. Never capture or mask the game scene or main-menu wallpaper.
- Inventory panel backgrounds share the foreground transition clock and shader
  while remaining behind the native character. The model/scene is not captured.
- Opening and exit transitions last 1.075 seconds (about 7% slower than R3).
  Backing out retains outgoing UI until the transition completes. Native journal
  page switches use half the interval to leave and half to enter.
- Keep the water ring shapes. Position them slightly higher in the painted pool,
  ease them in, and animate the existing painted water. Icon, pool, rings and
  rising mist belong to the same morph component and disappear together.
- Correct panel interior coverage. Fit book corners and repeated rails inside
  the decorative frame; crop central leather proportionally without stretching.
- Remove the duplicate book selection rectangle that covered dialogue choices
  and button frames. Plain selected rows receive a restrained wash; framed
  controls highlight their existing art. No fourfold selection brightness.
- Main wallpaper uses a quieter display brightness, without extra sharpening.
- Refresh both material branches of the installer previews from the current UI.
- Keep the prior crystal resource bars, frameless ruby loading progress, vertical
  main-menu/load layout, 20% icon/button pop, fixed neighbouring controls, black
  and white fog options, and the earlier compatibility/source-build repairs.

CHECKS AND LIMITS
Both material themes, main/loading SWFs, fitted panels, selectors and Perk Tree
assets compiled. Loading progress frames, masks and original AVM1 actions remain
unchanged. Native render code passed compile checks with real ImGui headers;
render-flow checks include closing, reopening, UI backdrop timing and no idle
GPU capture passes. The 28 engine-free native tests passed, plus fitted-interior
geometry and emitted surface-bytecode checks. Browser checks cover both themes,
four viewport sizes, unchanged neighbouring hover pixels, identical wallpaper
pixels during morph, lower-tab exit capture and removal of duplicate borders.
All 24 Python and 18 Node installer tests passed. PowerShell source preflight
validated 204 supplied runtime inputs, dependency manifests, launcher and syntax.

Windows DLL compilation, Skyrim rendering/input and in-game FPS were not run in
this environment. Rebuild this source on Windows before installing the mod.
The existing main texture is 3840x2160, upscaled from the image generator's
1672x941 source; R4 does not claim newly generated native-4K detail.

HISTORICAL CHANGES (R4 above takes precedence)

See docs/previous-packaging for earlier build notes.
