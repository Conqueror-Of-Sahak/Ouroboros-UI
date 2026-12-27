HISTORICAL UPDATE NOTES — already integrated in this complete R10 source kit.
Use START-HERE.txt for current extraction/build instructions.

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

