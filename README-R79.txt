R79 PREVIEW ASSET CLEANUP

Removed 145 unused preview image files (140 PNG, 4 SVG and 1 JPEG), freeing 99,565,721 bytes. The remaining 678 image files are retained dependencies of preview pages, their code, or the unchanged authoring pipeline. File names such as reference do not imply a file is unused.

Application code, CSS, native code, runtime binaries, controls, grid geometry, transitions and live images have not been changed. Hash comparisons verified every retained file before packaging metadata was refreshed. Browser and Skyrim execution have not been verified in this pass.

The generated silver/blackened UI-kit inventory image is a concept only. Its layout, tooltip and button appearance are not installed into the preview. The implemented 153-slot inventory and its cell sizes remain unchanged.

INSTALLING THE CLEANED PREVIEW
For an existing complete R79 tree, replace its PC-Preview folder with the folder from Ouroboros_UI_R79_Clean_PC_Preview.zip. Keep the surrounding runtime and installer folders: the unchanged preview references artwork there. Open PC-Preview/START.html as before. Merely overlaying ZIP contents will not remove old files.

The five complete source archives reconstruct the cleaned source when extracted together into a fresh folder. The cumulative update ZIP retains the previous update scope and excludes the removed images, but cannot delete files already present on disk. Use the clean preview folder replacement to remove those stale images.

No supplied reference upload was deleted. Only verified unused copies inside PC-Preview were removed.

PREVIOUS RELEASE NOTES

OUROBOROS UI R79 — LOADING, MESSAGE FRAMES AND HUD CORRECTIONS

CURRENT UPDATE
Loading uses a new darker generated Nordic landscape. The native MistMenu
3D model stays on the left. Level/XP remains upper left, location upper right,
lore sits on the right and the spinner stays lower right. The original animated
caustic field, 20-second clock, Silver/Crimson tinting and fitted metal receivers
are preserved. The new image is 1672 x 941 pixels, fitted uniformly; it has not
been upscaled or falsely labelled a native 2K image.

Ordinary and adaptive message boxes now use the agreed weathered silver frame
with triquetra corners. The selected action uses the existing slim flourish
instead of an empty plaque. Main-menu crescent corners no longer use the
mismatched clipping polygon; the entire piece is uniformly inset. Save titles
wrap at a fixed readable size instead of cutting off or sliding sideways.

The baked Hulda/tavern backdrop is removed from the offline dialogue fixture.
The installed dialogue still reveals the live game world. Speech, portrait
and reply frames use proportional, more visible silver corners. The portrait
keeps its aspect ratio. Quest tracking uses consistent readable Roman type,
without decorative tails or a filled panel. The compass uses a slim weathered
rail and knot terminals instead of the heavy rectangular border.

Content changes preserve standing frames, navigation, background and water.
Only changing content enters local transitions. Existing full-menu opening
and closing behaviour remains; the caustic clock is not restarted by lore edits.

PREVIOUS CORRECTIONS RETAINED
General Stats is under System, with Back to System. Top tabs are Inventory,
Magic, Perk Tree, Map, Quests and System. The selected tab rises. Quests uses
the two-page book layout, with the list left and selected details right.

The inventory is exactly 153 slots, 17 columns by 9 rows: 77 usable and 76
padlocked initially. Cell size and viewport scale are unchanged. There are
no inventory pages or grid scrolling. The distorted ornamental grid frame is
removed and the outer border ends just below the final row. Excess item
records are retained and need free space before they can appear. Quest Items
and Keys retain their side storage. Portraits remain proportional; tooltips
retain their compact 18/16-unit hierarchy and item colours.

FILES AND BUILD
Extract ALL FIVE Source_Part_*_of_05.zip archives to the same destination.
Together they reconstruct the complete Ouroboros_UI_R79 source folder, with
no earlier source needed. Each part is an ordinary ZIP.

Update.zip is cumulative for a COMPLETE R75/R76/R77/R78 or earlier R79 source
folder. Extract beside RUN-ME.bat and replace matching files.

Open PC-Preview/START.html from the complete folder. Run RUN-ME.bat on Windows
to compile native plugins, extract game fonts and generate:
dist/Ouroboros_UI_R79_Weathered_Silver_FOMOD.zip
Install the generated FOMOD through your mod manager. These downloads are
source packages, not prebuilt Skyrim installs.

VERIFICATION AND LIMITS
Current evidence is docs/qa-r79/verification.json. 67 JavaScript menu/layout
tests and 6 current caustics/receiver tests pass, along with the portable native
compass tests and three compiled Scaleform adapters. Existing raster assets
are unchanged; the dark landscape is new. Static source layouts are in
docs/qa-r79-loading and clearly labelled SAMPLE DATA / NOT A LIVE PREVIEW.
They are useful for spacing and frame checks, not GPU or Skyrim validation.

Windows DLL compilation, game fonts, native 3D rendering, controller callbacks
and actual caustics/morph appearance still require an in-game check. Browser
preview access was blocked in this environment; no live capture was obtained.
Historical reports remain for provenance; verification.json identifies current
evidence and limitations. The superseded R39 lighting fixture omits receiver
clips; its failure is recorded, while the current R40/R70 fixture passes.

AUTHORING
Approved inventory placement, frame contracts and loading-review-r79.json are
retained with repeatable build and source-render scripts. Large generated SVG
proof intermediates are omitted; PNGs and their source/asset hashes are included.
The native inventory/Magic/Perks remain ImGui/DX11; Quests/System/Stats remain
Skyrim/SkyUI Scaleform. HUD/dialogue remain PrismaUI. No platform port is claimed.
