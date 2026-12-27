> Latest lighting: **Dynamic Sunlight R10**. Read `README-DYNAMIC-SUNLIGHT.txt` for the current effect, installation and validation limits. Older R9 lighting descriptions below are historical.

FIX62 R7 ANIMATED LIGHTING + CONTROLS AND BACKGROUND UPDATE — 28 October 2026

Silver/Crimson loading wallpapers now match their dark main-menu setting.
Ultra Silver main/loading share a new naturally dark, dappled-sunlight image
with no further brightness adjustment.
All three editions add slow moving dappled light and metallic frame glints.
Rebuild on Windows to enable the animated loading wallpaper.
See README-BACKGROUND-BRIGHTNESS-HOTFIX.txt for the patch and cumulative updates.
The prior single-device controls correction below is included.

FIX62 R7 CONTROLS HOTFIX — 28 October 2026

Inventory prompts now show one input family at a time. In Skyrim, real
controller or keyboard/mouse input selects the family. In the HTML preview,
the existing manual selector controls it. See README-CONTROLS-HOTFIX.txt
for the two small update ZIPs and Windows rebuild instructions.

HISTORICAL R7 RELEASE NOTES FOLLOW
The controls hotfix supersedes the dual-device footer described below.

OUROBOROS UI — FIX62 R7
Loading background, white fog, inventory controls and frame corrections
28 October 2026

WHAT TO OPEN

For a visual review, extract BOTH
Ouroboros_Fix62_R7_Complete_PC_Preview_Part_N_of_2.zip files into the SAME
empty folder. Open Ouroboros_Fix62_R7_PC_Preview/START.html and choose
Silver, Crimson or Ultra Silver. It starts on Loading so the main fix is
immediately visible. The preview uses sample data and a sample model.

For the game source, close the builder and extract BOTH
Ouroboros_Fix62_R7_Cumulative_Source_Update_Part_N_of_2.zip files directly
into your existing COMPLETE Fix62 source folder, beside RUN-ME.bat.
Replace matching files. Previous R3–R6 cumulative updates are included.
Run RUN-ME.bat on Windows, then install the newly built
dist/Ouroboros_UI_PC_FOMOD.zip.

These are ordinary complementary ZIP files, not .001 split archives.
The source-update ZIPs are not installable in MO2. The native loading
background pass and inventory fixes require the rebuilt GridInventory DLL.
Installing only the loading foreground SWF will not activate that pass.

LOADING FIX

The loading background is a faithful logo-removal edit of the actual
main-menu artwork. It is now displayed as ONE COMPLETE IMAGE, with its
original thin perimeter, faded border writing and stepped corner motifs.
The old full-screen reconstruction from rectangular book-cover slices
has been removed. All five smaller loading frames remain.

The background has no added brightness transform, sharpening, blur,
colour filter, texture tiling or post-generation image resize. A uniform
contain fit preserves its proportions without cropping or stretching.
Standard Silver and Crimson main-menu movies remain byte-identical to R6.

The native code draws the background immediately before the existing
MistMenu model pass. The engine's model render runs once, with its existing
position, scale, camera and animation. The loading labels keep their
normal foreground order. Browser layering is verified separately and is
not presented as proof of the native engine result.

The tip panel, including its text and button prompts, moves 28 logical
pixels left. The sword animation moves 36 pixels inward from both the
right and bottom edges. Neither object is resized; the central loading
model is neither moved nor resized.

WHITE FOG AND TIMING

White fog previously used different plume opacity and a reversed dark
edge treatment. White now changes only the vapor's colour. Black and
white share the same mask, geometry, opacity, rise and silver edge.
The working black effect retains its previous values. Transition masks
are cleared at rest; artwork is not left blurred after the transition.

Outgoing fog remains 1075 ms. Incoming appearance runs at 1.08 times
the previous speed: 1075 / 1.08 = 995.37037 ms. It starts after the
outgoing sequence and existing action gate finish. One-shot dispatch,
delayed native callbacks and the established component scopes remain.

INVENTORY CONTROLS

