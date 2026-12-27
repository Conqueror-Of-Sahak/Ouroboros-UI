# Ouroboros R60 — cumulative 2K inventory update

Apply this single update to the complete R60 2K Lore Loot source kit, including copies with any earlier Cumulative Inventory update. It includes all changes from the preceding update.

## V13.1 direct-disk preview repair

This cumulative update includes the correction for V13 preview startup failing with a canvas SecurityError when its HTML is opened directly from disk. It preserves the finished V13 artwork and native code. Existing V13 users can apply the smaller `Ouroboros_V13_1_Direct_Disk_Preview_Repair.zip` instead; see `docs/Preview-Direct-Disk-Repair.md`.

## Apply

1. Extract the whole ZIP into a normal folder.
2. Run APPLY-UPDATE.bat and select the complete source folder containing RUN-ME.bat.
3. Open either updated PC-Preview HTML for Silver or Crimson. Run RUN-ME.bat on Windows to rebuild the in-game package.

The updater checks payload and base artwork, backs up replaced files, and verifies the final source hashes. Keep PC-Preview beside runtime and installer. This is a cumulative source update, not a complete base kit or a compiled DLL replacement.

## Shared silver frames and generated-dark materials — V13

The new frame family follows the supplied four-panel reference: thin bright weathered silver rails, flowing leaf corners, serpent party ends and a thin footer. It replaces the active old main/book, upper, party, footer and relevant dynamic-panel frames. The old main rim is not stacked over the new design. Original controller/rim/backdrop binaries stay byte-identical; passive wrappers replace only their visual ownership.

All seven optional materials remain: Ash & Silver, Broken Umber, Carved Walnut (default), Moss Emerald, Storm Slate, Ember Codex and Dusk Parchment. They are full-resolution borderless materials with their scratches, grain, cracking, stains and irregular wear intact. **They are generated dark and displayed unchanged at gain 1.0, with no runtime brightness filter, RGB darkening or dark overlay.** The shared silver frame also stays at authored exposure. The upper material alone retains its requested 80% opacity and four-edge fade.

The large frame uses complete corners at approved uniform scales, with continuous thin metal profiles between them. Magic alone applies a symmetric 0.70 multiplier to its two upper corners to clear the unchanged spell illustration. Short surfaces use their complete dedicated shapes. No repeated ornament or stretched corner is introduced. Material clips follow the frame interiors without filling exterior curls or serpent gaps. The accepted V12 grid, party and foreground geometry is retained.

Choose **Book background** in the offline preview or the installer's **10 - Book background** step. The installed setting is `SKSE/Plugins/OuroborosBookCovers.ini`, `[BookCovers]`, `Theme=carved-walnut`; all seven styles are installed. The shared book frame stays silver in both finish editions, while their existing equipment, arch, portraits and other finish assets remain separate.

Player HUD, character arch, equipment, portraits and all five rarity-tooltip designs are unchanged. The v3 catalogue records the exact material/frame assets, clips and dimensions; generation provenance and the supplied reference are included beside it. Storm Slate/Ember optional crest crops remain, without restoring their former frame designs.

### If you downloaded the complete source instead

The seven `Ouroboros_R60_2K_V13_1_Full_Source_Part_01_of_07.zip` through `Part_07_of_07.zip` files are ordinary ZIPs containing different portions of one complete project. Download and extract **all seven into the same destination**, merging their `Ouroboros_R60_2K_Full_Source` folders. Do not create a separate project folder for each part. The result already includes V13.1: no older base kit or APPLY-UPDATE step is needed. Open `PC-Preview/START.html` or either finish HTML to preview, then run `RUN-ME.bat` on Windows to build `dist/Ouroboros_UI_PC_FOMOD.zip` for your mod manager.

## Distinct inventory rarity tooltips

Common, Uncommon, Rare, Exquisite and Gold now have separate original tooltip ornament: a small iron braid ring, greenstone loops, sapphire raven wings, amethyst serpents and an antique-gold solar/raven medallion. Each tier changes the metalwork and crest as well as its accent color. The actual native rarity bands remain 0, 1–3, 4–6, 7–9 and 10–12.

The complete header and footer are fitted proportionally at the tooltip width. Fine straight metal rails join them around variable content, while one sharp portrait leather image supplies the body without repetition or height-based enlargement. Safe title insets keep names clear of the artwork at their normal size. Tooltip material and ornament stay at their authored exposure of 1.0 to avoid a brightness seam. These existing designs remain unchanged in V13.

The six tooltip images, exact whole-piece crops, safe text insets and provenance are recorded in `authoring/rarity-tooltip-variants.json` and described in `docs/Rarity-Tooltip-Art.md`. Final assembled checks passed for every tier, long names/descriptions, scrolling, viewport edges and the joins between artwork and body. All 14 browser cases retained readable type at the native menu scale; the exceptional overlong-title fallback preserves the complete title in the scrolling content.

## Completed party and upper-tab update — 5 November 2026

- The upper navigation is now text-only: the selected menu name, its two neighbors and the existing seven page indicators. The tab icons and their reserved header space are removed.
- Menu labels sit in the former icon band. LB/RB still changes menus; LT/RT still selects party members and wraps across the full roster.
- The party update raised the inventory's upper housing by 60 reference pixels, creating room for the enlarged portraits. The v12 outer cover adds ornament clearance, and the party band, arrows and hitboxes move together 60 reference pixels right.
- Party portraits are 1.875 times their previous width and height (88.5 × 115.5 reference pixels per portrait cell). Names retain a readable 17-pixel size, and long names stay within their caption band.
- The upper selector uses the generated-dark material unchanged at 80% opacity. All four actual material edges fade to transparent, including the corners; silver and foreground labels remain at their own exposure.
- The enclosing inner inventory-panel border is removed entirely. The former saved-style renderer and baked default border remain disabled. Original, Relic and Nordic grid-frame choices cannot bring that rectangle back. Item-cell lines, equipment frames and the character arch remain functional.
- The V13 shared frame follows the actual panel boundary with complete, uniformly scaled ornaments.
- The preview and native source use the same layout. D-pad inventory/quest/keys/equipment navigation and right-stick character rotation remain intact.

