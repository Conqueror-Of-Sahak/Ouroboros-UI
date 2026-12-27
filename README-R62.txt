OUROBOROS UI — R62 CONCEPT MATCHED — COMPLETE SOURCE

This source replaces the rejected R61 presentation with sculpted artwork sampled
from the approved eighteen concept references. Menu text, controller navigation,
item data and game rendering remain separately owned live content.

STATUS
The editable preview and portable tests can be reviewed here. No R62 Windows DLL
is included. A Windows build and actual Skyrim validation are still required.
Do not install the source folders directly as a finished mod.

COMPLETE BUILD
Extract all source parts into one fresh folder and run RUN-ME.bat.
The build requires Visual Studio2022 C++ Build Tools, Windows SDK, CMake, Git,
the pinned native dependencies, and supported Skyrim AE1.6.1170 resources.
The first native build needs internet access. Successful output:
  dist\Ouroboros_UI_R62_Concept_Matched_FOMOD.zip

No R60 source hash or Apply-Update.ps1 is required for this complete source kit.
The active builder checks the supplied current files before compiling.

OPTIONAL OVERLAY BUILD
BUILD-R62-UPDATE.bat builds the current inventory/HUD plugins and stages current
menu artwork, movies, fonts and dialogue resources over an existing complete
Ouroboros installation. It is not a standalone installation. Successful output:
  dist\Ouroboros_R62_Concept_Matched_Game_Update.zip
BUILD-R61-UPDATE.bat is a compatibility shortcut to the current overlay builder.

PREVIEW
Open PC-Preview\START.html from the intact source folder. Both finishes use the
new concept presentation. Gamepad prompts are primary; keyboard is optional.
The browser uses explicitly offline sample data and scene/actor illustrations.
Actual item NIF models require Skyrim. Tooltip model wells do not substitute
2D icons and will report the unavailable native provider in the offline preview.

DESIGN
The default is the newly authored near-black leather with the concept's original
sculpted silver ornament, shaped panel edges and connected equipment arch.
The seven existing material choices remain available. The player ouroboros stays.
Statistics use icon, label, value. Quest Items/Keys stay above the stats ledger.
Dialogue keeps the actual NPC portrait provider. Quest identity uses the original
eleven Skyrim quest-family ornaments. Player HUD source/artwork is preserved.

CAPACITY
The player has17logical columns ×15rows (255cells), starting with153unlocked.
Fourteen square rows fit in the inventory viewport; scrolling exposes the final
row. No capacity or item is discarded. Container screens show15square rows.
Follower storage keeps1105cells and scrolls without shrinking icons.

GAMEPAD
D-pad: navigate. A: equip/use. X: move. Y: favourite. View: Item Actions.
LT/RT: party member. LB/RB: menu. Right stick: rotate. R3: pose. L3: undress.
B: close the current layer. Full Details: up/down scroll, left/right compare card.
Native tooltips select the actual inventory instance and retain actual GPU model
renders for comparison; the focused card owns the game's single live scene.

BUILD/QA DETAILS
README.md and docs/R62-Implementation-and-QA.md describe implementation,
reproducible checks and remaining native validation gates. The Windows build
consumes the supplied current art. Do not run retired artwork generators.
