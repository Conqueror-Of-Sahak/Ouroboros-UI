Ouroboros UI R56 | Carved inventory frame
Skyrim AE 1.6.1170 | 0.62.56.0 | Source update for R55

Preview
Merge the Ouroboros_UI_Fix62_Full_Source folder over your R55 source and
replace matching files. Open PC-Preview/START.html and choose your material.

Skyrim
On Windows, extract the source on a non-system drive. Run BUILD-R56-UPDATE.bat
with VS 2022 C++ Build Tools, the Windows SDK, CMake and Git installed. Install
dist/Ouroboros_R56_Game_Update.zip after R55 and choose your installed material.
This game archive also includes the R55 game changes for an install over R54.
The outer download contains source, art and the preview. The builder produces
the x64 plugin and checks its SKSE exports before creating the game ZIP.

The inventory frame
The posts beneath the regeneration rows continue past Gold and Slots to a
single bottom sill. A weathered, interlaced Norse carving fills the lower
section. The permanent item name, weight and value strip has been removed.
Normal hover/tooltips and equipment actions stay with their original controls.
The base is decorative and has no hit target or label.

The pattern is a 2171 by 724 raster texture. The frame binding uses metal
sampled directly from the approved stats sheet. The renderer fits the pattern
without changing its aspect ratio. To regenerate the binding from the sheet,
run python authoring/build_binding_r56.py. Regenerate the HTML entries with
python authoring/build_preview_r53.py.
