# R47 painted menu art

Inventory uses the supplied 1,254 × 1,254 transparent painting of the Flawed Iron Sword. The original, the shipped texture, and the user's reference all have SHA-256 `9d51a6576c5e9f9cef92f7f435b0ba2330c41c1a79de90775fe33a00f6f3d322`.

| Menu | Painting | Source |
| --- | --- | --- |
| Inventory | Bare hand, embroidered cuff, grooved steel blade and riveted bronze hilt | Original approved painting |
| Magic | A pale hand cupping violet fire | Original companion painting |
| Perk Tree | A rooted tree with a braided trunk and a silver-green crown | Original companion painting |
| Map | A ringed hand tracing a parchment map | Original companion painting |
| Journal | A goose quill across a russet leather journal | New painting |
| General Stats | A balanced pair of bronze scales | New painting |
| System | A smith's hammer across an iron cog | New painting |
| Player | A silver dragon biting its tail | New party seal |

The four original PNGs are in `authoring/approved-art-source`. The four new transparent masters and their prompts are in this directory. Each new painting used the supplied sword as its style reference. Journal, General Stats and System also used their previous menu emblem as a subject reference. The palette follows the warm lit steel, aged brass, parchment and soft slate shadows of the sword.

The game and all three desktop materials load the same artwork. Only the selected global menu draws an emblem. Seven round navigation controls follow the tab order. The separate Player seal is drawn in the party selector, with the selected actor's detail portrait beneath it.

The shipped textures are in `runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink`. Rebuild the four new 256-pixel textures with `python authoring/build_painted_icons_r47.py` and ImageMagick. Each export has a transparent margin. The four original game textures use the original PNG bytes.

The individual school sigils inside Magic use the five vanilla-derived R46 paintings. Their source references and texture atlas are documented in `authoring/material-source/r46/ARTWORK.md`.
