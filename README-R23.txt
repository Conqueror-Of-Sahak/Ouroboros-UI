OUROBOROS UI — R23 FILLED CORNER ADD-ON

The marked inside corner is now filled with matching carved metal. The piece
joins the original pillar and horizontal rail underneath their existing trim.
It scales uniformly and mirrors at matching housing corners. It is not a
replacement frame design. Original pillar, side, rail, background, controls,
quest emblem artwork, lighting, music and layout assets remain unchanged.
Ultra Silver (Recommended), Silver and Crimson are included.

COMPLETE SOURCE
Extract all FOUR Ouroboros_R23_Full_Source_Part_*_of_4.zip files into the SAME
empty parent folder. Open Ouroboros_UI_Fix62_Full_Source and run RUN-ME.bat on
Windows. No separate update is needed. After SUCCESS, install the resulting
dist/Ouroboros_UI_PC_FOMOD.zip in MO2.

UPDATE EXISTING SOURCE
Ouroboros_R23_Filled_Corners_Source_Update.zip is cumulative against R15 and
works over R15 through R22. Merge its source folder into the same parent,
replace matching files, run APPLY-R20-CLEANUP.bat, then RUN-ME.bat.
This is source with compiled Scaleform assets; it is not an installable DLL pack.
Cleanup also removes obsolete generated preview caches, whose replacements
are included, plus reproducible R22 corner-construction SVG intermediates.
Their generator and all original frame textures remain included.

PREVIEW
Open PC-Preview/START.html after extracting all four parts. Choose an edition,
then Play synced intro to permit browser audio. Keep PC-Preview, runtime and
installer together. The browser uses sample data and models.

EDITABLE ART
The built-in imagegen masters and exact prompts are in
  authoring/corner-infill-r23/
Rebuild only the corner extension and its consumers with
  python authoring/build_corner_infill_r23.py --mtasc <mtasc> --std <std-folder>
The compiler crops and downsamples uniformly; it does not recolour, distort,
or overwrite the original frame artwork. Keep this pass last after running
older whole-UI authoring scripts. Original R22 control source is retained.

VERIFICATION
See docs/qa-corner-infill-r23/verification.json and design-preservation.json.
Checks cover compiled bitmap identity, filled alpha, unchanged original assets,
real C++/ImGui housing output, AS2 scaling, and browser menu behaviour.
Windows DLL compilation and Skyrim execution were not performed here; run the
included Windows builder to produce the complete installable mod.
