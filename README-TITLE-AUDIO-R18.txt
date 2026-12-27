OUROBOROS UI — R18 SYNCHRONIZED TITLE SOUNDTRACK

The supplied ElevenLabs composition is now included in the actual mod source.
The title animation follows the sound's playback position. Ultra Silver stays
recommended/default; Silver and Crimson use the same soundtrack and timing.

TIMING
0.000–2.688s: the existing fog morph forms the original lettering in the centre.
2.688–25.909s: the title rises, with pulses on the recording's measured impacts.
Early impacts are spaced about 3.87 seconds apart; later impacts accelerate.
25.909s: the largest, brighter title pulse peaks on the strongest impact.
26.850s: the title settles at the top and the pulsing start prompt appears.
32.680s: the recording ends naturally; the prompt continues pulsing silently.
The original audio has not been sped up, shortened or looped.

A key, mouse click or controller button during the buildup skips both sound
and picture to 26.850s. Release and press again to enter the main menu.
The start press cannot accidentally select a native menu command. The title
track stops at menu entry; existing main-menu music starts when its menu is
ready. No new click sound is overlaid on the start or skip input.

BUILD / INSTALL
Existing R15, R16, R16.1 or R17 source kit: extract
Ouroboros_R18_Synced_Title_Source_Update.zip into the SAME PARENT folder as
Ouroboros_UI_Fix62_Full_Source, replacing matching files.
Fresh kit: extract all FOUR Ouroboros_R18_Full_Source parts into one empty
parent folder. They already contain the soundtrack and every R18 change;
no previous source or separate update is needed.
Run RUN-ME.bat on Windows, then install dist/Ouroboros_UI_PC_FOMOD.zip in MO2.
The source update ZIP itself is not an MO2 installer. Both native DLLs must
be rebuilt for the new audio clock/seek bridges. All three compiled theme
SWFs and the new PCM WAV are already included in the source kit.

PREVIEW
Open PC-Preview/START.html after extracting all four parts together.
The preview reads both music tracks directly from the included runtime folder. Open Ultra
Silver, then click Play synced intro. Browsers require this click for audio.
Replay title screen restarts both picture and sound when audio is enabled.
Changing scenes or hiding the browser pauses the track; returning resumes it.
A missing/blocked track falls back to visual timing so the UI remains usable.
Reduced motion disables title movement and scaling; skip/start still work.
Choose title music auditions a replacement locally. The existing cue sheet
matches THIS supplied composition, so a different recording needs new cues.

FILES / AUTHORING
The original MP3 is preserved at authoring/audio/title_intro_original.mp3.
Runtime audio: runtime/10-Ouroboros-Inventory/Music/OuroborosUI/title_screen.wav
Installed audio: Data/Music/OuroborosUI/title_screen.wav
PCM 16-bit, stereo, 48 kHz. Default [TitleScreenMusic]: Enabled=1,
VolumePercent=100, Loop=0 in SKSE/Plugins/OuroborosButtonSounds.ini.
To reconvert the unchanged original:
ffmpeg -i authoring/audio/title_intro_original.mp3 -ar 48000 -ac 2 -c:a pcm_s16le runtime/10-Ouroboros-Inventory/Music/OuroborosUI/title_screen.wav

Measured cue sheet: authoring/audio/title-cues-r18.json.
python authoring/build_title_cues_r18.py regenerates AS2 and browser envelopes.
python authoring/build_title_screen_r17.py --mtasc PATH --std PATH compiles
all finishes and regenerates those cues. The r17 filename is kept compatible.
XAudio2 sample position is polled by the audio worker. The UI reads only a
small cached clock; file reading, decoding and voice operations stay off it.
Seeking starts a new generation, rejecting callbacks from the previous voice.

VERIFICATION
See docs/qa-title-audio-r18/verification.json and browser-verification.json.
Actual AS2 logic, PCM parsing/clock/seek rules, compiled SWFs and browser
playback were checked. Windows native DLL compilation and Skyrim playback
could not be run in this environment and still require in-game validation.
The original main-menu SWFs, canopy light, glint/fog effects, carved buttons,
R16 perks/spell cache and R16.1 square preview frame are preserved.
