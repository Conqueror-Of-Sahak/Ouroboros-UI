CURRENT LOADING LIGHT: R11 natural canopy sunlight. Read README-LOADING-LIGHT-R11.txt.
Loading has a 12-second irregular canopy pattern, stronger metal glints, and
synchronized light on its indicator and rising mist. Main-menu lighting is R10.

R10 NOTES BELOW — main-menu reference; superseded for loading by R11.

OUROBOROS UI — FIX62 R7 / DYNAMIC SUNLIGHT R10
28 October 2026

THE RESULT
The entire background rests in shade. Full-strength sunlight peeks through
moving foliage shadows, revealing the metal as the light travels. The leather
centre catches a little diffuse spill. The light itself is not globally dimmed.
Silver, Crimson and Ultra Silver all use the effect in main and loading menus.
Main and loading use the same material lighting values. Existing menu controls,
foreground elements, loading model placement and ambient mist remain intact.

This replaces the R9 border shimmer and its stationary baked sunlight image.
Ultra uses its preserved neutral R7 texture so no fixed sun patch remains.
Shade, sunlight and foliage occlusion are independent lighting operations over
stationary material. Fine metal glints are tied to unoccluded sunlight; the
leather has no sparkles. The 40-second loop runs at 30 animation frames/second.

INSTALL — COMPLETE SOURCE
This complete four-part source kit already includes all required Fix62/R7,
controls and lighting updates. Extract all four matching full-source ZIPs
into the same empty parent folder on a non-system drive. Open the shared
Ouroboros_UI_Fix62_Full_Source folder and run RUN-ME.bat on Windows. Install
the resulting dist/Ouroboros_UI_PC_FOMOD.zip with your material selection.
The native playback code is included and is compiled by the Windows builder.
No earlier update ZIP needs to be applied. Read START-HERE.txt for build setup.

PREVIEW
The complete preview is included at PC-Preview/START.html. Select Silver,
Crimson or Ultra Silver. Main and Loading use the same moving light.
The existing Prompts selector remains manual. No separate preview download
or Windows build is required to open this sample-data preview.

RESOLUTION
Lighting is drawn at the viewport resolution (up to 3840 x 2160 in the preview).
The retained new R7 material textures are 1672 x 941, not native 4K. An explicit
native-4K generation attempt again returned 1672 x 941 and was not substituted
for the approved artwork. No upscale is described as recovered source detail.
The older main-menu asset named 4k is also an exported upscale, as recorded in
its existing provenance. That limitation is not fixed by this lighting update.

VALIDATION
tests/check_dynamic_sunlight_r10.py decodes all six shipped SWFs, verifies all
1200 frames of both material surfaces, full sunlight strength, matching shared
motion data, moving shadow matrices, stationary source textures, two masks,
bounded material-specific occlusion, no leather glints, preservation of other
movie content, unchanged native model/input code and idempotent rebuilding.
tests/render-sunlight-r10.cjs executes the production preview renderer through
Skia to check actual moving metal and leather pixels, darkness and loop wrap.
The accompanying video is a 1x-speed backdrop comparison rendered by that
production lighting code: Silver 0–8s, Crimson 8–16s, Ultra Silver 16–24s.
It is not a Skyrim capture or a full interactive-browser recording.
The native loading-hook and input tests also retain their prior passing results.
A Windows DLL build, a physical controller test, interactive-browser rendering
and Skyrim execution were not available in this environment.

AUTHORING
python authoring/dynamic_sunlight_r10.py
python authoring/build_loading_backdrop_r7.py
python tests/check_dynamic_sunlight_r10.py
node tests/render-sunlight-r10.cjs

The R9 tests/reports remain historical records and helper functions; the R10
checks above supersede their old requirements of a fixed sun image, perimeter-
only illumination and an 840-frame border-shimmer loop.
