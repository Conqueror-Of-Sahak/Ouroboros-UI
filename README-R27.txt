OUROBOROS UI — R27 FRAMES, FOCUS AND TIMING REPAIR

CHANGES
- Thin matching side frames on all eleven quest-emblem categories, fitted
  journal headings and the shared quest-notification card. Started, Updated,
  Completed, Failed and any other native quest status use the same frame.
- Control frames use the supplied weathered silver endcaps unchanged. Top and
  bottom dragon-script strips are excluded and replaced with the approved
  scrollwork rails for each material. Carving is sampled at uniform scale;
  plates have shorter proportions without changing native input bounds.
- A restrained selection glow sits behind main-menu, journal/pause and
  inventory controls. The original metal and engraved lettering stay sharp.
- The title logo finishes forming at 4 seconds; Press Start appears at 6.
  The fallback clock no longer slows down when rendering stalls. Music retains
  its original speed and pitch. Held-key and release gates are preserved.
- Inventory UI transitions, water, mist, selection fades, cosmetic stars,
  perk-camera easing and potion sparkles run at 1.2x speed. Gameplay duration
  data and native spell/character models are unchanged.
- Correct primary magic fill bounds, including Conjuration and its model
  cavity. Frames and fills remain separate from the fog morph. This update
  includes all earlier R25/R26 repairs.
- Current preview scripts are embedded in each HTML. The toolbar displays R27.

INSTALL SOURCE UPDATE
1. Merge this ZIP into the parent of your complete R23 source folder, replacing
   matching files. Existing R25/R26 updates are optional; they are included.
2. Run RUN-ME.bat on Windows to build all native plugins and the installer.
3. After SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip through MO2.

This is a SOURCE update, not a ready-to-install mod. No newly built Windows
DLL is included. A Windows build and in-game testing are still required.

PREVIEW
After merging the source update, open PC-Preview/START.html to choose Crimson,
Silver or Ultra Silver. Keep runtime, installer and PC-Preview together.
The separate Ouroboros_R27_Ultra_Silver_Preview.zip is a complete independent
preview: extract it into a NEW folder and open START.html. It needs no earlier
files. All scenes and audio are included. The preview uses sample data.

AUTHORING
The changed SWFs are already rebuilt. To re-author this repair, run these
Python scripts from the source folder, in this order:
  authoring/build_title_cues_r18.py
  authoring/build_quest_sides_r27.py --mtasc PATH --std PATH
  authoring/build_controls_r27.py --mtasc PATH --std PATH
  authoring/build_preview_r27.py
Both SWF builders require MTASC and its std/std8 directories. Native Windows
users need only RUN-ME.bat, not the authoring tools.

VERIFICATION
See docs/qa-preview-timing-r27/verification.json for the checks and limitations.
The actual renderer, current AS2 controllers, all three source previews and
isolated delivered Ultra Silver preview were checked. Browser/CPU checks do
not replace a Windows DLL build or Skyrim/Scaleform runtime testing.
