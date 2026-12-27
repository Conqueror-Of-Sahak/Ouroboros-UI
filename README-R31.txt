OUROBOROS UI — R31 NORDIC INVENTORY REPAIR

WHAT CHANGED
- Your exact supplied Nordic relief replaces the rectangular Inventory and
  Magic panel, tab, selection and equipment frames. Corners retain their
  proportions; rails tile with narrow blended joins. The source PNG is
  unchanged. All three editions use this supplied silver metal.
- Stats labels now use 20–24 px and key values 28 px at the 1865 px design
  width. Your original font, resource colors and arched stat housings remain.
  The experience bar has its own row, and Gold sits beside Level.
- Equipment sections have more usable space. Empty symbols use 82% opacity
  and fit their visible artwork, removing wasted transparent padding without
  editing the original images. Small jewellery slots retain their hierarchy.
- Player/follower stats use stable field identifiers. Follower names, gold,
  negative resistances and equipment continue updating after the layout move.
- Removed duplicate equipment selection frames and inherited Magic-button
  background frames. Focus pop and top/bottom glow remain active.
- Changing Magic category keeps the existing outer frame elements; labels,
  rows and their selection frames continue through the R30 fog transition.

RETAINED FROM R30
Whole-control fog, 150 ms exit/200 ms entry, persistent navigation, button pop
and top/bottom glow, R29 blue tint/intensity, thicker main/loading perimeters,
and the compass derived from your approved potion housing. Main/loading
background art, exposure, fog clocks and potion housing bytes are unchanged.
See README-R30.txt for the earlier repair details.

SOURCE INSTALLATION
1. Merge this cumulative update into your complete R23 source folder,
   replacing matching files. R25–R30 updates are included.
2. Run RUN-ME.bat on Windows.
3. After SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip through MO2.

This is source plus runtime artwork, not a newly compiled Windows mod.
The native DLL still needs the Windows build and a check inside Skyrim.
No claim of in-game testing is made.

PREVIEW
Open PC-Preview/START.html after merging for all three editions.
Or extract Ouroboros_R31_Ultra_Silver_Preview.zip into a fresh folder and
open START.html. It is a complete independent preview. The toolbar says R31.
Screenshots are from the actual HTML preview with sample data; the browser
mannequin is not the in-game character renderer.

AUTHORING / CHECKS
- authoring/inventory-frame-r31.json records the exact supplied artwork.
- authoring/equipment_art_r31.py measures transparent margins only.
- authoring/build_preview_r31.py embeds current scripts and packages previews.
- docs/qa-repair-r31/verification.json records completed checks and limits.
