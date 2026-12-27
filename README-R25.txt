OUROBOROS UI — R25 THIN HOOKED FRAMES

Crimson, Silver and Ultra Silver use the approved thin hooked-scroll pattern.
The native inventory panels, selection borders, engraved controls, journal,
messages, dialogue, main menu and loading backdrop now use matching material
variants. Corners and edge runs retain uniform proportions. The old border
inside panel backgrounds has been removed from their rendering.

INSTALL THIS SOURCE UPDATE
1. Extract this ZIP into the parent of your existing complete R23
   Ouroboros_UI_Fix62_Full_Source folder. Merge the folder and replace files.
   This is one cumulative source update; the older complete source kit is required.
2. Run RUN-ME.bat on Windows. It performs the existing obsolete-asset cleanup,
   builds the native plugins, extracts the required game fonts and packages them.
3. After SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip through MO2.
4. Select Crimson, Silver or Ultra Silver in the installer.

Do not install this source ZIP directly into Skyrim or MO2. The included SWFs,
textures and web view are rebuilt assets, but the inventory frame change also
requires a freshly compiled GridInventory.dll. The source ZIP contains no new
Windows DLLs. Windows compilation and in-game testing were not performed here.

PREVIEW
Open PC-Preview/START.html after merging. It contains all three materials and
sample scenes. Keep PC-Preview, runtime and installer together. The preview uses
sample characters/data and browser fonts; it does not run Skyrim. Choose Play
synced intro to allow browser audio. The prompt selector remains manual.

ARTWORK AND BUILD
The three transparent frame masters are in authoring/frame-art-r25. Their actual
resolution is 1105 × 1424 pixels, not native 4K. Source prompts and material
references are recorded in provenance.json. The main/loading composition is
1672 × 941; it uses the existing leather interior and the same frame samples.

The shared authoring pass is authoring/build_hooked_frames_r25.py. It requires
Python with Pillow/NumPy, Inkscape and MTASC with its std/std8 directories.
Run it last after older artwork passes. Rebuilt outputs are already included;
normal Windows users only need RUN-ME.bat, not the artwork toolchain.

VERIFICATION
30 native builder checks passed. The actual native renderer compiled against
real ImGui headers; uniform texture scaling and stable focus/hover geometry were
checked. All three materials were checked in the browser. Compiled SWF checks
verified exact master pixels in 27 fitted components and 12 main controls,
matching main/loading artwork, unique character IDs and retained root scripts,
original mist clips and loading-indicator source. The 360-frame lighting check
and all 8,640 installer combinations passed. Details: docs/qa-hooked-frames-r25.
