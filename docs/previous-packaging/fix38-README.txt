OUROBOROS CRIMSON / OUROBOROS SILVER — FIX38 COMPLETE SOURCE KIT
Revision: vanilla-skills-map-stars-1

WHAT CHANGED
The inventory has exactly five tabs:
  BACKPACK | SPELLS | SKILLS | EFFECTS | MAP

SKILLS opens Skyrim's actual vanilla Skills/constellation menu (StatsMenu).
MAP opens Skyrim's actual vanilla map (MapMenu).
The custom skills page and its renderer are removed. There is no separate
SKILL TREE tab. Completing an attribute reward requests vanilla Skills too.
The inventory closes before a native menu opens. The tab row then moves to
the screen's top edge. LB/RB and mouse selection use these same destinations.

POSE is now a small star: crimson for Ouroboros Crimson, silver for Ouroboros Silver.
The star still requests a random eligible character idle. It does not change
the character model. The old male/female warrior pose icons are removed from
the installed assets, interactive preview and current installer previews.
No large hero illustration appears in the center of the preview. The center
remains reserved for the actual in-game player and full-body camera.

THIS IS THE COMPLETE KIT
Both materials, all source, runtime art, FOMOD choices, sound folders and the
updated full PC HTML preview are included. No earlier kit or patch is needed.
Windows builds the three native DLLs and the finished MO2 installer.

EXTRACT, BUILD, INSTALL
1. Download BOTH .7z.001 and .7z.002 files into the same folder.
   Keep their filenames unchanged. Using 7-Zip, extract .001 to F:\ .
   7-Zip automatically reads .002. The extracted folder is:
     F:\Ouroboros_Fix38_Full_Source

2. Open that folder and double-click RUN-ME.bat.
   Use the existing Windows build setup: Visual Studio 2022 C++ Build Tools,
   Desktop development with C++, Windows SDK, CMake 3.25+ and Git.
   Dependencies are fetched by the build as needed. Build/cache files remain
   on F: and temporary files on D:. If asked for the game font archive, choose:
     Skyrim Special Edition\Data\Skyrim - Interface.bsa

3. Wait for a successful build. The finished installer is:
     dist\Ouroboros_UI_AIO_v0.1_UI_Fix_38_PC_FOMOD.zip
   If the build fails, keep BUILD-STARTUP.log and BUILD-AIO.log. An older ZIP
   is not proof that this build succeeded.

4. In MO2, choose Install a new mod from an archive, then select that ZIP.
   Do not install this source archive as a mod. Select the preferred material,
   HUD layout and artwork. For the requested inventory behavior choose:
     Full-body player view
     Unpaused inventory
     Small star pose button
   The star automatically matches the selected material; there is no sex choice.

5. Enable the new mod and let its files win against older Ouroboros UI files.
   With the reversed MO2 left pane, use Conflicts/priority to confirm the winner.
   Keep True Flasks NG and the existing dependencies. Launch the usual Skyrim
   1.6.1170 SKSE entry through MO2. No global LOOT or unrelated mod changes.

OPEN THE UPDATED PREVIEW
Open PC-Preview\START.html and choose Crimson or Silver.
The preview starts on Inventory so all five tabs, including MAP, are visible.
Click SKILLS or MAP to check navigation and the top-edge tab placement.
HTML cannot display Skyrim's live map, constellations, character or animations;
those pages explicitly identify the native menu that the DLL requests.
PC-Preview\FOMOD-Previews.html shows all 13 current installer choices.
The old preview/ folder and prior documents are historical authoring material.

CONTROLS
Start / Esc: Journal
Back / I: Inventory
LB / RB: Previous / next tab, wrapping through all five
B: Cancel/back inside menus; no Tween menu in gameplay
Other existing controls are retained.

CUSTOM BUTTON SOUNDS
Before building, add individual PCM WAV files to:
  runtime\10-Ouroboros-Inventory\Sound\FX\OuroborosUI\Buttons\
Examples:
  main\continue.wav
  main\load.wav
  inventory\skills.wav
  inventory\map.wav
  inventory\pose.wav
  journal\save.wav
The folder README and CSV list every current cue. Use real PCM WAV, preferably
16-bit 44.1/48 kHz. Missing files keep default clicks. These files are included
by the FOMOD build. The same Sound folder can also be a separate MO2 sound mod.

RETAINED
Left inventory, center full-body player view, right stats/XP/name/equipment;
264 cells, 132 initially unlocked, four more per Stamina investment;
live/paused inventory choices; random actual idles; a 12-second loading turn;
the existing sharp dark backgrounds, housing materials, quest artwork,
main-menu ornament, journal scrollbar, HUD and dialogue features.

VALIDATION LIMIT
Native transition rules, layout, attribute routing, all 96 FOMOD combinations,
both material previews and the archive are checked. The native DLLs cannot be
compiled or run in Skyrim here. Windows compilation and in-game verification
are still required. Historical reports do not verify this new revision.
