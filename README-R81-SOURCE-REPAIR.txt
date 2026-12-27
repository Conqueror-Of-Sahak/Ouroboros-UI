OUROBOROS UI R81 — SOURCE REPAIR

BASE
This update applies to the completed five-part R81 source release containing
4,555 files, saved on 14 November 2026. It does not apply to the earlier
Working_Checkpoint alone. The original R81 artwork and approved geometry remain.

APPLY
1. Extract all five completed R81 source parts if they are not already extracted.
2. Extract this repair ZIP into the same parent folder. Its Ouroboros_UI_R81
   directory merges into the existing directory. Replace the included files.
3. Open Ouroboros_UI_R81/PC-Preview/START.html to inspect the offline preview.
4. On Windows, run RUN-ME.bat inside Ouroboros_UI_R81 to compile the native
   plugins, extract the game fonts and produce the mod-manager archive:
   dist/Ouroboros_UI_R81_Original_Menu_Assets_FOMOD.zip

This is a source update. Install the generated FOMOD, not this repair ZIP.
Do not run an old background generator or restore an earlier preview payload.

REPAIRS
- Intro material now resolves the approved R81 leather instead of a deleted
  black-leather-r62 file.
- The All magic category uses the retained whole magicka glyph in both native
  and preview rendering, replacing its deleted screenshot-atlas dependency.
- The unwanted RESISTANCES section heading is removed in both renderers.
- Final staging no longer copies the deleted background-choice thumbnail folder.
- Required assets include the 13 R81 menu movies and the dialogue leather.
  Both source gates verify 15 compiled movies, including the shared controller
  and fixed-material library, against exact recorded hashes.
- The authoring movie builder refreshes movie hashes only after compilation
  succeeds. Package builds verify these hashes without rewriting them.
- Current preview modules are synchronized into both complete HTML previews;
  the preview identifies itself as R81. The System and General Stats direct
  links now use the current six-tab route owner, preserving existing colors.
- Generic read-me files point to current instructions rather than older grid,
  scrolling, material and extraction descriptions.

DESIGN PRESERVED
All 29 original R81 PNGs remain byte-identical. The same full shared menu frame,
fixed black leather, torn banners, equipment and portrait artwork remain.
No replacement image was generated. The inventory remains a fixed 9 by 17
layout with no grid scrolling, no paging and no capacity footer. Original
controller and live-data owners are retained. Existing player HUD art is
unchanged. Retired paths remain blocked by the build gate.

VERIFICATION
See docs/qa-r81/continuation-verification.json for the current measured results.
The inventory source-layout render and its evidence are in docs/qa-r81-render.
That render uses production geometry and whole original artwork, with sample
labels. It omits live actors, portraits, item models and contextual prompts.
It is not a browser or Skyrim screenshot. Additional shared-shell renders
verify only frame/material/tab placement, not complete menu contents.

Windows DLL compilation, PowerShell execution, game-font extraction and Skyrim
visual/input/performance checks remain outstanding. Browser execution is also
unverified here because Chromium cannot create its required local socket.
The two native checks needing full ImGui or Windows D3DCompiler are not counted
as executed portable checks.

The native dimensions remain honest: the shared frame and black leather are
1672 by 941. No source image has been enlarged and relabelled as native 2K.

The original release notes are preserved in README-R81.txt. Current source
hashes are in SOURCE-FILES-SHA256.json; repair payload hashes are supplied in
the ZIP's REPAIR-MANIFEST.json.
