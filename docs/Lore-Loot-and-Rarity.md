# Ouroboros R60 · 2K lore loot and rarity

## Installing and building

Open `PC-Preview/START.html` for the offline Silver and Crimson previews. Each character has a sample spellbook, covering all five schools.

Run `RUN-ME.bat` on Windows to build the updated native plug-ins and complete FOMOD. The inventory-only update builder also includes the new loot profile.

**Grid Inventory remains required. DiabloRim is not required.** Ouroboros supplies its matching Grid Inventory DLL; keep that DLL as the winning file. Do not overwrite it with Grid Inventory D2.

Ouroboros now reads the actual enchantment on each item and supplies rarity frames itself. It does not add random enchantments or need an external rarity provider. Unenchanted items are Common. Tempering, price and armor material do not create magical rarity.

If you choose to keep DiabloRim, FOMOD detects `SKSE/Plugins/DiabloInSkyrim.dll` and recommends an optional restrained profile. The profile lives only under `options/compat-diablorim`; the mandatory runtime has no DiabloLoot configuration. Disable additional `DiabloLoot_affixes_*.csv` packs if using that profile. Existing saved rolls keep their effects.

## Item names

Use the game's own base item name. Rarity, tempering and enchantments belong on separate detail lines. The optional generated-loot profile has empty prefixes and suffixes.

For legacy generated display names, the UI recognizes a prefix + exact base-name + “of” suffix + known tier envelope and displays the base name instead. This is presentation only; it does not rename records or write to saves. Other names, quest aliases, named artifacts and ordinary player names are retained. An intentionally player-written name identical to that old generated pattern cannot be distinguished from a generated one.

| Legacy generated label | Displayed name |
|---|---|
| Antivenom Steel Plate Armor of Triumph (Exquisite) | Steel Plate Armor |
| Unwarding Ebony Greatsword of Depletion (Epic) | Ebony Greatsword |
| Cleaving Steel Horned Helmet of Nullification (Fine) | Steel Horned Helmet |
| Dawnbreaker | Dawnbreaker |

The offline sample catalogue also uses shorter names such as Steel Plate Armor, Steel Greatsword and Red Cape. These are preview fixtures; the game uses the actual record and instance names.

## Rarity at rest

Every occupied item displays its rarity before selection. Selection adds a separate pale inset edge and a restrained background tint, leaving the tier color intact. Gold has the most detailed engraving.

| Tier | Enchantment points | Metal | Corner design |
|---|---:|---|---|
| Common | 0 | Metallic white | Plain edge and short bevel |
| Uncommon | 1–3 | Metallic light green | Single diagonal cut |
| Rare | 4–6 | Metallic light blue | Stepped shoulders |
| Exquisite | 7–9 | Metallic light purple | Angled interlaced cuts |
| Gold | 10–12 | Metallic gold | Engraved knot and nested facets |

Each distinct visible magic effect contributes 1–3 points, with a maximum of four effects and twelve points. The five restrained effect families below use the explicit thresholds in `OuroborosRarityRules.h`; other canonical or modded effects contribute one point each. Hidden marker effects do not count. Base enchantments take precedence over instance marker enchantments, matching the item card. This is a simple presentation score, not a claim about canonical artifact power. Named artifacts keep their actual effects and names.

No effect is invented to make an item reach a higher tier. Four strong supported properties are needed to reach Gold. The preview has authored example items for all five bands, independent of which mods are installed.

## Frame and storage geometry

At-rest rarity strokes are 1.15 screen pixels; the selected inner edge is 1.8 pixels. Frames are inset and clipped to occupied shapes, including concave shapes. They never draw an exterior glow over adjoining cells. Equipment rims are subdued to 72% opacity and use fixed category envelopes in empty and occupied states. Models are contained inside those envelopes. There is one ring socket and one cape socket.

The bag uses 16 columns and 17 rows. All 272 cells are usable. A new game starts with nine complete open rows (144 cells) and eight complete locked rows (128 cells), with no masked tail. The existing progression still adds four cells per Stamina investment, reaching the full board after 32 investments. Quest items and keys retain fifty cells each, arranged in two 10×5 trays below the bag. Tooltips open beside the bag so they do not obscure neighboring tiles.

All existing raster artwork remains at 2K or below. No artwork was stretched to implement this layout.

## Spellbook binding

A spellbook retains its outer rarity frame and adds a second ultra-thin inner binding in its school color. The tooltip names both. The native classification reads the spell actually taught by the book.

| School | Binding metal | Preview spell |
|---|---|---|
| Alteration | Verdigris teal | Oakflesh |
| Conjuration | Indigo violet | Bound Sword |
| Destruction | Burnished copper | Flames |
| Illusion | Pale cyan | Clairvoyance |
| Restoration | Warm brass | Healing |

Ordinary books and school-less custom spells receive the usual outer rarity frame.

## Optional DiabloRim profile: restricted generated effects

These are custom low-power balance values using Skyrim's existing magic effects. The game establishes the effects and their equipment roles. The chosen magnitudes, rarity scores and four-property ceiling belong to this profile.

