OUROBOROS R34 — REFERENCE INVENTORY / MAGIC AND CONTROLLER FOCUS

Merge this cumulative source update into the complete R23 source folder.
R25–R33 changes are included. Replace matching files and run RUN-ME.bat
on Windows. After SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip with MO2.
Open PC-Preview/START.html for Silver, Ultra Silver and Crimson previews.
The separate Ultra Silver preview is complete and needs no earlier source.
The preview toolbar must display R34.

LAYOUT
Inventory follows the supplied three-column composition: a scrollable item
grid and item summary on the left, character in the middle, and party tabs,
portrait/level/XP, six readable stat arches, four resistance rows, regeneration,
accessories and gold on the right. The approved Nordic frame asset and existing
material variants are reused. The grid shows 14 rows while preserving all
264 cells, locked-cell progression, saved placements and overflow access.

Magic uses a vertical school list, six spell rows, a large preview and three
School / Rank / Cost plaques. Effects, shouts, powers, favourites, forgetting,
spell restoration and the perk tree remain available. Native game data and
models remain authoritative. The HTML preview uses sample data and cropped
illustrations from the supplied references, not a replacement for game models.

CONTROLS
Inventory gamepad:
  LB / RB      Previous / next main tab (beside the top tabs)
  LT / RT      Previous / next party member (beside the party tabs)
  D-pad        Move selection by grid cell; scroll at the viewport edge
  A            Equip / unequip selected item; cancel held placement
  X            Pick up / place item
  Y            Favourite
  View / Back  Item actions, equipment/loadouts and secondary actions
  Right stick  Rotate character
  R3 click     Cycle player pose
  L3 click     Undress: UNEQUIP ALL ARMOR from the selected actor
  B            Close top dialog / exit

Undress removes worn armor, clothing, shields and jewelry. Items stay in the
selected actor's inventory; weapons and ammunition stay equipped. The player
costume overlay and second ring are also cleared. Requests run through the game
update path, not the render pass. A held stick click fires only once per press.
Follower armor is handled through the selected actor's inventory. The existing
follower inspection remains read-only for item movement/equipping; those player
actions and player-only pose are disabled while viewing a follower.

Magic gamepad:
  LB / RB      Main tabs (beside the top tabs)
  D-pad        School
  Left stick   Spell selection, with discrete repeat and a dead zone
  LT / RT      Equip left / right hand
  Y            Favourite
  View / Back  Magic actions, filter, forget and Forgotten Spells
  B            Close top dialog / exit

Keyboard / mouse:
  Click tabs; mouse navigates items; LMB move, RMB equip, F favourite,
  V item actions, P player pose, U unequip all armor, Tab exit.
  Drag the character to rotate. Magic uses wheel selection and RMB / E
  for left / right hand. Existing item shortcuts remain available.
  Inspect uses drag / wheel / R; gamepad uses left stick orbit, right stick
  zoom, Y reset and B close. No gamepad cursor or left-stick mouse movement.

All standing shortcuts are below the panels. Only the main-tab shoulders
and Inventory party triggers sit beside their respective tabs. Keyboard and
mouse prompts are monochrome; gamepad face buttons retain their colours.
Equipment/loadouts, inspect, drop, split, recharge, rotation, sorting, trash,
Quest/Keys views, level-up, definition editing and settings remain accessible
through Item actions. Some engine-only actions are demonstrations in HTML.

ANIMATION AND MATERIALS
Inventory / Magic retain main-menu Load timing: 1,075 ms exit and 995.37 ms
entry, using the existing quintic fog effect. Changing page owners include
backgrounds, frames, labels and controls. The outer shell stays across local
page swaps; unchanged school navigation and panel geometry stay during school
changes. Whole-menu opening/closing includes the shell. Repeated navigation
uses the existing action gate. Buttons retain pop and top/bottom glow.

R33 complete quest-notice background morphs, monochrome keyboard prompts,
main/loading frames, potion housing and compass repairs remain included.
Main/loading ambient fog, scene exposure and the background artwork retain
their existing settings.

VALIDATION AND LIMITS
See docs/qa-reference-r34/verification.json and the included screenshots.
Native engine-free checks test focus, capacity, input repeat, geometry,
existing inventory rules and transitions. Raster and fog translation units
are syntax checked against real ImGui with platform declarations; a fake-D3D
flow harness checks render ordering and retention. Browser tests exercise all
three materials with simulated gamepad snapshots and real DOM interactions.
These checks do not compile the complete Windows plugin, execute the D3D
shader, use physical controller hardware or load Skyrim. A native Windows
rebuild and in-game Skyrim / Scaleform verification are required.