A complete footer shows the controller prompt and its keyboard/mouse
equivalent together. Default mappings are:

  X — Equip / unequip — blue #56A4F4 — right mouse button
  Y — Drop — yellow #F2CA4A — R
  View / Back — Favourite — neutral — F
  A — Pick up / place — green #64D666 — left mouse button
  Left stick — Move cursor — neutral — mouse / cursor
  B — Exit — red #EE5056 — Tab

Native labels follow the resolved controls and context. Holding an item
shows the appropriate place/rotate context. Follower inventory remains
read-only where that is the current game implementation: unavailable
mutating actions are visibly disabled rather than falsely advertised
as working. The player footer is complete.

TABS AND FRAME CORNERS

Unselected top inventory tabs are 10% larger: 172 x 122 becomes
189.2 x 134.2 in design coordinates. Magic category tabs are also 10%
larger: 160 x 104 becomes 176 x 114.4.

The previous 1.20 selected/hover icon scale is multiplied by 1.10,
giving 1.32 relative to the new idle size. Magic rows and panels are
reflowed so the stronger icon pop clears the main tab labels.

The cut-looking inner upper frame junctions now have curved returns.
These sit behind the original ornate caps. All eight original Crimson/
Silver top-cap, bottom-cap, side and rail image files are unchanged.
The book frame's stepped Greek-key corners are retained as stepped
patterns. No new inscriptions are added elsewhere.

MATERIAL EDITIONS

Silver: the complete logo-free main-menu artwork for loading.
Crimson: a dark weathered crimson-metal variation of that same thin
book perimeter, with the same empty dark leather centre.
Ultra Silver: a shiny weathered silver-plate version of the book
perimeter, with worn high spots, fine material wear and dark recesses.
Ultra uses this background in main and loading. Its other ornate
frames and HUD remain the existing Silver artwork.

Ultra is a separate third installer material option. All nine choice
groups remain independent. Health, Magicka, Stamina and XP colours and
the established HUD layouts are preserved. No global brightening or
hue filter is used to fabricate the material editions.

IMAGE RESOLUTION — ACTUAL, NOT UPSCALED

The image editor returned 1672 x 941 pixels for each background.
These are the exact unchanged generated pixels embedded in the SWFs
and supplied to the preview. They were not upscaled and labelled 4K.
The preview was checked at a 3840 x 2160 display size, which does not
make the source images native 4K.

The earlier request for several genuinely native 4K image sizes is
therefore not fulfilled by these outputs. The installed main background
itself originated at the same approximate resolution before its older
3840 x 2160 export. This release fixes the loading composition and
render path; it does not claim new native 4K detail.

Image editing used the built-in image-generation tool. The exact
prompts, dimensions and provenance are included under
authoring/approved-art-source/r7-background-prompts.json and the
three loading-main-*-r7-provenance.json files.

VERIFICATION AND LIMITS

Verified locally:
- Exact source image pixels embedded in all three loading SWFs.
- One uniform image transform, no post-colour/filter transform.
- Five small loading frames, native actions and progress timelines kept.
- Tip/text move together; indicator scale unchanged.
- Production native-hook forwarding/order/fallback harness.
- Production AS2 action gates and 24 black/white command-parity cases.
- Native footer renderer at three widths, both input modes and contexts.
- Original housing artwork and locked HUD image hashes retained.
- Browser controls, geometry, selected magic-icon clearance and settled
  filter cleanup; all three background editions.
- 24 Python installer tests, 24 Node installer tests and an actual
  source preflight across 8640 combinations.
- The previous R6 source remains unchanged.

Windows DLL compilation, Skyrim execution, actual GPU output, gamepad
behaviour in Skyrim and in-game FPS were not tested here. RUN-ME.bat
performs the required Windows build. The final in-game render check
must use that rebuilt DLL together with the supplied SWFs.

Reports:
  docs/qa-fix62-r7/validation-summary.json
  docs/qa-fix62-r7/inventory-native.json
  docs/qa-fix62-r7/package-validation.json
  docs/qa-fix62-r7/installer-validation-summary.json
  docs/qa-r7-loading/validation-summary.json
  docs/qa-r7-loading/byte-validation.json
  docs/qa-r7-loading/NATIVE-RENDER-NOTES.txt



HISTORICAL RELEASE NOTES — CURRENT INSTRUCTIONS ARE ABOVE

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

