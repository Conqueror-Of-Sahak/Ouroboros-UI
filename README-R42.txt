OUROBOROS R42 — CAUSTIC-ONLY LOADING

APPLY THIS UPDATE
This is a small R41-to-R42 source overlay. Start with the complete source
folder with R41 already applied. Extract the update alongside that existing
Ouroboros_UI_Fix62_Full_Source folder and replace matching files.
Run RUN-ME.bat on Windows. After SUCCESS, install the newly built
 dist/Ouroboros_UI_PC_FOMOD.zip through your mod manager.
Do not install this source overlay directly into Skyrim.

The changed Loading and theme SWFs are compiled and included. Native C++
changes require the Windows rebuild. This update has not been run in Skyrim.

LOADING COMPOSITION
The background stays black. Leather appears only through the existing
moving caustic reflection. No full wallpaper or opaque panel fill is
revealed at the end of the animation.

Presentation order, when the game remains in Loading long enough:
  0–1075 ms: Level/XP and Location form through the existing fog morph.
  1075–2150 ms: Lore/notes form through the same fog morph.
  2150–2370 ms: Transparent information frames and outer frame appear.
The metal highlights follow their frame visibility. The loading model,
loading indicator and background reflection are independent throughout.
Actual game loading completion is never delayed to finish this sequence.
A fresh Loading visit restarts the presentation without restarting the
shared caustic clock.

RETAINED R41 WORK
The detailed backgrounds and proportional frames elsewhere, expanded
Inventory/Magic, reference stats sidebar, controls, material editions and
Player HUD retain their R41 behavior. No new art resizing or distortion is
introduced by this composition change.

PREVIEW
Open PC-Preview/START.html after merging this source update. The toolbar
must display R42. The separate R42 preview update applies over the complete
R41 Ultra Silver preview; it contains only the files needed for this fix.
Use Loading in the toolbar to revisit the presentation.

BUILD / AUTHORING
Run authoring/build_loading_r42.py with MTASC and its standard library after
any older decorative builders. Older Loading builders restore opaque
surfaces and must be followed by the R42 builder. Refresh all embedded
preview scripts with authoring/build_preview_r42.py.

Verification results and their limitations are recorded in
 docs/qa-r42/verification.json.
