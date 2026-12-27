OUROBOROS UI — R19 METALLIC TITLE AND PULSE EFFECTS

ACTUAL MOD CHANGES
The title is authored from the existing Ironbound font as native vector paths.
Its width is 460 instead of 620 in the 1280x720 reference stage: 25.8% smaller.
THE ELDER SCROLLS V is a smaller subtitle. The title has no enlarged bitmap,
blur filter or whole-face white flash. Dark recesses, bright bevels and varied
metal bands keep its material readable through each pulse.

A diagonal reflection sweeps inside the letter contours. Six edge glints sit
on measured vertices of the SKYRIM letters. Musical impacts also illuminate
five mist wisps and disperse 24 small particles around the title. These are
fixed vector pools, with no new clips allocated per frame. The final impact
is stronger; a slow reflection continues on the settled title and main menu.
The start prompt is smaller and its flanking diamonds pulse with its text.

Ultra Silver uses cool steel, Silver uses pewter, and Crimson uses blackened
crimson metal with pale copper highlights. The original font remains in use.
The existing fog morph forms the title in the centre before it rises.

SOUND / INPUT
The supplied R18 soundtrack and all cue times remain unchanged. The final
impact is at 25.909s, the start prompt appears at 26.850s, and the composition
ends at 32.680s. Audio and title use the same playback clock. Skip seeks both
to the ready cue; release and press again to enter the menu. The start press
is consumed so it cannot accidentally activate a native menu command.

BUILD / INSTALL
Fresh build: extract all FOUR Ouroboros_R19_Full_Source_Part_*_of_4.zip files
into one empty parent folder. No other source update is needed.
Existing R15-R18 kit: the optional Ouroboros_R19_Metallic_Title_Source_Update.zip
is cumulative; extract into the same parent folder and replace matching files.
Run RUN-ME.bat on Windows and install dist/Ouroboros_UI_PC_FOMOD.zip in MO2.
The source ZIPs are not themselves installable mod packages.

PREVIEW
Open PC-Preview/START.html and choose Ultra Silver, Silver or Crimson.
Play synced intro starts the supplied composition (browsers need a click).
The preview uses the same vector contours, gradients, effect counts and cues.
Reduced motion removes the title movement, scaling and decorative effects.
The runtime and installer folders must be present for artwork and audio.

AUTHORING
python authoring/build_title_screen_r17.py --mtasc PATH --std PATH
regenerates the metal assets, cue code and all three theme SWFs. Its historical
filename is retained for compatibility. Metal generator:
authoring/build_title_metal_r19.py. Editable SVGs: authoring/title-metal-r19/.
Native effects: authoring/theme/OuroborosTitleFX.as.
Audio details and original recording: README-TITLE-AUDIO-R18.txt (historical).

VALIDATION
See docs/qa-title-metal-r19/verification.json. Compiled all three Scaleform
editions, tested the real AS2 controller logic and checked browser playback,
layouts, skip and input handoff. Native DLL compilation and actual Skyrim
rendering/performance could not be tested here and require Windows validation.
Earlier canopy lighting, carved frames/buttons, perk tree, spell cache and
square spell-preview frame remain included.
