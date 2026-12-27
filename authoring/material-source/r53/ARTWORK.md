# R53 materials

Five original textures were produced with the built-in image generator. `prompts.json` records the exact prompt per material and the main-menu reference used. All five PNGs in this directory are build inputs.

| Master | Where it appears |
| --- | --- |
| `inventory.png` | Hammered iron and leather inside the existing four-piece character surround and its matching art-chooser swatch. |
| `magic.png` | Etched slate around the painted school glyphs. The original school artwork sits on top at its original coordinates. |
| `journal.png` | The R53 Journal/System art and the source for the shared R54 pause-menu cover. |
| `ledger.png` | R53 General Stats source master. R54 uses the shared Journal cover on this page. |
| `loading.png` | The brightness-response map that reveals the carved leather under the live Loading reflections. |

The loose art paths are the ones already loaded by the R52 plugin. R54 embeds the shared darkened Journal cover in `journal_panel.swf`. The Loading movie replaces just the bitmap owned by its Loading receiver. No geometry, reel frames, ActionScript controllers or material tints in that movie are altered.

From the project folder, `python authoring/build_art_r53.py PATH_TO_MTASC PATH_TO_MTASC_STD` rebuilds the game textures and movies. `python authoring/build_preview_r53.py` binds the desktop art and embeds the local-file-safe fog. The sources of the original emblem artwork and the R52 reference sheet remain in their earlier authoring directories.
