OUROBOROS R39 — PROJECTED LIGHT AND FRAME GLINTS

Merge this cumulative update into the complete R23 source, replacing matching files. R25–R38 source changes are included. Run RUN-ME.bat on Windows and install dist/Ouroboros_UI_PC_FOMOD.zip after SUCCESS. A Windows DLL build and actual Skyrim rendering still need in-game verification.

Open PC-Preview/START.html for the three-material preview. The independent Ultra Silver preview requires no earlier folder. The toolbar must show R39.

The caustics now have brighter concentrated cores and soft spill. Their light responds to the leather grain rather than adding one dull uniform colour. Uneven projection strength creates lit regions and dark gaps. The original background files and their base exposure are unchanged.

Raised frame details receive a separate specular response, with a small halo on the light only. The original metal artwork stays sharp. Highlights follow the same moving irradiance field and receiver coordinates, including the outer frame, loading banners/tip frame and main-menu button frames. They are not independent random sparkles. Button pop-out transforms and changing panel morphs continue to carry their light receivers.

The refraction sequence uses non-repeating wave frequencies instead of the previous identical 2-by-2 spatial repetition. It still consists of 96 distinct precomputed irradiance frames over a seamless 20-second loop, interpolated at up to 20 updates/second. Native metal uses compact receiver samples from those same frames. Hidden screens stop playback. The diffuse projection is clipped inside the decorative perimeter.

Scope remains Intro, Main Menu and Loading only. Crimson uses crimson light and reddish specular highlights. Silver/Ultra Silver use cool silver light. Pause/Journal, Inventory/Magic, Dialogue, HUD and message boxes receive no caustics. Ambient fog remains removed.

This is simulated lighting on 2D UI materials, calculated from water refraction and played back with material response. It is not real-time ray tracing or light projected onto Skyrim's live 3D world.

No typography, control mappings, character/spell capture, equipment logic or transition timing was changed in R39. Inventory still shows all 264 slots without scrolling. R3/P cycles poses; L3/U unequips armor while keeping weapons and inventory items. LB/RB flank menu tabs, LT/RT flank party tabs, and other prompts remain below. Keyboard prompts are monochrome. The preview mouse remains visible. Changing content, frames and backings retain their existing fog-morph ownership and the main-menu Load timing.

Checks and screenshots: docs/qa-r39/. Native SWF compilation, controller tests, original movie-content restoration and browser checks are available there. The browser uses sample data and reference character/spell artwork; engine functionality requires Windows/Skyrim verification.
