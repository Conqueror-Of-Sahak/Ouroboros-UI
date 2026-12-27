OUROBOROS UI — R21 ORIGINAL ORNATE FRAMES RESTORED

Selection frames, main-menu buttons, pause/inventory tabs and smaller controls
use the original carved book-border artwork. Corners keep their proportions;
rails repeat and crop instead of stretching. Hover and focus brighten that
same border and the engraved lettering at exactly the same positions. The
plain rectangular focus outline and displaced pressed-art swap are removed.

The centred title now has a continuous metallic finish sampled from the
installed frame material. Repeating strips of ornament no longer break up
the letters. Its contours, fixed position, slow 24-second fog reveal, supplied
30-second music and persistent main-menu Skyrim dragon emblem are retained.

The R20 inner arches, scrollbar-arrow removal, stationary companion caption,
material-matched compass and all earlier native features remain included.
Ultra Silver (Recommended) is the default; Silver and Crimson are included.

COMPLETE SOURCE
Extract all FOUR Ouroboros_R21_Full_Source_Part_*_of_4.zip files into the SAME
empty parent folder. Open Ouroboros_UI_Fix62_Full_Source and run RUN-ME.bat on
Windows. No separate update is needed. After SUCCESS, install the resulting
dist/Ouroboros_UI_PC_FOMOD.zip in MO2.

UPDATE EXISTING SOURCE
Ouroboros_R21_Ornate_Frames_Source_Update.zip is cumulative against R15 and
works over R15 through R20. Merge its source folder into the same parent,
replace matching files, run APPLY-R20-CLEANUP.bat, then RUN-ME.bat.
This is source with compiled Scaleform assets; it is not an installable DLL pack.

PREVIEW
Open PC-Preview/START.html after extracting the complete source. Choose an
edition, then Play synced intro to permit browser audio. Keep PC-Preview,
runtime and installer together. The browser uses sample data and models.

EDITABLE ART
Run authoring/build_frames_r20.py first if rebuilding the large housings,
then authoring/build_ornate_controls_r21.py --mtasc <mtasc> --std <std-folder>.
The second command rebuilds the restored controls, lit main-menu buttons,
title, dragon emblem and theme controller in all three editions. Original
source PNGs remain intact. A derived border preserves their carving geometry,
matching the older dark neutral Crimson/Silver border to the installed metal
rail palette. Ultra Silver retains its existing finish. Only unused interior
pixels are omitted from the derived border texture.

VERIFICATION
See docs/qa-ornate-controls-r21/verification.json. All 191 JavaScript/AS2 and
installer checks passed. The actual C++ renderer was executed against real
ImGui draw lists: frame and text geometry stayed identical through idle,
focus, hover and held states; the source crops remained proportional.
All three browser editions passed selection, geometry, title and scrolling
checks at four main-menu resolutions. Windows DLL compilation and Skyrim
execution were not performed here; the included Windows builder is required.
