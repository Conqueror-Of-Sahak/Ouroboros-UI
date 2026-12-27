OUROBOROS R43 — APPROVED NORDIC–GOTHIC MENUS

WHAT THIS UPDATE CONTAINS
The approved thin Nordic–Gothic Inventory/Magic concept is now implemented
as working menu source and a browser preview. Text remains live and uses a
matched hierarchy for tabs, headings, labels, numbers, and descriptions.

New transparent PNG masters supply thin weathered silver frames, shallow
controls, and pointed Gothic stat arches. Corners retain one uniform scale.
Straight rails and posts repeat and crop to fill a panel. Curves, portraits,
models, and spell art are never stretched independently in X and Y.

INVENTORY
All 264 slots remain visible without scrolling, including locked capacity.
The character occupies the open center column with the existing nine live
equipment controls arranged around it. The right sidebar contains five
party portraits, character name/level/XP, six Gothic arches, paired
resistances, colored regeneration, accessory controls and gold.
Values and interactions remain connected to existing menu state.

MAGIC
Compact school and spell lists leave more room for the live preview.
All and the school filters are available; Shouts, Powers and Effects
remain accessible. The selected spell has a broad preview, centered title,
a low School / Rank / Magicka Cost row, and readable description space.
The browser Oakflesh sample has been generated anew at 1748 x 900 pixels;
native spell previews continue to use the game-owned renderer.

TEXT SIZES
The 1536 x 864 authoring stage uses the Reference Serif font family:
tabs 18 px; player name 24; stat labels 12; stat values 23; resistance
values 18; regeneration labels 17 and values 18; footer hints 16.
Magic school labels 19; spell names 21; title 31; fact labels 13 and
values 23; prose 22. The complete layout/type specification is in
authoring/generated/r43/preview-layout-spec-r43.json.
At different screen sizes the stage scales uniformly, preserving hierarchy.

LOADING
The backdrop stays black. Only the moving caustic reflection reveals its
material. Level/location fog in first (0–1075 ms), lore/notes second
(1075–2150 ms), then the outer and notes/header frames visibly fog-morph
(2150–3225 ms). Completed frames stay visible independently of the light.
The real model, loading indicator and game handoff remain independent.
The established 96-frame / 20-second caustic clock and material colors
are retained.

OTHER MENUS
The same thinner artwork family is used for menu panels, buttons, selection
frames, Main/Intro, Journal, Messages and Dialogue. Player HUD art and its
layout remain unchanged.

APPLY THE SOURCE UPDATE
This ZIP is cumulative from the complete R41 source tree. It includes the
R42 Loading changes, so it can be applied over either R41 or R42.
Extract it beside the existing Ouroboros_UI_Fix62_Full_Source folder,
allow matching files to be replaced, and keep the complete source together.
Run RUN-ME.bat on the Windows build PC. Its version line must say R43.
The build automatically moves eight obsolete shared material-overlay files
into build-tools/R43-retired-overlays as a backup before staging. The current
material choices then inherit the shared Dialogue code and font correctly.
Install the FOMOD produced by that build using the established process.

The separate R43 Ultra Silver preview is complete and needs no earlier
preview folders. Extract the entire ZIP and open START.html. The toolbar
must show R43. Inventory opens first; use the tabs and scene selector to
review Magic, Loading and the other menus. Source contains all three materials.

VALIDATION AND LIMITS
The release includes compiled decorative SWFs, native source, focused
engine-free test results, and browser verification records in docs/qa-r43.
The browser uses sample inventory/party data and reference character art.
It does not run Skyrim. This environment cannot build the Windows DLLs
or run Skyrim, so a Windows rebuild and in-game check remain required.

AUTHORING
Use authoring/build_menu_frames_r43.py for this revision's menu artwork
and authoring/build_preview_r43.py to refresh the current previews.
Older global art-attachment builders can restore superseded art; do not
run them as a final pass. The R43 builder replaces only the intended
passive artwork and preserves the native action/timeline definitions.
Generated masters, measured source regions and the approved design
reference are included. See docs/design-r43/asset-provenance.json.
