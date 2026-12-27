# R53 verification

## Visual and interaction checks

The local desktop preview was opened directly from disk in Chromium with normal file-origin restrictions. Ultra Silver was tested at 1440 × 900, Crimson at 1280 × 720 and Silver at 1920 × 1080. The inventory grid and the R52 character stats sheet rendered with zero differing pixels against the corresponding R52 captures in each material. The inventory remains 12 columns by 22 rows, with 264 slots and 132 locked cells in the demo. All 53 artwork placements still support selection, persistence and INI export/import.

The character surround keeps its exact four original alpha silhouettes. Every fully opaque pixel of each painted Magic glyph matches its R52 value. Changes appear in the metal of the character surround and behind the school emblems. The Original character-frame chooser thumbnail uses the same four restyled pieces. Native code, grid art, shared tab icons, the original stats panel, the game's main menu and its loading foreground were compared against the R52 hashes.

The three material editions were inspected on Inventory, Magic, Journal, General Stats, System and Loading. Tests checked the identity of the shared frame across tab switches and the absence of caustics on Pause. Loading at two positions in the light cycle produced visibly different pixels in all three materials. The separate intro-to-main and Load navigation test also passed.

## Fog

R52's local-file CSS mask requests were blocked by Chromium. At the midpoint of the tab switch, hiding the fog made no difference to the captured pixels. R53 embeds the cutout and both vapor colors in the HTML. Under the same local-launch conditions both fog colors were visible in all three materials. The gameplay frame and navigation stayed still. Rapid tab changes completed without canvas pixel readbacks, cloned panels or leftover fog elements. The user's reduced-motion setting continues to be respected.

## Asset cleanup

The audit classified 2,973 indexed R52 art and media files. It checked the three published preview entries, nested resources, authoring inputs, FOMOD choices, named INI/native/HTML lookups, and the action and linkage data from 222 distinct release movies. The deletion list contains 157 unreachable browser exports and eight retired pose comparisons, totaling 49,503,542 bytes. Optional themes, live code-discovered resources, custom-art slots, source masters and fallback resources are kept when an unused status cannot be proven. Older release archives are left intact.

Deletion in an existing merged source project requires running `APPLY-R53-CLEANUP.bat`. It validates the recorded SHA-256 and size and skips links and changed files. The Linux/Python path was tested with original files, edited files, links and repeated cleanup. The Windows script was reviewed and was not run here.

## Game and source

The three finished loading movies were compared tag by tag with R52. In each, the only modified tag was the bitmap reached through the named Loading material. The 96-frame sequence, clock, main/intro receivers and all ActionScript blocks are intact. The three compiled journal movies were inspected for both embedded book faces, original panel dimensions and the new fader selection controller. The production controller was also exercised with the Stats, Journal and System/MCM display-list shapes and partially visible pages.

The JavaScript suite passed 295 checks. The existing native statistics, art chooser and fog behavior checks passed. The full installer validator accepted all 8,640 option combinations. The update packer checks each selected material, the asset hashes, ZIP integrity and the complete merged R53 index. Skyrim itself was not run.

## Repeating the checks

From the merged source, run `node tests/journal_paper_r53.as2.cjs` and `python tests/materials_r53.py PATH_TO_ORIGINAL_R52`. With Playwright and Chromium available, run `node tests/materials_r53.browser.cjs PATH_TO_CHROMIUM SCREENSHOT_FOLDER PATH_TO_ORIGINAL_R52` and add `--screenshots SCREENSHOT_FOLDER` to the Python check for pixel comparisons. `authoring/audit_assets_r53.py` reproduces the removal list from the R52 source.
