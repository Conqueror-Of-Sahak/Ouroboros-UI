OUROBOROS UI — R29 BLUE TAB GLOW

CHANGES
- R29: Inventory top tabs and Magic category focus glow use a 15% mix toward
  ice blue and 1.2x glow intensity. Upper/lower bands keep their original
  size, placement, feathering and timing in all three materials.
  This is a native renderer and preview change; artwork is unchanged.
  See docs/qa-tab-glow-r29/verification.json for this adjustment.

RETAINED R28 REPAIRS
- Removed the unapproved rectangular HUD quest-title plates. Original quest
  category ornaments and objective text remain. The approved side frames on
  quest emblems and notification cards remain for all quest statuses.
- Inventory/Magic navigation responds immediately. Content swaps use a 150 ms
  exit and 200 ms entry. Rapid navigation resolves to the latest requested
  tab/category; confirmation, load and close actions remain protected from repeats.
  Navigation labels, icons, plates and focus light stay together. Panel frames
  and fills remain outside the morph. Unchanged Magic panels keep their DOM.
- The HTML preview transitions 11 authored inventory content groups instead
  of filtering 234 separate elements. Hidden background canvases no longer
  repaint during forced lighting updates.
- Selection glow is restricted to horizontal bands above and below controls.
  No side glow, outline shadow or selection geometry scaling is added.
- Foreground metal on loading panels and the main-menu load container follows
  the original leaf/canopy clock, with a clearer response around the middle.
  Whole frames share one light response so their sections do not break apart.
  Main-menu button metal also has a clearer ambient and glint response.
- Background brightness, material, artwork, main-menu fog periods (22/31 s),
  loading mist motion and the 12 s canopy cycle retain their original settings.
  The faster title cues remain separate: logo at 4 s, Press Start at 6 s.
- Loading handoff still follows the game. No guessed two-second wait is added.
- Includes the earlier R25/R26 fill and frame repairs and R27 quest/control art.

INSTALL SOURCE UPDATE
1. Merge this ZIP into the parent of the complete R23 source folder, replacing
   matching files. R25, R26, R27 and R28 updates are optional; included cumulatively.
2. Run RUN-ME.bat on Windows to build the native plugins and installer.
3. After SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip through MO2.

This is a SOURCE update, not an installable mod. Changed SWFs are rebuilt.
No newly built Windows DLL is included. Windows compilation and in-game
Skyrim/Scaleform verification are still required.

PREVIEW
After merging, open PC-Preview/START.html for Crimson, Silver or Ultra Silver.
The toolbar must display R29. Keep runtime, installer and PC-Preview together.
The separate Ouroboros_R29_Ultra_Silver_Preview.zip is complete: extract into
a new folder and open START.html. All scenes and audio are included.
The browser uses sample data; it cannot prove Skyrim runtime performance.

AUTHORING
To regenerate this repair, run these scripts from the source folder in order:
  authoring/build_surface_light_r28.py
  authoring/build_fill_fog_r26.py --mtasc PATH --std PATH
  authoring/build_controls_r27.py --mtasc PATH --std PATH
  authoring/build_preview_r29.py
SWF builders require MTASC and its std/std8 directories. Users installing
from source need RUN-ME.bat, not the authoring tools.

VERIFICATION
See docs/qa-content-light-r28/verification.json and its supporting checks.
All three real browser previews, rapid navigation, all five sample quest
statuses, current AS2 controller logic, native action ordering, actual ImGui
frame/halo geometry, original background bytes and compiled loading timelines
were checked. Native C++ checks use typed Windows doubles and real ImGui;
they do not replace the full Windows DLL build or an in-game test.
