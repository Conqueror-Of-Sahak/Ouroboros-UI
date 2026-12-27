OUROBOROS CRIMSON / OUROBOROS SILVER — FIX37 PC
Revision: controls-idles-1

IMPORTANT
The compiled artwork and slow loading spinner are ready in the menu overlays.
The new controls, vanilla-menu tabs, camera, random idles and custom sounds
need the Windows native build below. This download does not contain newly
compiled DLLs. Windows compilation and testing inside Skyrim are still pending.

INSTALL THE COMPLETE UPDATE

1. Open your FULL Ouroboros-Fix33 build-kit folder on F:.
   This is the folder containing BUILD-AIO.bat, Build-AIO.ps1, native, runtime
   and build-tools. Keep its existing build cache and original files.

2. Extract Ouroboros_Crimson_Silver_Fix37_Cumulative_Source_Patch.zip directly
   into that folder. Choose Replace when Windows asks about matching files.
   The patch's native and runtime folders must merge with the existing ones.
   Do not create a second nested build-kit folder. Do not install the source
   patch as an MO2 mod or copy it into Skyrim's Data folder.
   This is cumulative: intermediate Fix35, Fix36 and earlier Fix37 patches
   are not needed. If you already applied Fix37, replace it with this revision.

3. Double-click BUILD-AIO.bat.
   Use your established Windows build setup: Visual Studio 2022 C++ Build
   Tools with Desktop development with C++, the Windows SDK, C++ CMake tools
   (CMake 3.25 or newer), and Git. The build needs internet for dependencies.
   The launcher keeps build storage on F: and temporary files on D:.
   If asked for the game archive, select:
       Skyrim Special Edition\Data\Skyrim - Interface.bsa
   That supplies your original Skyrim fonts. The builder remembers the path.

4. Wait for the message saying the Fix37 PC FOMOD ZIP was created.
   The installer will be here inside your build-kit folder:
       dist\Ouroboros_UI_AIO_v0.1_UI_Fix_37_PC_FOMOD.zip
   If the build fails, do not install an older ZIP as this update. The details
   are in BUILD-STARTUP.log and BUILD-AIO.log beside the launcher.

5. In MO2, choose Install a new mod from an archive and select that new ZIP.
   Choose Ouroboros Crimson OR Ouroboros Silver in the installer. For the requested
   character view, choose Full-body player camera and Unpaused inventory.
   Choose Match player, Female warrior or Male warrior for the pose button.
   Each choice has a rendered preview. Enable the resulting mod.

6. Make this update win file conflicts against your older Ouroboros UI files.
   Your MO2 left pane is reversed, so use the mod's Conflicts information or
   priority number rather than relying on an above/below instruction. Keep
   True Flasks NG and the existing dependencies enabled. This update does not
   require a global load-order sort or changes to unrelated LoreRim plugins.
   Launch Skyrim through your usual MO2 SKSE entry for 1.6.1170.

CONTROLS
Action                         Xbox controller       PC
Open journal                   Start                 Esc
Open inventory                 Back                  I
Previous / next inventory tab  LB / RB               Click tabs or LB/RB icons
Cancel / back inside menus     B                     Existing menu controls

Pressing B during gameplay no longer opens the Tween menu. B still cancels
inside menus. Start/Esc within Journal use that menu's normal back behavior.
Back/I while inventory is open closes its child window first, then inventory.
Text fields, dialogue, console and other modal screens keep their normal input.
Other controls retain their existing behavior.

Six top tabs: Backpack, Spells, Skills, Effects, Skill Tree, Map.
The existing Skills page remains available. Skill Tree opens Skyrim's actual
vanilla skill tree; Map opens its actual map. The inventory closes before a
native menu opens. Only the thin tab strip remains at the very top screen edge.
LB/RB wrap through all six tabs. These tabs replace the need for Tween.

POSE BUTTON
The new artwork shows a hero with a sword over one shoulder and a flame spell
in the other hand: crimson fire for Crimson, pale blue fire for Silver. Both
male and female artwork are included. Icon choice does not change player sex.