| Effect | New magnitudes | Eligible equipment |
|---|---|---|
| Destruction spell-cost reduction | 2%, 3%, 4% | Head, body, ring, amulet |
| Light Armor skill | +2–3, +4–5, +6–8 | Ring, amulet |
| Stamina | +2–3, +4–5, +6–8 | Body, boots, ring, amulet |
| Resist Magic | 1%, 2%, 3% | Shield, ring, amulet |
| Fire damage | 1, 2, 3 damage per hit | One-handed weapons, two-handed weapons, bows |

Tier II rows require item level 16 and Tier III rows require item level 32. Scoring and magnitude are separate. The weakest stamina and resistance rolls cost two points to keep green-tier items to one or two properties.

Weapon enchantments consume charges. The profile disables weapon-held passive skill buffs and random modifications to direct quest rewards. The random pool excludes absorption, paralysis, fear, banishment, regeneration, immunities, muffle, arbitrary speed multipliers and area effects. Container quantity multiplication and rarity price multiplication are disabled.

The effect named Fortify Destruction in Skyrim reduces spell cost. Its displayed text here therefore says “2% lower Destruction cost”. Light Armor uses actual skill points.

[Skyrim's standard enchantments](https://primagames.com/eguides/elder-scrolls-v-skyrim-special-edition-eguide/Training/inventory/crafting-enchantments)
[Fortify Destruction effect](https://nukesdragons.com/skyrim/db/enchantments/ench-armor-fortify-destruction-base)

## Armor traditions and named items

*Light Armor Forging* describes Elven armor through its materials and light construction. Ordinary Elven boots also have a stamina-enchanted variant in Skyrim. That supports using the small boot-stamina effect for an enchanted mobility-themed piece. The profile does not add movement speed simply because an item is Elven.

Faction membership alone is insufficient evidence for blanket magical protection. The Shield of Solitude is a specific canonical example combining magic resistance and blocking. Its distinctive quest identity and authored enchantment remain part of the game. The ordinary random shield pool has only the small Resist Magic effect above.

The in-game *Catalogue of Weapon Enchantments* includes absorption among known enchantments. Its removal from random rolls here follows the user's requested restrained power level. It is not a claim that the effect contradicts Elder Scrolls lore.

[Light Armor Forging, in-game book](https://skyrim.fandom.com/wiki/Light_Armor_Forging)
[Elven boots and enchanted variants](https://skyrim.fandom.com/wiki/Elven_Boots)
[Shield of Solitude, official guide](https://primagames.com/eguides/elder-scrolls-v-skyrim-special-edition-eguide/appendices/appendix-v-unique-armor-and-items)
[Catalogue of Weapon Enchantments, in-game book](https://skyrim.fandom.com/wiki/Catalogue_of_Weapon_Enchantments)

## Existing loot and saves

The standalone installation retains the existing restriction of future generic loot. The optional DiabloRim profile is an additional path only if that mod remains installed.

1. If installed and selected, DiabloRim reads the optional CSV for new generated rolls. Without it, Ouroboros does not generate random affixes.
2. Ouroboros checks the official game masters for ordinary generic pre-enchanted equipment. When a generic variant exceeds the profile and has a verified plain counterpart, references to it in leveled lists are redirected to that counterpart. The plain counterpart remains plain in standalone mode; it can receive restricted rolls only with the optional loot engine.

The second step operates on individual list entries in memory. It preserves their level, count and chance data, and retains other list entries and mod additions. Identification uses the original master records, template links and equipment identity. Scripted or named quest records are outside the generic matching rule.

The game log reports redirected entries, matched variants and unmatched counterparts. Unknown custom gear and unmatched variants require a mod-specific patch. Additional external loot mods can introduce their own effects.

Already generated gear in existing saves keeps its saved enchantments. Updating a CSV does not reroll a saved item. Stored inventories in visited cells may contain earlier loot. These limits also apply to DiabloRim's co-save.

## Source and checks

The editable implementation is in the following files.

- `native/GridInventory/src/ui/OuroborosLootFrames.h` contains the shared geometric rules and palette.
- `native/GridInventory/src/ui/OuroborosItemFrame.h` connects those rules to actual items and taught spells.
- `native/GridInventory/src/game/OuroborosGenericGear.h` reads canonical generic equipment records.
- `native/GridInventory/src/game/OuroborosGenericLoot.cpp` redirects eligible future random loot.
- `PC-Preview/loot-frames.js` contains the matching preview renderer and explicitly authored sample rolls.
- `installer/options/compat-diablorim/SKSE/Plugins/DiabloLoot_affixes.csv` contains the optional roll whitelist, without name prefixes or suffixes.
- `tests/lore-loot.test.cjs` checks all point/slot combinations and parity between preview and native designs.
- `native/GridInventory/tests/OuroborosLootTests.cpp` tests binary record parsing and frame containment across all 511 nonempty 3×3 masks.

The offline Silver and Crimson entry points are checked at 2560 × 1440. Tests cover always-visible rarity, distinct selection, five schools, fixed equipment envelopes, companion switching, compact messages and complete starting rows. See `docs/Readability-Standalone-QA.json` for this update’s recorded results.

The Linux test environment runs the portable native checks and offline previews. Windows DLL compilation, the Direct3D shader test and live Skyrim behavior require the Windows builder and game.
