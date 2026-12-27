OUROBOROS UI — FIX62 R7 / COMPLETE ULTRA SILVER R12
28 October 2026

THREE COMPLETE MATERIAL CHOICES
Choose Ultra Silver (recommended default), Crimson, or Silver in the FOMOD's first
page. Ultra Silver now carries its lustrous weathered silver finish through
inventory, magic, equipment, journal, messages, dialogue, quest ornaments,
both HUD layouts, main menu and loading. It is no longer a background-only
variation of Silver. All nine independent installer choices are retained.

The R12 material compiler produces 130 texture overrides and updates matching
bitmaps in 43 compiled UI movies. It preserves existing silhouettes, alpha,
texture dimensions, carvings, layout, hit targets, text, controls and movie
timelines. Black leather centres remain unchanged. Character figures, resource
colours and controller glyph colours are preserved. Native chrome uses an
Ultra-specific palette; Crimson and Silver retain their previous values.

R11 loading light remains: a 12-second moving canopy projection, leaf shadows,
frame glints and synchronized lighting on the loading indicator and mist.
R10 main-menu lighting remains. R12 does not change either animation's timing.

COMPLETE SOURCE
Extract all FOUR current Ouroboros_Fix62_Full_Source_Part_N_of_4.zip files into
the same empty parent folder on F: or another non-system drive. Open their
shared Ouroboros_UI_Fix62_Full_Source folder and run RUN-ME.bat on Windows.
After SUCCESS, install dist/Ouroboros_UI_PC_FOMOD.zip through MO2 and choose
your material. No earlier source or update ZIPs are needed for this full kit.

EXISTING SOURCE
Apply the current Ouroboros_Fix62_R7_Animated_Lighting_Source_Update.zip beside
RUN-ME.bat, replacing matching files. This remains the cumulative update name;
its current contents include R12 and the earlier lighting/controls updates.
Rebuild with RUN-ME.bat. R12 includes native palette changes, so SWF-only
copying will not update all native control colours.

PREVIEW
Open PC-Preview/START.html in the extracted complete source. Each material has
its own complete HTML document, including its embedded HUD and dialogue view.
Keep the source folder together: Ultra's source preview reads the exact PNGs
from its adjacent installer option. The separate PC Preview Update ZIP is applied over an existing complete PC
preview. It copies the new textures into preview-assets, so the updated PC
preview does not depend on a separate native source folder.
Older ?edition=ultraSilver links redirect to the complete Ultra document.

The R12 PNG galleries and installer closeups render the production fitted-art,
HUD/liquid code and material assets. They are material/component demonstrations,
not Skyrim screenshots or interactive browser captures. The full HTML preview
retains the existing sample-data interactions.

AUTHORING
python authoring/build_ultra_silver_r12.py
python build-tools/make_fomod.py
node authoring/render_ultra_silver_r12.cjs

The source texture reference is:
authoring/approved-art-source/ultra-silver-material-reference-r12.png
It was produced using the built-in Image Generation tool. The prompt and
provenance are in authoring/approved-art-source/ultra-silver-r12-provenance.json.
The compiler derives a monotone material palette from that reference. It uses
the existing artwork's relief and alpha rather than substituting generated
geometry. Book perimeters match the approved Ultra Silver R7 reference while
their existing dark central leather pixels are retained.

The shipped compiled SWFs and PNGs do not require Python/Node during the normal
Windows build. Authoring needs Python with Pillow/NumPy, plus Node with sharp
and @napi-rs/canvas for the component render script.

VERIFICATION
See docs/qa-ultra-silver-r12/verification.json. Checks cover material/alpha
integrity, exact SWF control and timeline preservation, standard-edition asset
preservation, preview asset resolution, material routing, the native palette
with typed API doubles, loading-light regression and FOMOD combinations.
Windows DLL compilation, a real interactive browser run, Skyrim appearance,
game performance and physical controller input remain unverified here.
