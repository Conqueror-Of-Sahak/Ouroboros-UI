# Shared silver frames and optional dark materials — V13

V13 follows the supplied four-panel reference: thin weathered silver rails, flowing leaf corners, serpent-shaped party ends and a very thin controls footer. One shared frame family sits above seven selectable materials. **The material images are generated dark and displayed unchanged at gain 1.0. There is no runtime brightness reduction, RGB darkening filter or dark overlay.** The silver also retains its authored exposure.

| Choice | Material |
| --- | --- |
| Ash & Silver | Dark charcoal leather, small grain, rubbed patches and pale scratches |
| Broken Umber | Cracked black-brown leather with irregular exposed brown wear |
| Carved Walnut — default | Warm dark brown leather with scuffs and worn raised texture |
| Moss Emerald | Dark emerald leather with small grain and uneven wear |
| Storm Slate | Dark slate-blue leather with mottling and pale scuffs |
| Ember Codex | Distressed dark brown leather with ochre rubbed patches |
| Dusk Parchment | Dark weathered ochre parchment with stains and worn surface marks |

The shared book frames stay silver in both finish editions. The existing Silver/Crimson setting continues to control its separate equipment, character-arch, portrait and other finish assets. Player HUD and the five rarity-tooltip designs remain unchanged.

**V13.1 preview note:** The direct-disk browser startup repair preserves these same V13 materials and frames. See `Preview-Direct-Disk-Repair.md` for the small update and `Preview-Direct-Disk-QA.json` for the normal-security browser checks.

## Selection

Use **Book background** in the offline preview, or **10 - Book background** in the FOMOD installer. Carved Walnut remains the default. Native selection is stored in `Data/SKSE/Plugins/OuroborosBookCovers.ini`:

```ini
[BookCovers]
Theme=carved-walnut
```

The other values are `ash-silver`, `broken-umber`, `moss-emerald`, `storm-slate`, `ember-codex` and `dusk-parchment`. All seven materials are installed. Change the INI and restart Skyrim to select another without reinstalling its images. Unknown values fall back to Carved Walnut. Background transparency is an independent existing setting.

The upper-tab material retains its separately requested **80% opacity** and fade at all four actual material edges. This opacity/fade does not darken the silver frame, labels or page indicators.

## Fitting and render ownership

The large frame uses complete upper and lower corner ornaments at approved uniform scales. The lower corners fit within the narrow space beside the final inventory row. Thin continuous metal profiles join the corners; ornament is neither tiled nor stretched. Upper, party, footer and fixed compact roles use complete authored pieces from the shared alpha-only binding sheet.

Magic uses a symmetric 0.70 multiplier for its two upper corner ornaments. This preserves each complete ornament while clearing the existing spell illustration; the image, text, panel bounds and lower corners retain their established sizes and positions. Other menus keep their usual upper-corner scale.

Each selected material is sampled once at a consistent physical grain density. It is clipped inside the matching frame silhouette, beneath the inner rails, while exterior curls and serpent gaps stay transparent. Materials contain no baked frame, so a second border cannot return when the theme changes.

The new shared frame replaces the old active main/book, upper, party, footer and relevant dynamic-panel frame owners. The old main rim is not layered over it. Original controller, rim and backdrop SWF files remain byte-identical for their existing dependencies. In the Journal, only the old edging art child is hidden; the shared frame uses the same live holder and registration. Loading replaces the visual contents of the original frame owner, preserving the controller's existing alpha and reveal-mask driver. Variable text panels use complete proportional corners and continuous rails around their live content.

The accepted inventory layout is retained: 17 columns by 15 rows, unchanged cell and portrait sizes, the earlier grid offset of 10 reference pixels and party offset of 60. Quest, statistics, equipment and character-arch positions stay fixed. The enclosing inner inventory-grid frame remains disabled. Item-cell lines, sockets, character arch, world opening and internal controls remain separate.

Storm Slate and Ember Codex retain their optional emblem crops. Their previous binding atlases remain solely for those bounded crops; their old frames are not exposed as background options. The emblem's existing treatment is separate from the generated-dark material.

## Source and runtime files

| File | Purpose |
| --- | --- |
| `SKSE/Plugins/GridInventory_ink/book-covers/<id>-material.png` | Full-resolution, already-dark borderless material |
| `SKSE/Plugins/GridInventory_ink/book-covers/frame-silver-wide.png` | Shared complete corner source for the large frame |
| `SKSE/Plugins/GridInventory_ink/book-covers/frame-silver-bindings.png` | Shared upper, party, footer and compact alpha-only frames |
| `Interface/Ouroboros/book-covers/<id>.swf` | Selected material library; optional crest export only where declared |
| `Interface/Ouroboros/book-covers/shared-silver-frame.swf` | Shared frame library, independently loaded at authored exposure |
| `PrismaUI/views/OuroborosDialogue/book-cover-data.js` | Exact private speech catalogue |
| `PrismaUI/views/OuroborosDialogue/assets/book-covers/<id>-material.png` | Byte-identical materials in PrismaUI's resource scope |
| `PrismaUI/views/OuroborosDialogue/assets/book-covers/frame-silver-bindings.png` | Byte-identical shared speech frame source |

The authoritative geometry, source rectangles, clips, dimensions and hashes are in `authoring/book-cover-variants.json`, version 3. `authoring/book-covers-generation-v13.json` records the actual image-generation prompts and source filenames. The unchanged supplied frame reference is included as `authoring/book-cover-v13-reference.png`.

Rebuild the native geometry header, material/frame libraries and passive wrappers with:

```text
python authoring/build_book_cover_backgrounds.py --mtasc /path/to/mtasc --std /path/to/mtasc/std
```

`--metadata-only` validates the catalogue and regenerates native/AS2 geometry without compiling movies. `--tooltips-only` remains separate. The builder never edits source image pixels or rebuilds the protected original controllers.

The cumulative updater removes the 19 superseded V12 background files: seven canonical wides, five unused binding atlases and seven private speech wides. It also retains all earlier deletion entries. The two optional crest sources, unrelated illustration assets and locked HUD dependencies remain available.

## Verification status

Final V13 visual review passed for 28 inventory captures, 48 menu captures and 51 native-pixel frame details. Refreshed rarity evidence covers 14 browser cases and three full-scene views; the five designs remain unchanged. Every capture run preserved its final source/art input hashes. Fourteen focused native/source checks, eleven passive Scaleform tests and all 40,320 installer option combinations passed. Seven material libraries, one shared-frame library and five passive wrapper kinds are compiled and staged. The 379 protected Player HUD files, 12 original controller/rim/backdrop SWFs, 2,451 other existing PNGs and eight protected rarity artwork/catalogue/header files match immutable V12.

This is editable source, offline preview and compiled passive Scaleform artwork. No new Windows DLL build or actual Skyrim session has been performed. Run the complete source's `RUN-ME.bat` on Windows to build the in-game package; the portable tests and screenshots do not establish that runtime validation.