FIX 60 PREVIOUS CHANGES
- Compact left-hand main-menu column, with the dragon emblem above it.
- One focus-driven poetic line beside the selected button; exact requested defaults.
- Six independent FOMOD text choices: Journey, Long Road, Veil, Embers, Poe, Off.
- Up/down main-menu navigation; native save and confirmation routing retained.
- Both material previews include a Menu text selector to audition the choices.
See FIX60-VERTICAL-MAIN-MENU.txt and docs/qa-fix60/validation-summary.json.
No new native C++ edits. Run RUN-ME.bat to produce the complete FOMOD.

FIX 59 PREVIOUS CHANGES
- The outlined Journal quest list is 25% wider; quest-name text is 15% smaller.
  Rows, scrollbar controls and frame pieces keep their proportions.
- Three additional painted ripple trails emerge from the loading water, travel
  downward and fade into black; the hand/sword remain still and mist stays visible.
- Message-box decoration is outside native measured containers. Real Yes/No
  controls are clamped below the message inside the safe viewport after reflow.
- Loading tips reserve a separate inner footer for the original input glyphs.
  Main-menu save controls and Journal footers also clear their frames.
- Main-menu buttons and native hit regions are 65% of their previous dimensions.
- The save screenshot has only a perimeter; its translucent image fill is removed.
- Pause book material uses proportional border pieces and dense original centre
  texture instead of zooming/cropping the entire portrait cover into a wide panel.
- Tab arrows are suppressed after the replacement loads. Objective-header rails
  use the supplied ornament; Stats uses a stable native category viewport.
- Discovery is spread across at most 12 clips per frame; fallback field/art checks
  are bounded, and row selection no longer requests an entire menu rescan.
- The passive Ouroboros level-up overlay no longer hides the gameplay HUD.
- Loading model scale and its authored translation are reduced together.
See FIX59-LIVE-MENUS-AND-WATER.txt and docs/qa-fix59/validation-summary.json.
Rebuild with RUN-ME.bat: both native C++ corrections require new DLLs.
Windows native compilation, live model placement and Skyrim FPS remain unverified.

FIX 58 PREVIOUS CHANGES
- The original painted mist plumes drift with brighter, more visible highlights.
- The painted ripple textures move within the lower pool, with feathered edges.
- The half-size indicator, stationary sword and corner placement remain.
- Journal quest tracking markers sit on the right, clear of text and scrollbars.
- Compiled loading movies, menu themes and both complete previews are updated.
See FIX58-LOADING-WATER-VISIBILITY.txt and docs/qa-fix58/validation-summary.json.

FIX 57 PREVIOUS CHANGES
- Loading hand and sword stay raised and still; mist drifts sideways over the water.
- Two faint ripples expand and fade. Indicator is 50% smaller in the bottom-right corner.
- Quest notices show a centered status heading above the quest name, without a colon.
- Both game loading movies, compiled themes and full previews are updated.
See FIX57-LOADING-MIST-AND-QUEST-NOTICES.txt and docs/qa-fix57/validation-summary.json.

FIX 56 PREVIOUS CHANGES
- One responsive XP bar in the previews; its frame cannot inherit red fill styling.
- Native loading retains one game-driven masked fill and the original timeline.
- Loading location labels are vertically centered with the enlarged custom font.
- Both complete previews and the compiled game themes are updated.
See FIX56-SINGLE-XP-BAR.txt and docs/qa-fix56/validation-summary.json.

FIX 55 PREVIOUS CHANGES
- Selection outlines fit inside carved button frames; prompts clear their frames.
- Compact quest announcements clear both HUD layouts.
- Transparency offers only 10, 15, 20, 25 or 30 percent (default 10).
- New Skyrim wallpaper replaces the frieze/title; emblem sits above saves.
- System has no right-hand box; Journal/Stats scrollbars have a clear gutter.
- Loading backgrounds fill their frames. Both complete previews are updated.
- Background output is 1672 x 941; the requested true resolution increase remains unresolved.
See FIX55-MENU-CLEARANCE-AND-BACKGROUND.txt and docs/qa-fix55/validation-summary.json.

