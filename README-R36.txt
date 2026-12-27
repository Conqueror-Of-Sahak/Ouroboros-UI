OUROBOROS R36 — TITLE SEQUENCE AND PREVIEW RESPONSIVENESS

Merge this cumulative update into the complete R23 source, replacing matching
files. R25–R35 changes are included. Run RUN-ME.bat on Windows, then install
dist/Ouroboros_UI_PC_FOMOD.zip after SUCCESS. Open PC-Preview/START.html for the
three-material browser preview. The standalone Ultra Silver preview is complete.

TITLE
The supplied title reference is unchanged. Soft-edged texture fills remove the
hard rectangular patch visible before the title. Skyrim forms over 0–4 seconds;
OUROBOROS forms after it, from 4–5.2 seconds. The start prompt appears at 6 seconds.
The slow textured fog and audio-synchronised title timing are retained.

The browser detects a connected gamepad for PRESS A TO START, until a manual
Keyboard/Gamepad choice is made in the toolbar. That choice then takes precedence,
even with a pad connected or disconnected. Mouse movement never changes it.
The native title queries enabled, connected XInput controllers independently of
the ordinary menus' last-input-device logic. It does not change game bindings.

PREVIEW PERFORMANCE AND POINTER
The browser pointer remains visible in both prompt modes. Native gamepad focus
navigation still has no cursor and left-stick movement does not move a cursor.
Static metal frames are rendered once per size at 2–3x resolution. Inventory fog
uses the native scalar field with rounded contours, real control clipping, and
a lightweight rising-vapor canvas. Only the changing parts, including their
frames and backgrounds, participate; fixed navigation stays in place.

The Load-matched 1,075 ms exit and 995.37 ms entry remain unchanged. Main-menu and
loading-screen ambient fog and exposure were not changed. All 264 inventory slots,
including locked slots, remain visible without scrolling. L3/U unequips armor;
R3/P changes pose. All prior inventory data and action handlers remain in place.

VALIDATION
See docs/qa-r36/ for screenshots, three-material browser checks, actual AS2 title
logic tests, timing, pointer, controller-override and performance records.
This is a source update, not newly compiled native Windows DLLs. The title SWFs
were rebuilt for all three materials. Windows native compilation, physical-pad
behavior and the actual Skyrim character/form rendering need in-game verification.
