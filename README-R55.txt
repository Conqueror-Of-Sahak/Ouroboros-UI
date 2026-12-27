Ouroboros UI R55
Inventory materials, Journal fog and Save-list controls
Skyrim AE 1.6.1170 | 0.62.55.0 | Source update for R54

HTML preview
Merge the Ouroboros_UI_Fix62_Full_Source folder from this archive into your
R54 source folder and replace matching files. Open PC-Preview/START.html and
choose your material. The preview works locally after extraction.

Skyrim
Extract the source on a non-system Windows drive. With Visual Studio 2022
C++ Build Tools, the Windows SDK, CMake and Git installed, run
BUILD-R55-UPDATE.bat in the project folder. The builder obtains its pinned
native dependencies, compiles GridInventory.dll, compiles both Journal
shader programs and verifies the SKSE exports. Install its output,
dist/Ouroboros_R55_Game_Update.zip, after R54. Choose the material already
installed in your mod manager. The outer download contains sources, the HTML
update, textures and compiled Scaleform art. The game DLL is built on Windows.

Inventory and Magic
The book behind both pages uses the R54 Journal cover, with its original
80% darkening. The backpack board and ten equipment sockets use one hammered
silver texture. Its RGB channels are 20% of the undimmed silver grain,
rounded to the nearest 8-bit level. The grid lattice, lock marks, items,
selection, original font, character frame and equipment fits retain their
previous geometry. Backpack and Party headings show live counts. The strip
beneath Gold follows the inspected item and shows its icon, weight and value.

Inventory and Magic use Journal's changing-content dissolve. The HTML uses
the same SVG filters, timing and colour switch as Journal. In browsers with
View Transitions, the browser snapshots changing groups. Other browsers use
the existing Journal ghost renderer. The Skyrim plugin draws the Journal mesh
and rising pigment on the contents of the changing panel. The shared book,
window and the game's independently animated caustics keep their own layers.

Save and Load
System's selected save row has a thin silver edge. Its vertical rail follows
the list. The narrow earlier horizontal decoration has been removed. Rows
retain their normal mouse and keyboard actions.

After merging an existing source tree, APPLY-R53-CLEANUP.bat removes the two
superseded fog strips if they still match their published hashes.

Rebuild the materials with python authoring/build_materials_r55.py.
Rebuild the three HTML entries with python authoring/build_preview_r53.py.
The compiled Save surfaces and all three matching theme movies are supplied.
authoring/build_save_r55.py accepts MTASC and its AS2 standard-library folder.
