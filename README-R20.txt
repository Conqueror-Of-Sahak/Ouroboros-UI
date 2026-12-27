OUROBOROS UI — R20 RESTORED FRAMES AND STILL SELECTION

This COMPLETE R20 kit includes every earlier update. Extract all FOUR
Ouroboros_R20_Full_Source_Part_*_of_4.zip files into the same empty parent
folder, then run RUN-ME.bat on Windows. No separate update is needed.

R20 restores the curved inner corners in pause/journal, sidebar, footer,
message and dialogue frames. Decorative scrollbar up/down artwork and its
generation paths are removed. Native scrollbar arrows are suppressed while
the wheel, thumb dragging, keyboard and controller scrolling remain available.

Buttons and tabs use a bright fixed inset edge, local shading and brighter
lettering. Hover and selection never enlarge or depress their artwork. The
main-menu companion text keeps a fixed position as its wording changes.
The compass trim follows Crimson, Silver or Ultra Silver instead of always red.

The replacement 30-second soundtrack plays once. The title stays centred at
(640,360), at a constant size, forming through the existing fog mask over 24
seconds. Its vector letter contours use the actual frame material for each
edition. The press-to-start prompt fades gently; the title does not pulse,
rise or flash. After starting, a separate Skyrim dragon emblem and wordmark
remain above the main-menu controls, including Ultra Silver.

Ultra Silver (Recommended) remains the default. Silver and Crimson are included.
See README-R20.txt. All three compiled Scaleform themes and the matching PC
preview are included. Native C++ changes require the Windows build.
Preview: PC-Preview/START.html, then Play synced intro to permit browser audio.

INSTALL THE COMPLETE KIT
Extract all four full-source parts into the same empty parent folder. Open
Ouroboros_UI_Fix62_Full_Source and run RUN-ME.bat. When the Windows builder
reports SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip as a new MO2 mod.

UPDATE AN OLDER SOURCE KIT
The optional Frames_Title_Source_Update.zip is cumulative against R15 and
works over R15-R19. Merge its source folder, replace matching files, and run
APPLY-R20-CLEANUP.bat. RUN-ME also performs this cleanup automatically.
Cleanup removes only the exact 24 retired arrow files and one obsolete preview music copy listed in
build-tools/RetiredAssets-R20.json. A fresh R20 full kit omits those files.

REBUILD EDITABLE UI ART
authoring/build_frames_r20.py --mtasc <mtasc-executable> --std <mtasc-std-folder>
rebuilds all three editions, fitted housings, selection plates, the title
controller, material-textured title and main-menu dragon/wordmark.
Editable lettering SVGs are in authoring/title-surface-r20/.
The supplied music source and timing sheet are in authoring/audio/.
Older authoring helpers and release notes remain as historical records;
build_frames_r20.py is the current complete UI rebuild entry point.

VERIFICATION
See docs/qa-still-title-r20/verification.json. Native geometry/audio logic,
AS2 controller behaviour, installer combinations, compiled SWF structure and
the extracted browser preview are checked. Windows DLL compilation and actual
Skyrim/Scaleform rendering were not executed here. This is the full source kit,
not a claim that a Linux host built or ran the Windows game.
