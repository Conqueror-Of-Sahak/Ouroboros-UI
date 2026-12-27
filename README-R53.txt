Ouroboros UI R53 | Portal materials, offline fog and asset cleanup
Skyrim AE 1.6.1170 | Update for R52 | 0.62.53.0

Installed game
Install the R53 update ZIP as a separate mod after R52. In its FOMOD select
the same material as your installation: Ultra Silver, Silver or Crimson.
The included PNGs and compiled Scaleform movies work with the R52 inventory
plugin. This update requires no new DLL build. Keep your existing R52 plugin
enabled underneath this update.

HTML and source
Extract the Ouroboros_UI_Fix62_Full_Source folder over the R52 project and
replace matching files. Run APPLY-R53-CLEANUP.bat in that project folder to
remove the retired R52 source assets. It verifies the original SHA-256 of
each file and skips edited files and links. Opening PC-Preview/START.html
loads the updated desktop preview. The complete game build also runs the
source cleanup automatically. Keep this cleanup inside the source folder.

Inventory uses the existing four-piece character surround with new weathered
metal and leather. Its active character and equipment remain visible through
the same opening. The Original character-frame swatch follows the new art.
Magic has inscribed slate medallions beneath the original school symbols.
Journal and System share a carved book face. General Stats uses the ledger
face as the native Stats tab comes forward. Loading reveals the new carving
under the moving reflections. The waves, material colors, frame glints and
animations remain live. The character stats sheet and the inventory grid are
the R52 versions.

HTML Inventory and Magic now embed their fog cutouts and rising vapor in
the page itself. Double-clicking a local HTML file works without browser
startup flags. Black and white fog use the same contour and timing.

The exact removed paths and their original hashes are in
build-tools/RetiredAssets-R53.json. The source art and its generation prompts
are in authoring/material-source/r53. Verification is in
docs/design-r53/VERIFICATION.md. This update was not tested in live Skyrim.
