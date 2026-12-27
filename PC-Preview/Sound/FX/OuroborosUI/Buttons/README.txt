OUROBOROS UI R71 — BUTTON SOUNDS

Button sounds are OFF by default. Change Button sounds in main-menu Settings.
The setting persists in Data/SKSE/Plugins/OuroborosButtonSounds.ini:
  [Sounds]
  Enabled=0

No previous button sound is supplied in the active runtime. Until replacement
sounds are provided, missing cues remain silent, including with this option on.
Supply PCM16 WAV files (mono/stereo, 44.1 or 48 kHz). A shared cue can be named
Sound/FX/OuroborosUI/Buttons/default.wav; per-action files override it:
  main/continue.wav, main/new_game.wav, main/load.wav, main/quit.wav
  inventory/backpack.wav, inventory/spells.wav, inventory/skills.wav
  inventory/map.wav, inventory/pose.wav, inventory/equip_left.wav
  journal/journal.wav, journal/system.wav, journal/save.wav

The rebuilt GridInventory.dll owns playback. Keep personal sound overrides in
a separate MO2 mod after Ouroboros to retain them across updates.
The preview has Button sounds and Choose button sound controls; file selection
is a browser audition and does not install the chosen file into Skyrim.
Intro and main menu use title_screen.wav on one continuing music voice. Button
sound controls do not mute music, save/load or quest cues.
