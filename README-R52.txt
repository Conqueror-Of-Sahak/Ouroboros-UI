Ouroboros UI R52 | Reference statistics and menu navigation
Skyrim SE/AE PC 1.6.1170 | Package 0.62.52.0

This is a source and desktop-preview update for the R51 project.
Merge the Ouroboros_UI_Fix62_Full_Source folder in this ZIP into the
existing R51 source folder. Replace matching files.

Desktop
Open PC-Preview/START.html, then Inventory. The approved silver panel uses
a single uniform scale. The actual portrait, actor name, numbers, bar fills
and resistance symbols are separate layers. The desktop starts with the
sample in the reference. Select a companion to see different data.
The party selector and gold/slot counter sit outside the reference sheet.
The fourth violet medallion is Poison. Hover any resistance for Magic and
Disease. Activate Carry Weight to open the existing equipment/loadout menu.

Open PC-Preview/INVENTORY-ART.html to try changes or export a game INI.
Reference is the default for all 32 pieces in the stat sheet. Choose
Reference stats only to restore those defaults without changing the grid,
character surround or equipment slots. Soft contact shadows are the default.
Off uses the unshaded artwork and Deep strengthens contact. The full-width
selection frame previously attached to System / Num 5 and Magic / Num 8
is replaced by a narrow silver underline, with the same click targets.

Game
On Windows, run BUILD-R52-UPDATE.bat in the extracted project folder. The
update includes all source for this target. After SUCCESS, install
dist/Ouroboros_R52_Game_Update.zip after R51 in your mod manager. The batch
uses the same VS 2022 C++ Build Tools, Git, CMake and non-system drive setup
as the full builder. RUN-ME.bat in the merged full project also builds the
complete FOMOD if you want it. The new in-game
layout is implemented in GridInventory.dll, which the Windows build compiles.
This source update contains no prebuilt Windows DLL. The HTML preview works
as soon as the files are merged. The existing player font remains in all
other menus; the Reference sheet uses its reference-style labels and serif
values. Choosing Original for its outer frame selects Ironbound live text.

The in-game numbers come from the selected player or follower: current
Health, Magicka and Stamina and their fractions; actor level; player XP;
armor, damage, actual inventory weight and carrying capacity; four
resistances; three regeneration rates; gold; and the old slot count.
Followers do not inherit the player's XP. The game still owns portrait captures.

Inventory and Magic now dissolve in place with the original fog contour,
a soft detached vapor layer and a shared animation window. Repeated tab
visits reuse the live inventory and spell panel where possible. See
docs/design-r52/VERIFICATION.md for the checks and build scope.
