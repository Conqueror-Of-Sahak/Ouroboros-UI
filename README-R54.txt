Ouroboros UI R54 | Shared pause-menu cover
Skyrim AE 1.6.1170 | 0.62.54.0 | Update for R53

Install this ZIP as a mod after R53. Ultra Silver, Silver and Crimson use the
same journal_panel.swf. This update has no material selection step or DLL
build step.

System, Journal and General Stats now use the previously approved Journal
book cover. Every RGB channel in the printed artwork is 20% of its R53 value,
rounded to the closest 8-bit level. The foreground keeps the existing frame,
type, selections and prompts. The same cover stays painted as the tabs change.

For the HTML preview, merge the included Ouroboros_UI_Fix62_Full_Source
folder into the R53 source and open PC-Preview/START.html. Its three
material previews use PC-Preview/art-r54/pause-cover.png. The game movie
embeds the same pixels. The original undimmed JPEG remains an authoring input.

To clear the retired General Stats preview and its old controller from your
merged source, run the existing APPLY-R53-CLEANUP.bat. It now recognizes
R53 and R54 cleanup lists and skips modified or linked files. Full source
builds run the same cleanup.

Rebuild this background with python authoring/build_pause_r54.py from the
project folder. Regenerate preview entry points with
python authoring/build_preview_r53.py. Verification is in
docs/design-r54/VERIFICATION.md.
