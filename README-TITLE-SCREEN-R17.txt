R18 SUPERSEDES THIS HISTORICAL SEQUENCE. See README-TITLE-AUDIO-R18.txt.

OUROBOROS UI — R17 TITLE SCREEN

New actual Scaleform start screen before the native main-menu controls.
Ultra Silver (Recommended) remains the default, with Crimson and Silver too.

THE SEQUENCE
The existing Elder Scrolls V / SKYRIM lettering starts at the centre of the
screen. The existing stationary fog morph forms it over 2.6 seconds. It rises
while breathing on a slow 3.6-second cycle, then makes a larger, brighter pulse
from 6.8 to 8 seconds and settles at the top. The start prompt appears only
after settling and continues pulsing. Existing canopy light and fog stay live.

A fresh keyboard key, mouse click or controller button starts the handoff.
A press during the introduction skips to the settled title; release and press
again to start. The start press and its repeats/releases are consumed. The
prompt dissolves, then the real menu controls form with their existing fog.
The title stays at the top. Analog stick drift does not start the preview.

CUSTOM MUSIC LATER
Put your optional PCM 16-bit WAV at:
Data/Music/OuroborosUI/title_screen.wav
Use mono or stereo, 8–192 kHz, at most 64 MiB. Restart Skyrim after replacing it.
Configure [TitleScreenMusic] in Data/SKSE/Plugins/OuroborosButtonSounds.ini:
Enabled=1, VolumePercent=100, Loop=1. It uses the same single audio service as
the existing menu music. The intro stops when entering the menu; main_menu.wav
starts only when the menu is ready. A missing/invalid intro file keeps vanilla
music available. No placeholder intro track is bundled.

For a source build, place that optional WAV in:
runtime/10-Ouroboros-Inventory/Music/OuroborosUI/title_screen.wav
The builder includes it automatically. In the browser preview, Choose title
music auditions a local WAV without uploading it or changing the game files.

BUILD / INSTALL
For your existing R15, R16 or R16.1 source kit, extract
Ouroboros_R17_Title_Screen_Source_Update.zip into the same PARENT folder as
Ouroboros_UI_Fix62_Full_Source and replace the matching files.
For a fresh build, extract all FOUR current full-source parts into one empty
parent folder. Run RUN-ME.bat on Windows. Install the newly built
 dist/Ouroboros_UI_PC_FOMOD.zip in MO2. This update ZIP itself is source, not
an MO2-ready package. Rebuild both GridInventory.dll and OuroborosDialogue.dll
so the new first-paint and title-music bridge accompany the compiled SWFs.

PC-Preview/START.html opens the title screen in the full extracted source.
The browser is an interaction fixture; it cannot run Skyrim or live game data.
Replay title screen replays the sequence. Reduced motion in the browser goes
directly to the settled title and retains the press-to-start gate.

AUTHORING / VERIFICATION
The actual theme SWFs and title artwork SWFs are compiled for all editions.
Recompile AS2 with authoring/build_title_screen_r17.py --mtasc PATH --std PATH.
The existing startmenu.swf files are preserved byte for byte, including their
canopy animation and engraved buttons. New lettering SWFs display a UV crop
of the existing title bitmap; they do not regenerate or redraw the lettering.

See docs/qa-title-screen-r17/verification.json and README.txt for checks.
Windows DLL compilation and Skyrim execution were not available here. The
included Windows builder checks the new exported music bridge and requires
the title art. Existing R16 perk tree, spell cache and R16.1 square preview-frame
source changes remain included in this cumulative update.
