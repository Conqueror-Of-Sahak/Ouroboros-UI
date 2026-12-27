Ouroboros UI R61 — Modern ARPG source

The current design uses intact slim silver frames, generated dark leather, a Nordic dragon equipment arch, vertical icon/label/value stats, five rarity tooltip frames and the dialogue NPC portrait. Ash Silver is the default book material. PlayerHUD source and artwork are preserved.

BUILD STATUS
This is source. No R61 native DLL is included, and Skyrim has not been run here. The source-level tests and browser preview are not an in-game validation. Build on Windows before installation.

COMPLETE BUILD
Extract to a fresh non-system-drive folder and run RUN-ME.bat. Visual Studio 2022 C++ Build Tools, Windows SDK, CMake, Git and the pinned dependencies are required. The first build needs internet access. The supported game target is Skyrim AE 1.6.1170.

Successful output:
dist\Ouroboros_UI_R61_Modern_ARPG_FOMOD.zip

EXISTING COMPLETE R60/R61 INSTALLATION
Run BUILD-R61-UPDATE.bat for the overlay build:
dist\Ouroboros_R61_Modern_ARPG_Game_Update.zip

The overlay builds current GridInventory and OuroborosHUD, includes current art/fonts, theme/loading movies and modern dialogue resources, and requires the complete existing base. It does not supply a standalone Dialogue DLL. Older InventoryR55–InventoryR60 switches remain compatibility aliases. InventoryUpdateOnly is the older stats-only mode, not the complete R61 update.

PREVIEW
Open PC-Preview\START.html from the intact source folder. Native item NIF rendering requires Skyrim. The offline preview labels unavailable native model providers instead of showing a fake live model.

GAMEPAD
D-pad navigates; A equips/uses; X moves; Y favourites; View opens Item Actions; LT/RT changes party member; LB/RB changes menu; right stick rotates the character; R3 poses; L3 undresses; B closes the current layer. In Full Details, D-pad up/down scrolls and left/right chooses the comparison card. Keyboard remains optional.

DETAILS
README.md describes the current design, staging and build provenance. authoring/NATIVE_TOOLTIP_IMPLEMENTATION_REVIEW.md lists exact source changes, test commands and remaining Windows/in-game gates. The normal build consumes supplied R61 art. Do not run legacy art/HTML generators as a build step.
