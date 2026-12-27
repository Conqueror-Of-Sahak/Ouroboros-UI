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


OUROBOROS UI — FIX62 R3 / FOG & CRYSTAL

If you already have the complete Fix62 source:
1. Close the running builder.
2. Extract Ouroboros_Fix62_R3_Fog_Crystal_Update.zip directly INTO your existing
   source folder (the folder that contains RUN-ME.bat). Overwrite its files.
3. Run RUN-ME.bat. Existing .build dependency and compiler caches can stay.
4. After SUCCESS, install the newly built dist\Ouroboros_UI_PC_FOMOD.zip in MO2.
   Choose Black fog (recommended) or White fog on the new installer page.

For a fresh full-source installation:
Extract all FOUR full-source ZIP parts into the same empty parent folder on F:.
Open their shared Ouroboros_UI_Fix62_Full_Source folder and run RUN-ME.bat.
The four full-source parts already include this R3 update. Do not add the old
Fix62/R2 patch on top of them. No previous source is required.

Preview without building: open PC-Preview\START.html.
The preview uses sample data; it is not a Skyrim recording.

CHANGES
- One-second menu transitions, reduced from two seconds. Surviving artwork
  stays sharp and stationary; holes spread like burning paper. Burn edges
  release rising black fog, with white fog as an independent FOMOD choice.
- Lower Magic school tabs participate in entry and outgoing captures. They
  dissolve with the old page when switching to Inventory, Skills or Map.
  The top destination tabs and pointer remain sharp and usable.
- Native Scaleform menu artwork reveals through a bounded vector burn mask
  on opening and page changes: main/load, pause/journal/general stats/save,
  and loading. No duplicated interactive controls or screenshot API dependency.
- Selected/hovered tab icons and main-menu buttons grow by 20% over 220 ms.
  Hit boxes stay fixed. Main-menu hit positions no longer follow changing
  artwork bounds. Preview controls have independent rendering layers.
- Three stronger expanding ripple layers per selected tab; mist still rises
  from the painted pool. Water can cross plate edges, but not label areas.
- Loading progress is a separate dark ruby/crystal bar, with almost-black red
  empty space and no surrounding frame. Its native progress timeline remains.
- Loading container frames use proportional pieces of the supplied book cover,
  retaining inner background fill. Borders are repeated/cropped, not stretched.
- Inventory Health, Magicka, Stamina and XP use fixed crystal facets. Health
  stays red, Magicka blue, Stamina green; filling changes the crop, not the art.
- Dialogue portrait arch shifts slightly left, clear of the speech frame.
- Main background uses black book leather and embossed screen-edge borders,
  retaining the Skyrim emblem. The exported texture is 3840x2160. The image
  generator returned 1672x941; the 4K file is an aspect-preserving upscale,
  not newly generated native-4K detail. Source and provenance are included.
- Both material-specific fog previews and all poetry previews are refreshed.
  Existing material-first installer behavior, HUD choices and UI art remain.

CHECKS / LIMITS
Both Scaleform themes and both start/loading movies compiled. Original loading
progress frames, masks and native AVM1 actions were verified unchanged.
Native fog/raster translation units passed C++ syntax checks against real ImGui
headers with platform declarations. Shader entry points compiled with DXC as
Shader Model 6 syntax checks; Windows builds still use D3DCompile/Shader Model 5.
Fog capture/retarget/cleanup tests passed; there are no idle capture passes.
All 5,760 installer combinations and current startup/legacy repair checks pass.
Browser checks cover both materials, four display sizes, lower-tab capture,
black/white fog, fixed crystal geometry and unchanged neighboring hover pixels.
Windows DLL compilation, Skyrim rendering/input and in-game FPS were NOT run
here. Rebuild on your Windows PC; this archive is source, not an installed mod.

HISTORICAL CHANGES (R3 above takes precedence)

See docs/previous-packaging for earlier build notes.
