OUROBOROS R35 — FULL INVENTORY BOARD, CONTROL REPAIRS AND REFERENCE TITLE

Merge this cumulative update into the complete R23 source folder (or an R25–R34
updated copy), replacing matching files. Run RUN-ME.bat on Windows. Install the
new dist/Ouroboros_UI_PC_FOMOD.zip only after the build reports SUCCESS.
The included standalone Ultra Silver preview needs no older preview folder.

INVENTORY
All 264 slots are visible together, including the 132 initially locked slots.
The board is arranged in 15 columns and 18 rows; the final six rectangular
positions are a capacity label, not additional slots. Capacity stays 132 base
slots plus up to 132 unlocked slots. Item footprints and progression are kept.
Existing placements are validated/repacked by the existing placement logic.
Scripted overflow and follower inventory fit within the panel rather than
scrolling or hiding items. Very large overflow inventories necessarily use
smaller cells; the item tooltip and selected-item summary remain available.
Wheel, focus navigation and held-item movement never scroll this board.

PRESENTATION AND CONTROLS
Inventory and Magic use readable serif text, one joined bottom control rail,
clear mouse/key/controller symbols, and larger accessory slots. Hidden-startup
frame replacement no longer inserts null labels in the accessory row. Main tabs stay
inside the top rail on all four pages. Perk Tree/Map handoff text fits its panel.
LB/RB remain beside the main tabs and LT/RT beside the Inventory party tabs.
Other prompts stay along the bottom. Keyboard/mouse prompts are monochrome;
gamepad face controls retain their colours. R3 cycles poses. L3 unequips armor,
clothing, shields and jewelry from the selected actor; weapons/ammunition stay
equipped and items stay in that actor's inventory. No gamepad cursor.
Existing action menus, equipment/loadouts, inspect, split, drop, recharge,
sorting, trash, Quest/Keys grids, favorites and spell archive paths remain.

CHARACTER AND SPELL RENDERING
The native character path still clones the selected actor's actual 3D model,
refreshes equipment and supports rotation/poses. Holding an item or opening
ordinary action popups no longer resets or hides that model. Item Inspect still
owns its separate preview scene while open. The model is centred in its panel.
Native Magic still uses the selected game form's capture/render path. Its wide
reference frame has an open aperture instead of covering the live capture.
The browser changes its animated spell illustration with selection; it no longer
reuses Oakflesh for every Alteration spell. Wheel browses the spell list.

PRESS START
Uses the newly supplied border, Skyrim emblem/title and Ouroboros divider.
The original reference PNG is unchanged. Separate display objects preserve the
existing four-second fog reveal and six-second start prompt, skip/hold logic,
audio clock and transition into the functional main menu. Three independently
drifting textured fog layers sit across the lower screen. Their clock is separate
from logo seeking/transition speed. The main menu and loading ambient animations,
background exposure and potion housing are otherwise unchanged.

VALIDATION / LIMITS
Portable native logic tests, real-ImGui raster compilation, the production fog
state-flow harness, actual AS2 title-controller tests, installer tests and browser
checks are recorded under docs/qa-r35. All three browser materials are checked.
The HTML uses sample data and an illustrated character: it cannot execute Skyrim
or prove the native character/pose/spell render in game. Native engine-only
actions in the HTML remain demonstrations. A Windows DLL rebuild and in-game
verification are still required; this update does not claim every mod function
has been tested in Skyrim.
