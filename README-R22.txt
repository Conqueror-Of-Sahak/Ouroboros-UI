OUROBOROS UI — R22 JOINED ARCHES AND CONTROL CARVING

The arches beneath the inventory tabs and in the message/pause frames now
continue the original carved metal. Independent grey curve overlays are
removed. This includes the magic panels, square live-preview frame and web
dialogue frame. The original pillars, layout and party control positions stay.

Small controls use fresh carved endcaps and vine rails authored for their own
shape. The source book frame is not shrunk into a strip. Each carving scales
uniformly; long runs repeat and crop. Controls own one frame, with brightness
changing for focus. Frames and lettering keep the same positions in every
state, and the blanket colour boost is removed from control textures.

Ultra Silver (Recommended) remains the default. Silver and Crimson are included.
The R21 stationary metallic title, slow fog reveal, supplied music, Skyrim logo,
canopy lighting, perk-tree implementation and earlier native work are retained.

COMPLETE SOURCE
Extract all FOUR Ouroboros_R22_Full_Source_Part_*_of_4.zip files into the SAME
empty parent folder. Open Ouroboros_UI_Fix62_Full_Source and run RUN-ME.bat on
Windows. No separate update is needed. After SUCCESS, install the resulting
dist/Ouroboros_UI_PC_FOMOD.zip in MO2.

UPDATE EXISTING SOURCE
Ouroboros_R22_Joined_Frames_Source_Update.zip is cumulative against R15 and
works over R15 through R21. Merge its source folder into the same parent,
replace matching files, run APPLY-R20-CLEANUP.bat, then RUN-ME.bat.
This is source with compiled Scaleform assets; it is not an installable DLL pack.
The cleanup removes retired arrow assets and the superseded R21 control atlas.

PREVIEW
Open PC-Preview/START.html after extracting all four parts. Choose an edition,
then Play synced intro to permit browser audio. Keep PC-Preview, runtime and
installer together. The browser uses sample data and models.

EDITABLE ART
Run authoring/build_controls_r22.py --mtasc <mtasc> --std <std-folder>.
This rebuilds the new control atlas, joined housing corners, compiled menu
components, lit main-menu buttons and preview frame assets for all editions.
Original large-frame PNGs remain intact. Production control masters and the
built-in imagegen prompt provenance are in authoring/control-art-r22.
Joined corners are baked from the original housing rail and cap pixels.
The title assets are retained unchanged from R21.

VERIFICATION
See docs/qa-controls-r22/verification.json. Checks exercise the real C++ renderer
with ImGui draw lists, the native builder test targets, AS2/menu behaviour and
the browser scenes in all three editions. Selection geometry and proportional
source sampling are checked separately from visual review of the arches.
Windows DLL compilation and Skyrim execution were not performed here; the
included Windows builder is required to produce the complete installable mod.
