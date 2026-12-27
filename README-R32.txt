OUROBOROS R32 — HUD TIMING, CHANGING FRAMES AND PROMPT COLOURS

Merge this cumulative source update into the complete R23 source folder.
R25-R31 changes are included. Replace matching files and run RUN-ME.bat on
Windows. After SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip with MO2.
The browser previews are available now from PC-Preview/START.html.

CHANGES
Inventory/Magic and Pause/Journal use the HUD timing: 1,075 ms for EACH exit
and EACH entry, with the same cubic easing. An exit completes before the
new content commits, followed by its entry. Native menus read [Fog]
DurationMs from OuroborosFog.ini; the old separate Inventory/Tab duration
settings are ignored. The existing non-fog inventory speed is preserved.

Changing frames participate in the same fog phase as their content. Full
Inventory exits include all foreground frames, tabs and prompts. Inventory
page switches include the outgoing/incoming page frames; unchanged top
navigation remains live. Magic categories retain a housing only when its
geometry is unchanged. Effects changes both housing bounds and removes the
central preview, so those frames morph too. Rapid retargets capture frames
that were previously stationary instead of leaving them behind.
Journal tab changes include the changing wells and selection frame; the
unchanged outer journal shell and navigation stay steady. Full exits include
that outer shell too. Genuine wallpaper and ambient mist remain independent.

Keyboard and mouse prompts are white on dark plates. Only controller face
buttons use A green, B red, X blue and Y yellow. Dialogue E and Tab are now
white; switching from controller back to keyboard restores white immediately.
The native dialogue hint also retains its controller colour through font refresh.

PRESERVED
Exact supplied R31 Nordic inventory-frame artwork, stats readability,
main-menu/button pop and top/bottom glow, potion housing/compass material,
and main/loading ambient fog and background brightness.

VALIDATION
Three material previews checked in Chromium with normal motion, including
intermediate frame dissolves, retained navigation, selection ownership,
Magic Effects changes, button pop/glow and keyboard/gamepad/keyboard colours.
Native fog translation unit and flow harness compiled against real ImGui.
AS2 collector/action gates and 135 theme checks passed. Three theme SWFs rebuilt.
See docs/qa-repair-r32/verification.json for exact checks and limitations.

This is a source update plus rebuilt theme assets, not a new Windows DLL.
Windows compilation and in-game Skyrim/Scaleform verification are still required.
