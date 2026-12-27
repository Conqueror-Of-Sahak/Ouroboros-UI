# Ouroboros UI — R67.1 Magic & Build Repair (source overlay)

**This changes real source files. It is NOT an image-generation preview.**

## Installation

You already have the complete R64 source and previously applied R67. Extract this ZIP **into the same source root next to `RUN-ME.bat`**, replacing matching files. The ZIP is cumulative from R64: if the R67 overlay wasn't applied, it contains those changes too. Do not extract into `runtime/`, `installer/`, or your Skyrim `Data/` folder. Run `RUN-ME.bat` from the source root, then install the generated `dist/Ouroboros_UI_R67_Magic_Tooltip_Usability_FOMOD.zip` through MO2.

## What was fixed

- The startup error `Unexpected R43 retirement path: [all eight paths]`: Windows PowerShell can return the JSON retirement array as a nested object. The retirement script now expands the list into individual validated strings, validates **all** paths before moving anything, and remains idempotent. Files found at those obsolete paths are backed up rather than deleted.
- The **hidden second layer** of spell icons: R67 had removed explicit icons from the spell list, but the R63 image-fidelity renderer was still pulling old spell icons and literal captions from the original `03_Magic` PNG. This release masks those historic list cells in the browser code and renders **all** spell names and magicka values as live text. Native code continues to use actual Skyrim records.
- A restrained type scale: standard list text 22 source units; costs 22; native list text 23; labels 17; detail values 22; headings 27–28. A selected detail title never uses an ellipsis. Mod-added titles resize/wrap inside their allocated slots.
- Both Silver and Crimson offline preview HTML files now contain the updated code and keep the locked HUD payload unchanged.

The Skyrim spell 3D preview, original school emblems, navigation, rarity tooltip artwork, and previous R66-R/R67 changes remain. The original `03_Magic` scene PNG has NOT been modified.

## Verification and limits

- All R64 source files are retained. The protected player HUD subtrees have no source changes.
- Native engine-free geometry/magic and tooltip tests passed; updated portable checks and JavaScript syntax tests pass.
- The full offline preview cannot be navigated in the available Chromium environment (`ERR_BLOCKED_BY_ADMINISTRATOR`); visual acceptance in the actual game remains open.
- A final Windows SKSE/D3D DLL compile and an in-game Skyrim run are **not** available here. This patch addresses the specific observed PowerShell startup crash, but subsequent Windows build failures, if any, require their own logs.
- The current build scripts and installer intentionally retain the **R67** version and ZIP filename for maximum compatibility. `R67.1` is the source hotfix label, not a new plugin binary version.
