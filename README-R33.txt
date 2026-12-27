OUROBOROS R33 — COMPLETE PANEL FOG AND LOAD-MATCHED INVENTORY

Merge this cumulative source update into the complete R23 source folder.
R25-R32 changes are included. Replace matching files and run RUN-ME.bat on
Windows. After SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip with MO2.
Open PC-Preview/START.html for all three material previews. The separate
Ultra Silver preview download is complete and needs no earlier source.
The toolbar must display R33.

CHANGES
Quest Started, Completed, Failed, Updated and Ended notices now apply one
fog mask to the complete popup: leather backing, side frames, emblem and
text. The backing no longer remains as an opaque rectangle while the text
and ornament disappear. Entry and exit both include the complete panel.
The native notification queue, status/category routing and sounds are kept;
its own exit visibility drives the complete-panel exit mask.

Inventory/Magic fog transitions match the main-menu Load panel: 1,075 ms
exit and 995.37 ms entry, with the same quintic easing. This applies to menu
opening/closing, page and category transitions, and preview popup gates.
Native Inventory reads [Fog] DurationMs from OuroborosFog.ini; entry divides
that duration by 1.08. R33 supersedes R32's HUD-matched INVENTORY timing.
Pause/Journal and HUD keep their R32 timing. Non-fog hover/movement timing,
main-menu and loading-screen ambient fog, and background exposure are kept.

The native Inventory background prepass now morphs changing UI paper with
the same presented phase as the foreground frames and contents. It stays
before the native character/model render and never captures the world or
model. Unchanged Magic category housing stays steady; Effects changes its
geometry and therefore includes it in the morph. No additional fog shader
passes are run while the Inventory is settled.

The same background exclusion was removed from main-menu Load/confirmation
panels, changing Journal/dialogue/message panels and loading information
cards. Actual scene wallpaper and ambient fog remain independent. Complete
controls still own their selection frames and labels. Escape closing the
Forgotten Spells preview now follows the same complete-popup exit as Close.
A local quest animation cannot overwrite the preview's full HUD exit mask.

PRESERVED
The supplied R31 Nordic Inventory/Magic frame artwork and improved stats,
main-menu/button pop and top/bottom glow, approved potion housing/compass,
white keyboard/mouse prompts and coloured gamepad face buttons.

VALIDATION
See docs/qa-repair-r33/verification.json and its linked evidence.
The browser preview uses offline sample data. The native fog translation
unit is checked with real ImGui and typed platform declarations; the flow
harness checks render order and phase synchronization. These checks do not
execute the real D3D shader or Skyrim. Theme AS2 is checked and the three
theme SWFs are rebuilt.

This package contains source changes and rebuilt theme assets. A Windows
native build and in-game Skyrim/Scaleform verification remain required.
