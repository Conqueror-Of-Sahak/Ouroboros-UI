# Ouroboros UI R70 — Screenshot Repair Candidate

Complete editable source recovered from R68.1, with repairs for the 15 supplied screenshots. The incomplete R69 archive was not used. The existing source-folder name is retained for build-script compatibility. Silver and Crimson remain the two active material choices, at the established 2K target.

## Open and build

1. Extract the complete archive into a fresh folder on F:. Earlier source archives or patches are not needed.
2. For the sample preview, open `PC-Preview/START.html` and select Silver or Crimson. The world backdrop is the default; the grey inspection toggle remains available.
3. Run `RUN-ME.bat` on Windows to build the native plugins and package the mod. Install the resulting `dist/Ouroboros_UI_R70_Screenshot_Repair_Candidate_FOMOD.zip` in MO2.

This is source, not an installable precompiled mod. The affected Scaleform menu adapters and passive artwork movies have been compiled and included. The three Windows DLLs and game-extracted font outputs are produced by the existing Windows build workflow.

## Screenshot repairs

| Screenshot | Change |
|---|---|
| 01 — Inventory tooltip | Removed redundant placeholder/type text and collapsed unused reading bands. Real effects, descriptions, live item-model ownership and comparison information remain. Original rarity-frame corners retain their scale. |
| 02 — New Game | Confirmation choices fit inside their frame. |
| 03 — Loading | Reduced oversized text/panels and fitted their artwork and controls. |
| 04 — Loading clipping | Long location names fit their plaque without a horizontal scrollbar; multiline lore headings have room. |
| 05 — Confirmation | Message and Yes/No sizes follow a consistent hierarchy. |
| 06 — Dialogue | Smaller subtitle/response text, matching leather response material, and the existing device-aware Exit prompt beside responses. |
| 07 — General Stats | Retired obsolete upper-corner/frame fragments beneath the current rim. |
| 08 — System corners | Removed the overlapping old corner fragments without replacing the current artwork. |
| 09 — Journal frame | Removed obsolete upper/side layers while retaining the current frame and inner panels. |
| 10 — System text | Fitted category labels, reduced save-row type and suppressed horizontal overflow. |
| 11 — Journal objectives | Smaller text, removed repeated decorative emblems, retained tracked-state indicators and one footer-control row. |
| 12 — Quest HUD | Matched readable serif typography and restrained decoration; quest tracking/data remain owned by the original controllers. |
| 13 — Compass | Slim continuous existing vine artwork, clearer direction text and preserved marker/heading behavior. |
| 14 — Book mismatch | The pictured old book surface belongs to the intro. It now uses the current main-menu artwork and title treatment. This does not replace Skyrim's reading BookMenu. |
| 15 — Main Load | Used the available height for six save rows, with a matching track and contained scrollbar. |

## Water and light

Re-enabled the surviving original 20-second, 96-frame reflected-water animation. Animation frames, field samples, clock, phases and tint data are preserved. Light receivers were fitted to the current sculpted Main/Intro/Loading artwork so obsolete frame outlines do not reappear. This preserves the surviving animation data; byte identity to an unseen historical R60 archive is not claimed.

## Verification boundary

Portable C++ behavior/layout tests, actual ActionScript method tests under display-list mocks, JavaScript checks, artwork-mask checks and menu compilation were performed. The current checks and hashes are in `docs/qa-r70/`, and the changed-file inventory is in `R70-REPAIR-MANIFEST.json`.

Browser rendering was blocked in this environment. The full Windows build, Skyrim rendering, live controller/device transitions, mod-list compatibility and performance in your game have not been verified. Treat this as a source repair candidate for review, not an in-game-certified release. The HTML preview contains sample data and cannot prove native rendering or input behavior.

Historical R64–R68 reports remain for provenance. Their old version assertions, locked-HUD assumptions and prior results are not current R70 verification. Existing unrelated implementation gaps documented in the source manifest remain outside this repair.