FIX 54 PREVIOUS CHANGES
- Orb raises the stock quest list into the space below the resource housing.
  Crystal Bars and explicitly customized CNO positions keep their placement.
- Magicka and Stamina glow is 50% lower in both layouts; Health is unchanged.
- Both ends of both Orb arcs use the original carved metal at uniform scale.
- Both material previews and the installer choices are updated.
See FIX54-ORB-QUESTS-AND-RESOURCE-FINISH.txt and docs/qa-fix54/validation-summary.json.

FIX 53 PREVIOUS CHANGES
- Removed the separate right-hand General Stats frame. Only the category list
  on the left has its own box; the statistics and row separators remain.
- Journal quest-title book containers fit the ornaments and title with modest
  padding. Ornament size, font size, centering and +40% border brightness remain.
- Both actual menu SWFs and complete Silver/Crimson previews are updated.
- Run RUN-ME.bat to package the corrected menus. No new native C++ changes.
See FIX53-JOURNAL-AND-STATS.txt and docs/qa-fix53/validation-summary.json.

FIX 52 PREVIOUS CHANGES
- Quest book borders are 40% brighter in the HUD and journal.
- The large Journal quest-details box is removed; General Stats has one left category box.
- Flexible frames, prompt plaques, arches, rails and XP artwork keep their proportions.
- Both complete Silver and Crimson previews are updated. Source PNGs, Ironbound
  typography, 40% larger titles/buttons/tabs, centered quest titles and mist remain.
- Run RUN-ME.bat again to build the updated native inventory renderer.
See FIX52-FITTED-FRAMES.txt and docs/qa-fix52/validation-summary.json.

FIX 51 PREVIOUS CHANGES
- HUD quest titles are centered within their existing book frames.
- Journal emblems retain all eleven original questline designs, with subdued
  carved-metal highlights and the same book-border style as the HUD plaques.
- Selection borders are four times brighter in RGB, with original alpha and
  proportional corners. Backgrounds and passive quest plaques stay unchanged.
- Both full previews are updated. The custom Ironbound font, 40% larger titles,
  buttons and tabs, darker frieze and moving mist from Fix50 are retained.
- Run RUN-ME.bat again: native inventory selection contrast needs a rebuilt DLL.
See FIX51-QUESTS-AND-SELECTION.txt and docs/qa-fix51/validation-summary.json.

FIX 50 TYPOGRAPHY AND MIST
- Custom Ouroboros Ironbound font across ordinary UI text, books and MCM.
- Titles, buttons and tabs are 40% larger; engraved labels are rebuilt.
- HUD quest headings use the supplied book-cover borders and clear objectives.
- Darker frieze; two clearly moving mist layers on 22/31-second timelines.
- The marked broad loading strip is removed; the small lake indicator stays.
- Rebuild with RUN-ME.bat: this revision includes native C++ typography changes.
See FIX50-IRONBOUND-AND-MIST.txt and docs/qa-fix50/validation-summary.json.
The sections below describe earlier revisions where not superseded above.

FIX 49 MAIN MENU
- Replaces the old curling frieze below SKYRIM with a generated band inspired
  by the bottom pattern of your agreed book cover. The final material matches
  the existing UI side frames: Silver by default; Crimson matches Crimson.
- The full inscription uses original Dragon_script SHAPE records, including
  combined AH and II glyphs. No AI-generated lettering or substitute font.
- Frieze tiles are sampled uniformly at half-size and mirrored at a shared
  edge; they fill the menu width without horizontal stretching. The inscription
  remains left-to-right, uniformly scaled, and inside a 60px safe inset.
- A subtle painted mist layer drifts behind the main menu on a seamless
  24-second timeline. One texture, no new DLL, no per-frame script callback.
- Both complete HTML previews include the exact compiled inscription geometry
  and the same mist trajectory. Preview motion pauses outside the Main scene.
- All Fix48 loading, selection, inventory, controls and prior build repairs remain.

See FIX49-MAIN-MENU.txt for translation notes and current verification limits.

FIX 48 CHANGES
- Loading panels use the agreed book-cover background, cropped proportionally.
- Loading-screen models use 50% of their loaded record scale. Inventory/world
  model sizes, translations and camera paths are unchanged.
