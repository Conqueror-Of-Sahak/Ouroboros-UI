OUROBOROS CRIMSON / OUROBOROS SILVER — FIX37 COMPLETE SOURCE KIT
Revision: controls-idles-1

THIS IS THE COMPLETE BUILD KIT
Both materials, every current FOMOD option, source code, runtime artwork,
installer previews, PC preview and button-sound folders are included.
No earlier Fix33 kit, source patch, menu overlay or separate sound ZIP is needed.
The actual installable FOMOD is produced by building this kit on Windows.

EXTRACT, BUILD, INSTALL
1. If the download has .7z.001 and .7z.002 files, put BOTH in the same folder.
   Keep their names unchanged. Right-click .7z.001 and use 7-Zip > Extract files.
   Extract to F:\ . The resulting folder is F:\Ouroboros_Fix37_Full_Source.
   Extract only the first part: 7-Zip reads the second automatically.
   If supplied as one .7z archive, extract that single file instead.

2. Open F:\Ouroboros_Fix37_Full_Source and double-click RUN-ME.bat.
   This launches BUILD-AIO.bat and keeps the console open to show any error.
   Use the existing Windows build setup: Visual Studio 2022 C++ Build Tools
   with Desktop development with C++, Windows SDK, C++ CMake tools (3.25+),
   and Git. The build downloads its pinned dependencies as needed.
   Build files stay on F:; temporary files stay on D:.
   If asked for the game font archive, select:
       Skyrim Special Edition\Data\Skyrim - Interface.bsa

3. Wait for the success message. The finished installer will be:
       dist\Ouroboros_UI_AIO_v0.1_UI_Fix_37_PC_FOMOD.zip
   inside the source-kit folder. If building fails, the console and
   BUILD-STARTUP.log / BUILD-AIO.log contain the error. An older ZIP is not
   evidence that this build completed.

4. In MO2, click Install a new mod from an archive and select that ZIP.
   Do not install the source archive itself. Choose the desired HUD layout,
   character artwork and material. For the requested inventory behavior,
   choose Full-body player camera, Unpaused inventory and an enabled pose icon.

5. Enable the new mod and make its files win against older Ouroboros UI files.
   Because the MO2 left pane is reversed, check Conflicts / priority instead
   of relying on above/below position. Keep True Flasks NG and the existing
   dependencies enabled. Launch the usual Skyrim 1.6.1170 SKSE entry in MO2.
   No global LOOT sort or unrelated LoreRim plugin changes are required.

WHAT IS INCLUDED
- Ouroboros Crimson and Ouroboros Silver, with matching housing materials/colors.
- Tall inventory left; player view in the middle; name, level, XP, stats and
  equipment right. Capacity remains 264 cells, with 132 initially available.
- Backpack, Spells, Skills, Effects, Skill Tree and Map tabs, plus LB/RB icons.
  The last two open Skyrim's vanilla menus with the tab strip at the top edge.
- Start / Esc opens Journal. Back / I opens Inventory. LB/RB switches tabs.
  B cancels inside menus and no longer opens Tween during gameplay.
- Corrected male/female hero icons: sword over shoulder and a flame spell in
  the other hand. Crimson spell for Crimson, pale blue spell for Silver.
- POSE requests a random actual character idle, preferring a different idle
  on successive clicks. Use unpaused inventory. Icon choice is artwork; it
  does not change the player's sex or force the exact illustrated stance.
- Smooth loading emblem: one full turn every 12 seconds, 15 times slower.
- All six FOMOD pages, 15 choice previews and 192 validated combinations.
- The existing sharp dark backgrounds, quest emblems, main-menu ornament,
  themed journal scrollbar, inventory progression and other earlier changes.

OPTIONAL PC PREVIEW
Open PC-Preview\START.html. Both materials and all eight scenes are included.
The center warrior is an illustration; Skyrim shows the actual player.
The HTML cannot run Skyrim animations or render the real map/skill tree.
PC-Preview\FOMOD-Previews.html shows the installer choices.
The older preview folder is retained only as historical authoring material.

CUSTOM BUTTON SOUNDS
Put individual PCM WAV files in this source folder BEFORE building:
  runtime\10-Ouroboros-Inventory\Sound\FX\OuroborosUI\Buttons\
For example:
  main\continue.wav
  main\load.wav
  inventory\pose.wav
  inventory\skill_tree.wav
  inventory\map.wav
  journal\save.wav
The folder README and BUTTON-SOUND-MAP.csv list the remaining names. Files
added here are included in the built FOMOD. Missing sounds retain the default
clicks. Use real PCM WAV, preferably 16-bit 44.1/48 kHz; renaming MP3 is not
conversion. After installation, the same Sound folder can also live in a
separate MO2 mod that wins its sound-file conflicts.

VALIDATION
Source inputs, option combinations, archive contents, both HTML variants,
portable navigation/geometry checks and compiled spinner timing were checked.
The builder compiles GridInventory, OuroborosHUD and OuroborosDialogue
before producing a FOMOD. This archive is source, not a prebuilt new DLL release.
Windows compilation and actual Skyrim behavior still require the PC build
and an in-game check. Historical reports are retained under docs; they do not
claim that this revision's native plugins were compiled or tested here.

PACKAGING
COMPLETE-SOURCE-MANIFEST.json records the files in this complete kit. Previous
patch-specific readmes are retained under docs\previous-packaging. Their old
instructions do not apply to this complete archive. Start with THIS guide.
