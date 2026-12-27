OPTIONAL QUEST SOUNDS — R24

Put your replacement files in this folder inside the installed mod:
Data/Sound/FX/OuroborosUI/Quests/

started.wav           Quest started (UIQuestNew)
completed.wav         Quest completed (UIQuestComplete)
updated.wav           Quest update (UIQuestUpdate)
failed.wav            Failure IDs when sent: UIQuestFailed / UIQuestFail
objective_new.wav     Native objective list appears (UIObjectiveNew)
objective_completed.wav  UIObjectiveComplete, when a mod/game sends that ID
objective_failed.wav     UIObjectiveFailed / UIObjectiveFail, when sent

Export PCM 16-bit WAV, mono or stereo, 8000–192000 Hz. 44100 or 48000 Hz
is recommended. Keep these short event cues. Restart Skyrim after changing
files or settings: valid WAVs are precached off the UI thread at startup.

No replacement audio is included. Missing, disabled, invalid or unavailable
overrides keep the original game sound. No button-click substitute is used.
Only the intercepted native PlaySound call is replaced, once. The quest queue,
objectives, game state and notification timing remain owned by Skyrim.

Skyrim's objective list uses UIObjectiveNew for its announcements, including
some status updates; it does not guarantee a separate sound ID for every state.
The optional mappings above react to the actual ID, never English status text.
No additional completion/failure cue is invented on top of the native event.

Settings: Data/SKSE/Plugins/OuroborosButtonSounds.ini
[Quests] Enabled=1 and VolumePercent=100.
[QuestSoundFiles] maps sound editor ID = filename without .wav. Add custom mod
IDs here (up to 32 mappings); use letters, digits and underscores, no folders.
An empty value disables one mapping. These settings apply to all three skins.

Use the rebuilt R24 GridInventory.dll. Older DLLs lack the callback and will
keep vanilla sounds. In the offline preview, choose WAVs with these filenames
using HUD > Choose quest sounds. That chooser auditions files; it does not
install them. The preview does not include Bethesda's fallback audio.
