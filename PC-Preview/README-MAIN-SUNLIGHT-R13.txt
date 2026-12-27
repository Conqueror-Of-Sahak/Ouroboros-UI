OUROBOROS — MAIN MENU CANOPY AND FOG R13
29 October 2026

Main now matches loading's 12-second canopy lighting, moving leaf shadows,
centre spill and 60 bright frame glints in Crimson, Silver and Ultra Silver.
The original fog retains its 22/31-second drift. A separate additive receiver
lights the real fog pixels only through the moving canopy openings. Native
navigation, layouts, material textures, loading movies and DLL source are
unchanged from the complete Ultra Silver R12 release.

RECOMMENDED EDITION
Ultra Silver is the primary default and is labelled (Recommended) in the full
FOMOD and the menu patch. Crimson and Silver remain available.

FAST INSTALL FOR AN EXISTING OUROBOROS INSTALLATION
Install Ouroboros_Main_Menu_Canopy_Fog_R13.zip through MO2/Vortex. Choose the
same material as your main Ouroboros installation. Let this patch overwrite
Interface/startmenu.swf. Restart Skyrim. This patch needs no DLL rebuild.

FULL SOURCE
All four current Ouroboros_Fix62_Full_Source_Part_N_of_4.zip files include R13.
Extract all four into the same empty parent folder and run RUN-ME.bat on Windows.
The complete source includes R12's full Ultra Silver UI and prior loading light.
The cumulative Animated_Lighting_Source_Update.zip also includes this change.

PREVIEW
Open PC-Preview/START.html and choose the main menu in any material. The current
PC Preview Update is an overlay for an existing complete PC preview. The R13
MP4 shows the actual production lighting/fog renderer and exact native backdrop
textures at normal speed, 12 seconds per material. It is not a Skyrim capture.

AUTHORING AND CHECKS
python authoring/main_sunlight_r13.py
python build-tools/Build-Main-Menu-R13-Patch.py
See docs/qa-main-sunlight-r13/verification.json for decoded native timelines,
original control/mist preservation, rendered fog response and preview lifecycle.
The additive receiver uses layer/multiply/add blend modes and reuses the
original two mist clips. It does not add frame-sized animation textures, particle
simulation, per-frame ActionScript callbacks, or new game hooks.

Windows compilation and actual Skyrim rendering/performance remain unverified.
