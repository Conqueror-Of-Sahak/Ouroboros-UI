# R61 build and package review

This report records source and package validation. It does not claim a rebuilt Windows DLL, a completed installer archive, or an in-game Skyrim validation.

## Revision and build entry points

The package manifest, primary launchers, documentation, builder version guard, installer metadata and archive names now agree on **R61 Modern ARPG** (package version `0.62.61.0`). The primary full build remains `RUN-ME.bat` / `BUILD-AIO.bat`; the new overlay entry point is `BUILD-R61-UPDATE.bat`, which invokes `Build-AIO.ps1 -InventoryR61`.

The older `-InventoryR55` through `-InventoryR60` switches remain compatibility aliases. `BUILD-R60-UPDATE.bat` explicitly identifies itself as an R61 compatibility alias. The older `-InventoryUpdateOnly` stats-only behavior is retained and documented separately.

A successful full Windows build produces `dist/Ouroboros_UI_R61_Modern_ARPG_FOMOD.zip`. A successful overlay build produces `dist/Ouroboros_R61_Modern_ARPG_Game_Update.zip`. The source currently contains no native DLLs. Full builds compile all three plugins; the overlay compiles GridInventory and OuroborosHUD and requires a complete compatible R60/R61 installation for the unchanged Dialogue plugin and other base dependencies.

The update launcher clears its previous success log before every attempt, checks the current build exit code and success line, and checks the exact expected archive name. The update writes to a unique temporary archive, verifies its complete entry list, then assigns the installable filename. Native DLL hashes are compared with the actual build outputs. Its provenance records `nativeCompiled=true` only after the build path succeeds, and records `inGameTested=false` explicitly. No existing DLL is relabeled as R61.

## Asset and installer contract

The required runtime manifest includes the five tier frames, generated dark leather, shared frame, stat atlas, integrated arch/equipment artwork and Nordic dragon terminal. It requires the native and dialogue reference serif fonts, modern Dialogue stylesheet and renderer/data/entry point, the reference-font SWF, shared-frame and theme movies, and Main/Loading adapters.

`Interface/Ouroboros/modern-arpg/main-world.jpg` is explicitly required in the base, declared by both supported finish overrides, and checked by the update preflight. The material validator allows this exact JPEG path; it does not open arbitrary JPEG, script or plugin paths.

Ash Silver is the current default book material. All seven existing authored material choices remain selectable. Descriptions identify the current dark material and fitted Nordic metal design; they no longer recommend Carved Walnut by default or describe retired serpent party ends.

The full FOMOD retains the existing two supported finish choices and all option combinations. Historical compatibility switch names and source assets can remain without owning the active presentation. PlayerHUD source and artwork were not redesigned by this task.

## Overlay contents

`build-tools/Inventory-Update-R61.ps1` stages complete current inventory art/fonts, theme/Main/Loading Interface resources and the actual Dialogue runtime. It supplies both finish sides for every declared finish override, with the current runtime winner as an explicit fallback where appropriate. Common modern assets stay in the base. It includes fog and book-material choices and the existing optional DiabloRim compatibility files.

The update does not sweep native INI/input settings or the PlayerHUD view into its base. It preserves the installed Dialogue background selection. The native inventory does not load PC-Preview HTML in game, so the browser previews are source/review artifacts, not game dependencies. The actual runtime Dialogue `index.html`, stylesheet and scripts are staged together.

The final mapping resolved **1,792 authored entries**. Every FOMOD folder and file source has a staged payload. New modern material/frame/font/Main artwork is available for both supported finishes. No prebuilt DLL appears in the authored mapping, and no base PlayerHUD view is overridden.

## Regression gates and results

Both full and overlay Windows builds now share all **39** GridInventory CMake regression targets, including tooltip geometry, actual-model identity/harvest rules, companion overflow navigation, and book-frame fitting. The build target list was compared with every current `add_executable(...Tests)` entry: there are no missing or unknown targets. The existing Dialogue and HUD test gates in the full build remain.

Actual checks completed in this environment:

- `python build-tools/validate_package.py` passed with **1,199 supplied base files** and all **40,320 installer combinations** valid. Its complete report is `docs/FIXED-PACKAGE-VALIDATION.json`; stdout was redirected because this report is large.
- `python tests/fomod.test.py` passed all **24 tests** when `OUROBOROS_PWSH` pointed to the available PowerShell 7 executable. There were **zero skips**. This includes the actual production PowerShell validator and stager, plus rejection of unknown native plugins and other invalid option payloads.
- `pwsh -NoLogo -NoProfile -File build-tools/Validate-SourceInputs.ps1` passed the three native dependency manifests, actual FOMOD template, **518 supplied required runtime inputs**, launcher version/archive contracts and syntax parsing of every PowerShell script.
- The actual `Get-InventoryUpdateFiles` and `Assert-InventoryUpdateInputs` functions were executed under PowerShell 7. The mapping and FOMOD source relationships described above passed.
- Batch launcher files retain actual CRLF line endings, not literal escaped newline strings.
- The exact **31-file Node frontend list** extracted from `Build-AIO.ps1` passed **317 tests, zero failures and zero skips** against the final Main/Loading/notice sources. The title harness now executes the production uniform artwork fitter; its existing timing, key-release, audio and input-chain assertions remain. Modern font/frame/geometry expectations were updated without removing native callback, focus, input, loading or performance assertions. All 14 PlayerHUD test files in this gate remained unmodified.

The package validator correctly records eight pending outputs: three native DLLs and five game-font extraction outputs. Those are build-time inputs; no placeholder executable or false compiled claim was introduced.

## Remaining platform gates

PowerShell 7 parsing, source validation, fixture staging and option validation ran successfully on Linux. The full `Build-AIO.ps1` deliberately requires Windows, Visual Studio 2022 C++ tools, the pinned native dependencies and the supported game inputs. It has not compiled a Windows DLL in this environment. Windows PowerShell 5.1, the complete native build, extracted game fonts, actual update ZIP emission with fresh binaries, and Skyrim/MO2 installation still require a Windows run.

The live model scene, asynchronous item-instance lifetime, actual gamepad dispatch and D3D rendering require the native tests listed in `authoring/NATIVE_TOOLTIP_IMPLEMENTATION_REVIEW.md`. Browser artwork and portable geometry checks cannot substitute for these engine checks.

## Principal changed build and documentation files

- `Build-AIO.ps1`, `RUN-ME.bat`, `BUILD-AIO.bat`, `BUILD-R61-UPDATE.bat`, compatibility `BUILD-R60-UPDATE.bat`
- `build-tools/FixedPackage.json`, `Stage-FixedPackage.ps1`, `validate_package.py`, `make_fomod.py`
- `build-tools/Inventory-Update-R61.ps1`, compatibility `Inventory-Update-R55.ps1`, `build-tools/R61-Update/fomod/*`
- Generated FOMOD metadata/settings only; no broad legacy artwork or HTML generator was run
- `README.md`, `README.txt`, `README-R61.txt`, `START-HERE.txt` and matching runtime documentation
- Targeted frontend fixtures and current presentation assertions: `tests/menu-theme.test.cjs`, `check-main-button-theme-r14.cjs`, `as2-title-harness-r17.cjs`, `title-metal-r19.test.cjs`, `coin-pouch.test.cjs`, `shared-window-r48.test.cjs`, `special-storage-stats.test.cjs` and `design-r45.test.cjs`

Final source hashes and source-manifest revision are maintained by the root implementation owner after all source and QA changes are frozen.