- The spinner is replaced by a painted female hand and Runed Iron Sword rising
  from a lake and lowering again in a continuous 10-second loop. There is no
  rotation. The sword painting references your Iron Swords Of Skyrim archive.
  It is a painted adaptation, not a live NIF render. That sword mod is not a
  runtime dependency. Subtle painted morning mist is included.
- The brighter edited book border is used for selection highlights, including
  Magic rows, dialogue choices, journal lists, tabs and inventory selections.
  Corners keep their shape; rails repeat/crop without stretching the texture.
- Loading text uses your Ouroboros font at its authored size.
- Both preview materials include animation controls: Play, Submerged, Rising,
  Raised and Lowering. Open Loading to use these controls.
- Native loading actions and text-fader ownership are retained. The animation
  uses two fixed images and transform keyframes, without real-time fluid code.

RETAINED FROM FIX 47
- Uses your latest edited black-green book-cover PNG, unchanged in colour,
  throughout the shared menu surfaces in both material variants.
- Backgrounds crop proportionally inside the frames. Compiled menu surfaces
  compensate for unequal parent scaling; native panels use centred crop UVs.
- Metal button caps and centre details retain their proportions. Plain rail
  segments repeat instead of stretching. Metal and lettering are separate
  from the surface, preserving their opacity.
- Background transparency: Original, 50%, 60%, 70%, or 80%. At 80% transparency
  the background is 20% opaque. Frames, text, icons and fluids remain opaque.
- Dialogue choices now show A · Select and B · Exit, with keyboard prompts
  when appropriate. Original dialogue selection and exit handlers remain.
- Magic: LT / RMB equips left; RT / LMB equips right. E also equips right.
  Powers and shouts use the voice slot. Two-handed spells retain their record's
  equip slot. Separate hand-equip buttons have been removed.
- D-pad left/right switches Spells, Powers, Shouts and Effects. LB/RB retains
  the outer tabs. Mouse tabs remain clickable. Subtabs remain 15% smaller.
- Journal emblems retain all eleven original category outlines and now carry
  their metal frame and shared background. Their native ornament depth is
  replaced after loading; category changes refresh during quest highlighting.
- Known native decorative selection art is hidden while its replacement loads,
  and restored if a skin fails to load. Native input/data and symbol fonts stay.
- Square equipment positions, visible grids, locked X cells, carry-slot bonuses,
  follower selection, character rotation, portraits, HUD and audio are retained.

PREVIEW
Open PC-Preview\START.html and choose Silver (default) or Crimson.
Use the Background transparency selector on any scene. Dialogue has the Select
and Exit prompts. Magic supports mouse hands and a standard gamepad. Select Xbox
prompts manually before testing triggers/D-pad. The preview never automatically
changes prompt mode in response to mouse or controller activity.
Inventory remains a fixed grid. The right stick rotates/tilts the character;
Pose is above its indicator. The mannequin, quests and stats are browser fixtures.
Live spell models, actual equipped characters and original Dragon_script render
in Skyrim; the browser cannot run those game renderers.

VALIDATION AND LIMITS
See docs/qa-fix48/validation-summary.json for the exact checks and limits.
Portable native checks, AS2 controller tests, compiled loading timeline and
mask checks, both-material browser checks, exact-background checks and the
480 installer combinations are validated before packaging. The browser grid
checks verify painted locked cells/items as well as the layout.

The full Windows native build and Skyrim were NOT run here. These source
archives contain no compiled SKSE DLLs; RUN-ME.bat builds them on your PC.
In-game appearance, live captures, compatibility and FPS still need testing.

3D LOADING ANTI-ALIASING IS STILL UNRESOLVED. The art retains smooth bitmap
sampling and no added sharpening/blur. Changing SWF or browser artwork cannot
prove or repair Skyrim's separate loading-model rendering path. No speculative
TAA hook or global graphics-setting change is included. Test the actual model
in Skyrim; do not treat the HTML preview as an anti-aliasing verification.

CREDITS
Existing licences and attribution are retained. Inventory Reforged is not a
runtime requirement. The existing third-party compatibility patches and game
requirements are unchanged; this update adds no new third-party menu patch.