## Expanded inventory and full stats

- The earlier expansion added a seventeenth column. The main grid remains 17 columns by 15 rows with the same 46.93-pixel square cells and grid height. In v12 the whole grid moves 10 reference pixels right for frame clearance. New games start with nine fully unlocked rows (153 cells); the full board has 255 cells.
- The six-button category box is removed. The inventory shows all carried categories, with no hidden filter left active.
- Quest Items and Keys move into that freed upper space. They retain their shared 6-column, 3-visible-row tray and 35-pixel square cells with visible lines. Each collection scrolls as D-pad focus reaches additional rows.
- All current stats fit in one card beneath the tray: portrait, name, race, level/XP, Health, Magicka, Stamina, Armor, Damage, Carry Slots, Fire/Frost/Shock/Poison resistances, all three regeneration rates and Gold. No Stats button or overlay is needed. Regeneration labels are shortened to “regen.”; full labels remain in tooltips.
- Party portraits sit above the main grid; selecting a companion updates the card. The character arch and equipment remain visible within the selected book frame.
- D-pad navigation connects inventory cells/items, both tray headings and their cells, and the equipment sockets. Right stick rotates the character. Extra quest/key entries use their existing scrolling tray; no listed stat requires a separate view.

## Item footprints and selection

| Item | 1–10 in a stack | More than 10 |
| --- | --- | --- |
| Ingots | 2 cells (2 × 1) | 4 cells (2 × 2) |
| Ores | 2 cells (2 × 1) | 4 cells (2 × 2) |
| Venison | 2 cells (2 × 1) | 4 cells (2 × 2) |
| Horns | 2 cells vertically (1 × 2) | Same footprint |
| Pelts | At least 4 cells (2 × 2) | Weight/type bands can require more |

The threshold is strictly above ten: a stack of ten still uses two cells. Quantity is counted per actual stack, including split stacks, partner inventories and follower snapshots. Native packing uses the resized footprint; an attempted merge cannot grow over an occupied neighbouring item. Mesh/editor identifiers help identify horns and venison with translated names. Horned helmets keep their armor footprint.

Selected item outlines now follow the grid boundary. The inner selection rectangle and inset selection corner marks are removed from grid items, preserving the item artwork. Equipment retains its fixed sockets. Unselected rarity colours and engravings remain visible, and spell tomes retain their school colour.

The web/offline preview toolbar includes a material/venison quantity control for checking the 10-to-11 boundary. These toolbar controls are outside the game UI.

## Earlier changes included

- Worn player gear leaves the bag; spare copies remain. Equip, swap, unequip and loadout actions repack carried items. Functional inventory-container bags retain their content anchors.
- Centered loading level/XP, including compiled loading/theme SWFs; no item gutters; subdued equipment sockets; 1 × 2 lantern; corrected tome outlines.
- Coin pouches use 4 cells at 800 septims, 6 at 1,500, 9 at 3,000, 12 at 6,000 and 16 at 10,000. Additional gold uses another pouch.
- Native item icons use loaded Skyrim meshes and textures, including installed replacers. The browser uses sample artwork.
- Standalone rarity without a DiabloRim requirement; Grid Inventory remains required. Short item names, compact message choices and inside-only button highlights remain included.

V13 retires 19 obsolete V12 background files: seven canonical wides, five unused binding atlases and seven private speech wides. The two declared optional crest sources remain. Earlier removals of the seven square covers, brown tab, board leather and pause cover stay cumulative. Historical inputs needed by unrelated or locked components remain available.

## Verification and limits

Final V13 visual review passed for 28 inventory captures, 48 menu captures and 51 native-pixel frame details. Refreshed rarity evidence covers 14 browser cases and three full-scene views; the five designs remain unchanged. Every capture run preserved its final source/art input hashes. Fourteen focused native/source checks, eleven passive Scaleform tests and all 40,320 installer option combinations passed. Seven material libraries, one shared-frame library and five passive wrapper kinds are compiled and staged. The 379 protected Player HUD files, 12 original controller/rim/backdrop SWFs, 2,451 other existing PNGs and eight protected rarity artwork/catalogue/header files match immutable V12.

Earlier layout and interaction work remains included: 17 × 15 inventory capacity, equipped/spare item conservation, stack quantities and packing, selected-character stats, party cycling, mouse/menu navigation, D-pad traversal and right-stick character rotation. Historical checks remain in `docs/Party-Upper-Tabs-QA.json`; current background evidence is recorded in `docs/Book-Cover-V13-Visual-QA.json` and linked reports.

The release packager checks CRC and every payload SHA-256, and reconstructs the exact final source from both the original six-part R60 base and immutable V12 update. All unretired previous payload remains cumulative. The separate seven full-source ZIPs contain the final source files exactly once, with the same hashes. Prior V12 release archives remain immutable.

This is source and offline preview with compiled passive Scaleform artwork. No newly compiled Windows DLL is included. Windows DLL compilation, the Windows-only shader test and actual Skyrim validation remain unverified. Run `RUN-ME.bat` from the complete source to build the in-game package.
