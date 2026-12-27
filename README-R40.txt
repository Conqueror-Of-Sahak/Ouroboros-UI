OUROBOROS R40 — REFLECTED WATER BANDS AND SHIMMER

Merge this cumulative update into the complete R23 source, replacing matching files. R25–R39 changes are included. Run RUN-ME.bat on Windows; install dist/Ouroboros_UI_PC_FOMOD.zip after SUCCESS. A Windows DLL build and actual Skyrim rendering still require verification.

Open PC-Preview/START.html for all three materials, or extract the independent Ultra Silver preview and open its START.html. The toolbar must show R40.

The earlier pool-floor web has been replaced with long, wavering bands of reflected water light. Their bright paired edges, dark intervals and changing concentrations come from rays reflected by directional waves onto a vertical receiver. The sequence changes shape and brightness; it is not a static texture sliding across the screen. A single finite footprint concentrates the effect below the title and away from the main reading area.

The moving light is modulated by the actual background material for each screen. It reveals existing leather ridges while retaining dark recesses. The original background images and their base exposure are unchanged. Metal relief receives a stronger, narrowly glowing response from the same light field at its own position. This includes the perimeter and the button/banner/tip frames where the bands reach them. There is no independent random sparkle clock.

Scope: Intro, Main Menu and Loading only. Crimson receives crimson reflections; Silver and Ultra Silver receive silver reflections. No caustics are added to Pause/Journal, Inventory/Magic, Dialogue, HUD or message boxes. Ambient fog stays removed. Changing content still uses the existing fog-morph effect.

Rendering: 96 precomputed frames over a seamless 20-second loop, interpolated at up to 20 updates per second. Native frame receivers use 128 x 72 samples of the same field. Hidden screens stop updating; the browser respects reduced motion. This is simulated lighting on 2D UI materials, not runtime ray tracing or illumination of Skyrim's live world.

No typography, controls, character/spell integration, equipment logic or transition ownership/timing was changed. The inventory still shows all 264 slots without scrolling. R3/P cycles poses; L3/U unequips armor while retaining weapons and items. LB/RB flank menu tabs; LT/RT flank party tabs; other prompts stay below. Keyboard prompts remain monochrome and the preview mouse remains visible.

RESEARCH
Les Cowley, Reflection Caustics: photographs and explanation of reflected sheets meeting a hull as bright, often paired lines.
https://www.atoptics.org.uk/fz260.htm
NVIDIA, Generating Ray-Traced Caustic Effects in Unreal Engine 4, Part 2: surface-normal reflection, photon accumulation and material-modulated receiver lighting. R40 uses an offline, simpler calculation; it does not contain NVIDIA's RTX implementation.
https://developer.nvidia.com/blog/generating-ray-traced-caustic-effects-in-unreal-engine-4-part-2
Physically Based Rendering, 4th edition, section 9.3: reflection direction and water reflectance. R40 uses vector reflection and a Schlick approximation with water IOR 1.333.
https://www.pbr-book.org/4ed/Reflection_Models/Specular_Reflection_and_Transmission

CHECKS
See docs/qa-r40/verification.json, lighting-proof.json, scope/caustics-verification.json and functional/results.json. The motion preview covers one full loop. Native SWFs were compiled; controller, browser, atlas parity and preserved-source checks were run. The browser uses sample data and reference character/spell artwork, so it cannot prove native game integration.

AUTHORING
The precompiled assets are included. To regenerate: build_light_materials_r39.py; project_light_r40.py; light_receivers_r40.py; build_revision_r40.py --mtasc PATH --std PATH; build_preview_r40.py. Run these from the authoring environment with Pillow, NumPy, SciPy and MTASC available. The R39 filenames retained by runtime loaders are compatibility names, not the delivered revision.