Click POSE to request a random actual idle animation on your player. Repeated
clicks prefer a different usable idle. The icon is artwork, not a promise that
every animation uses that exact sword-and-spell stance. An equipped sword is
not required. Stand still, use unpaused inventory, and sheath weapons if an
idle cannot play. Combat, swimming, mounts and unsuitable actor states block
idles. The game decides which idles your character can use.

The optional pool is in Data\SKSE\Plugins\OuroborosPose.ini, under IdleEditors.
The defaults resolve existing idle forms by editor ID; no animation files or
new form IDs are supplied. Only an idle started by this button is stopped when
the inventory closes or loses the character view. Animation-mod and skeleton
compatibility still need in-game testing.

SLOW LOADING SPINNER
Both material loadingmenu.swf files now take 12 seconds for a full turn,
compared with 0.8 seconds previously: 15 times slower. The turn remains smooth.
Other loading-screen artwork, scripts and movie timing are unchanged.

ARTWORK-ONLY UPDATE (NO WINDOWS BUILD)
Install ONE matching Ouroboros_Crimson_Fix37_Menu_Overlay.zip or
Ouroboros_Silver_Fix37_Menu_Overlay.zip as an MO2 mod over your existing complete
Ouroboros installation. Let its files win the relevant conflicts.
This gives you compiled menu art and the slower spinner now. It does not add
the new native behavior to an old DLL. The full rebuilt FOMOD already contains
this artwork, so an extra overlay is not required after a successful rebuild.

VIEW THE PREVIEW
Extract the WHOLE Ouroboros_Fix37_PC_Preview.zip and open START.html.
Keep the folders beside the HTML files. Both materials and all eight scenes
are included. FOMOD-Previews.html shows the six installer pages / 15 choices.

The center warrior is a framing illustration; Skyrim uses your actual player.
The HTML demonstrates tab placement, input and random idle selection. It cannot
animate your Skyrim character or render the real map/skill tree, and labels
those views accordingly. Installer images are rendered UI previews, not
in-game screenshots. The preview is not something to install into Skyrim.

ADD YOUR BUTTON SOUNDS
Extract Ouroboros_Fix37_Button_Sounds_Template.zip into a separate MO2 mod.
Let it win sound/config conflicts against the rebuilt UI. Add short PCM WAV
files with these exact example names:
  Sound\FX\OuroborosUI\Buttons\main\continue.wav
  Sound\FX\OuroborosUI\Buttons\main\load.wav
  Sound\FX\OuroborosUI\Buttons\inventory\pose.wav
  Sound\FX\OuroborosUI\Buttons\inventory\skill_tree.wav
  Sound\FX\OuroborosUI\Buttons\inventory\map.wav
  Sound\FX\OuroborosUI\Buttons\journal\save.wav

The folder README and BUTTON-SOUND-MAP.csv list the other button names.
Missing files keep the original click behavior. Use real PCM WAV files,
preferably 16-bit 44.1/48 kHz; renaming an MP3 does not convert it. No silent
placeholder audio is included. Sound playback requires the rebuilt DLL.
The preview's Test button sounds control can audition your Buttons folder.

RETAINED FROM FIX37
Inventory against the left edge; name, level, XP and stats at upper right,
equipment below; room for the full-body player in the center. The 12 x 22 board
still holds 264 cells, with 132 initially unlocked and four cells per Stamina
investment. Existing items use the existing repack/recovery path.
The potion-housing colors, crisp dark backgrounds, polished journal scrollbar,
quest artwork and replacement main-menu ornament remain included.

WHAT WAS CHECKED / WHAT STILL NEEDS TESTING
The current revision passed portable navigation/geometry tests, both material
HTML previews, six-tab wrap, direct shortcuts, held/simultaneous-button guards,
text/modal guards, idle preview selection, and the 12-second spinner checks.
The compiled spinner's other SWF tags are byte-identical to the previous
release. All 192 installer combinations and all 15 preview paths validate.
Verification reports are included; they are not proof of native execution.

The native DLLs still require Windows compilation and an in-game check.
Test camera entry/exit, native map/skill-tree transitions, inventory pause
preferences, random idles, custom skeletons/cameras and sound playback in your
own mod setup. The source and offline preview do not establish compatibility
or performance inside Skyrim.
