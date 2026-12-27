R79 PREVIEW ASSET CLEANUP

Removed 145 unused preview image files (140 PNG, 4 SVG and 1 JPEG), freeing 99,565,721 bytes. The remaining 678 image files are retained dependencies of preview pages, their code, or the unchanged authoring pipeline. File names such as reference do not imply a file is unused.

Application code, CSS, native code, runtime binaries, controls, grid geometry, transitions and live images have not been changed. Hash comparisons verified every retained file before packaging metadata was refreshed. Browser and Skyrim execution have not been verified in this pass.

The generated silver/blackened UI-kit inventory image is a concept only. Its layout, tooltip and button appearance are not installed into the preview. The implemented 153-slot inventory and its cell sizes remain unchanged.

INSTALLING THE CLEANED PREVIEW
For an existing complete R79 tree, replace its PC-Preview folder with the folder from Ouroboros_UI_R79_Clean_PC_Preview.zip. Keep the surrounding runtime and installer folders: the unchanged preview references artwork there. Open PC-Preview/START.html as before. Merely overlaying ZIP contents will not remove old files.

The five complete source archives reconstruct the cleaned source when extracted together into a fresh folder. The cumulative update ZIP retains the previous update scope and excludes the removed images, but cannot delete files already present on disk. Use the clean preview folder replacement to remove those stale images.

No supplied reference upload was deleted. Only verified unused copies inside PC-Preview were removed.
