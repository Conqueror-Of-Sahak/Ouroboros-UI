# R60 · 2K readability and standalone rarity update

This source update applies to the R60 2K Lore Loot full source kit. This cumulative edition also applies over the previous Standalone Update. It contains every changed source, installer and preview file, plus recompiled theme SWFs. It is not a prebuilt Windows DLL release.

## Changes

- Current cell enlargement: +15.67% for main/companion cells and +25% for Quest Items/Keys cells, with adjoining item frames and one fewer locked row. Only the special trays receive clearer grid lines. See `Inventory-Cell-Readability.md` for the reflow, dimensions, and build instructions.
- Wider bag layout inside the existing frame; quest/key trays below. The 16 × 16 grid has 144 starting slots (nine complete rows) and 112 locked slots (seven complete rows). All 256 positions are usable; there is no blank tail. Physical item footprints are retained.
- Fixed, subdued equipment sockets. Items stay inside their frames; one ring and a cape remain.
- Readable rarity colors at rest and a distinct selected edge. Gold keeps its fancier engraving.
- Compact ornate confirmations, whole-button mouse hit areas and D-pad focus, without control prompts. Hover/selection highlights are inset inside each button; the metal rim stays at fixed brightness. Native button callbacks remain authoritative.
- Short item labels; no stacked generated affix names. Named artifacts and ordinary player names are retained.
- Standalone enchantment-based rarity; DiabloRim is optional. Grid Inventory remains required.

## Compatibility and detection

FOMOD checks installed DLL paths. Active and Inactive both count as present, because mod managers do not all classify non-ESP files the same way. A missing required Grid Inventory DLL blocks installation. Install/enable Grid Inventory first. Optional detections show installed providers and never become hard requirements. A manager can only detect files it can see: enable the relevant mods before rerunning the installer.

The game integration checks loaded providers independently of installer detection, so later load-order changes are respected. No third-party DLLs are bundled in this update.

| Mod supplied | Implementation | Limits |
|---|---|---|
| Description Framework 3.0.0 | Optional revision-1 API; copies live descriptions and refreshes snapshots within 250 ms; used for items and magic | Native text only; older providers use static `_DESC.ini` fallback without live Papyrus changes |
| LoreBox 1.0.8 | Actual translation lookup for `LoreBox_` keywords, including magic-effect keywords for spells/shouts | Text only; embedded SWF images, rich formatting and LoreBox’s separate window settings are not reproduced |
| Inventory Interface Information Injector 1.1.1 | Detected; no I4 files overwritten; keeps its Scaleform behavior | Native 3D tiles do not import I4’s SWF icon replacements |
| DiabloRim | Optional restrained profile selected only by the user; detected when its DLL exists | Saved enchantments are not rerolled; additional affix packs can reintroduce stronger effects |

These are implemented integration paths checked against supplied files and upstream code, not a claim of a live Skyrim compatibility test. The portable native logic, AS2 logic, compiled SWFs, installer and offline previews are checked here. Windows compilation and in-game verification remain required.

## Apply and build

Extract this update ZIP. Run `APPLY-UPDATE.bat` and choose the existing R60 2K full source folder (the folder containing `RUN-ME.bat`). The updater backs up every changed/replaced file, verifies checksums, and removes the two old mandatory DiabloLoot config files from the source runtime. It leaves game saves and installed mods alone.

Open the existing `PC-Preview/START.html` after applying. Keep the entire source directory structure together. Run `RUN-ME.bat` on Windows to build the native DLLs and complete installer. For an existing game installation, replace its previous Ouroboros mod package; do not stack multiple old Ouroboros releases. Remove DiabloRim itself only if you choose to stop using its loot engine. This updater does not remove mods or effects from saves.

The source remains 2K only. No 4K artwork or new prerequisite has been added.

## Primary implementation references

- Description Framework API and lifetime fix: https://github.com/Nightfallstorm/DescriptionFramework/tree/main/src/api and https://github.com/Nightfallstorm/DescriptionFramework/blob/main/src/main.cpp
- LoreBox keyword and effect-keyword contract: https://github.com/shazdeh/LoreBox/blob/main/Fla/LoreBox.as
- I4 entry processing and icon contract: https://github.com/Exit-9B/InventoryInjector
- Skyrim message-box button callbacks: https://github.com/Mardoxx/skyrimui/blob/master/src/messagebox/MessageBox.as
- FOMOD file-state detection: https://github.com/wrye-bash/wrye-bash/wiki/%5Bdev%5D-Fomod-for-Devs
