OUROBOROS R41 — BACKGROUND CLARITY AND REFERENCE STATS

INSTALL THE SOURCE UPDATE
This cumulative source update contains the changes from R25 through R41.
Extract it beside the complete Ouroboros_UI_Fix62_Full_Source folder from R23
and merge, replacing matching files. It also applies to an existing R40 tree.
Run RUN-ME.bat on Windows. After SUCCESS, install
dist/Ouroboros_UI_PC_FOMOD.zip through your mod manager.

The changed decorative SWFs are compiled and included. The changed native
C++ requires a Windows DLL rebuild. This delivery was not run inside Skyrim.
It is not an already-built, game-tested FOMOD installer.

PREVIEW
After merging, open PC-Preview/START.html for all three material editions.
The separate Ouroboros_R41_Ultra_Silver_Preview.zip is independent: extract it
into a fresh folder and open START.html. The toolbar must display R41.
The browser uses sample inventory, portraits and spell artwork.

BACKGROUND AND FRAME CLARITY
New detailed leather replaces small full-screen material crops. Main and
Intro now use 3840 x 2160 compositions made from native-density material
tiles and new frame pieces. These are assembled compositions, not claims
that a small image acquired extra detail by resizing it.

New ornate frame masters provide substantially more detail for Journal,
Loading, message and dialogue panels. Corners use one uniform scale. Long
rails repeat at their original proportions and crop the final segment.
The native fitting callback compensates for variable panel widths/heights.
Preview canvases allocate pixels for their actual displayed dimensions.

INVENTORY AND MAGIC
Both layouts use nearly the full screen. All 264 inventory cells remain
visible without scrolling: 132 base and 132 unlockable. The sidebar follows
the supplied reference composition: five party portraits; character, level
and cyan XP; six joined stat arches; paired resistance capsules; colored
regeneration; accessories and gold. Values remain live. Magic and Disease
resistance remain available in the resistance tooltip.

The sidebar uses dedicated Balthazar typography with its OFL license. New
stat icons include the green poison skull. Artwork, native portraits and
live spell previews preserve their source proportions. The plate recreates
the supplied design; its new painted detail is not a pixel-for-pixel copy
of the small reference screenshot.

RETAINED BEHAVIOR
R40's 96-frame, 20-second reflected-water sequence remains limited to Intro,
Main and Loading. Crimson reflections remain crimson; Silver and Ultra
Silver remain silver. The new artwork has matching light-receiver masks.
Existing title sequencing, fog transitions, navigation, input mappings,
equipment actions and the approved Player HUD design are retained.

VERIFICATION
See docs/qa-r41/verification.json for the final checks and their limits.
The engine-free native rules/layout checks and real browser previews were
tested. Windows plugin compilation and in-game Skyrim rendering remain
required. The preview cannot validate engine-only behavior.

AUTHORING
The new generated source art and precompiled decorative assets are included.
Run build_clarity_r41.py before build_backgrounds_r41.py so the shared
diffuse movie receives Loading's current material mask. Run build_title_clarity_r41.py after backgrounds, then
build_preview_r41.py. The old R40 attach
pass restores earlier decorative clips; if it is rerun, rerun all R41
builders afterward. Runtime filenames retaining earlier revision numbers
are compatibility names, not the delivered package revision.
