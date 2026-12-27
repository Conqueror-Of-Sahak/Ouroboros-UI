# R46 menu art

The five magic-school emblems take their identifying motifs from the school sigils on the covers of the original Skyrim spell tomes. The new transparent paintings give those motifs an engraved Elven silver finish. The art sources and recorded prompts are in the schools directory.

| School | Reference motif | Atlas cell, zero-based column and row |
| --- | --- | --- |
| Alteration | Branching, rooted tree | 1, 0 |
| Conjuration | Daedric Oht | 2, 0 |
| Destruction | Hand in flame | 0, 0 |
| Illusion | Three revolving loops | 0, 1 |
| Restoration | Bird in flight | 1, 1 |

The remaining cells hold Shouts at 2,1, Powers at 0,2, Active Effects at 1,2 and All at 2,2. The last is an original silver waystar. Shouts, Powers and Active Effects use the existing painted utility emblems. The production atlas measures 768 × 768. Each 256 × 256 cell has a padded and uniformly scaled transparent icon.

## References

The Skyrim Special Edition guide identifies the cover sigils as the schools' marks. The Elder Scrolls Wiki displays the five named tomes and identifies the Oht and hand in flame.

- [Skyrim Special Edition Guide, Books, Prima Games](https://primagames.com/eguides/elder-scrolls-v-skyrim-special-edition-eguide/Training/training-part-3-adventuring-across-skyrim/books)
- [Spell Tomes (Skyrim), named cover gallery](https://elderscrolls.fandom.com/wiki/Spell_Tomes_(Skyrim))
- [Five in-game tome covers, visual reference](https://staticdelivery.nexusmods.com/mods/110/images/55812-2-1405005349.png)

## Pause trim

The three journal source crops come from the approved Weathered Silver Skyrim Journal Interface image, 1672 × 941. Their source rectangles are (12,16)–(93,97), (350,16)–(452,38) and (12,305)–(34,395). The builder separates the metal from the dark backing and packs the trim into the existing uniformly tiled Scaleform UV layout. The title ornaments in the actual game are the original per-quest timeline art.

Run `python authoring/build_menu_art_r46.py` from the project root to regenerate the shared atlas, native Pause movies and their browser masters. The script requires Python, Pillow and NumPy. The uncompressed editable AS2 loader source is in `authoring/theme/OuroborosThemeAssets.as`. Its AVM1 assembly equivalent and branch relocation are in `authoring/pause_selection_loader_r46.py`.
