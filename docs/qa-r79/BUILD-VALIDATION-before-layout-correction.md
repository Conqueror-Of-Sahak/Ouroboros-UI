# R79 build and validation

## Compiled Scaleform deliverables

The three passive AS2 adapters were compiled with MTASC 1.14 after the final R79 main-menu plaque, selection underline, and load-window hooks were integrated. The existing stage headers were retained. The authored metal library and all three silver movies were rebuilt from the shipping source PNGs. `scaleform-build.json` records the final source inputs, output hashes, bitmap dimensions, and inherited material compositions.

From the project root, the rebuild sequence is:

```sh
python3 authoring/build_chrome_r77.py
python3 authoring/build_silver_assets_r79.py
python3 authoring/build_repair_r71.py --mtasc /path/to/mtasc --std /path/to/mtasc/std
python3 tests/scaleform-frame-contract-r79.py
python3 tests/scaleform-silver-contract-r79.py
```

The compiled adapters are `ouroboros_theme.swf`, `book_cover_loading.swf`, and `loading_backdrop_r7.swf`. The symbol movies are `r77/metal-library.swf`, `concepts-v2/silver-main-plaque-r79.swf`, `concepts-v2/silver-main-underline-r79.swf`, and `concepts-v2/silver-main-load-r79.swf`. The silver contract check verifies all three actual `ConceptAtlas` exports, their exact logical bounds and embedded bitmap sizes, and their references in the compiled theme adapter.

The new 3840 × 2160 source crops intentionally retain the existing exported logical dimensions. The AS2 size tables match those destination dimensions. The contract check reads all 24 actual exported sprite bounds from the compiled SWF, verifies their single untransformed shape placement, and compares the shape bounds with the AS2 tables. It does not infer symbol dimensions from source crop sizes.

The final load-window adapter also retains the live heading after the complete native panel layout. The old `LOAD GAME`-specific alpha override was removed because the recovered positive metal mask contains no baked heading. The focused main-load check executes the production panel method for three heading states and verifies preview/AS2 mask parity, all four chrome crops, the single continuous ground, and the retained six-row layout.

Do not regenerate the R62/R78 inventory restorations over the R79 source tree: those historical generators predate the recovered-silver geometry and may replace the current authored mappings. Use the targeted commands above for this release.

## Native checks

The existing builder's portable native gate was run through `tests/run_native_checks.py`. Forty-five of 47 targets compiled and passed. Two could not compile in this Linux environment: `OuroborosBackdropTests` requires the pinned ImGui dependency, and `OuroborosJournalShaderTests` requires the Windows D3D compiler headers. Their compiler outputs are preserved alongside `native-builder-checks.json`.

The final recovered-silver helper was then compiled separately with the command-recording ImGui fixture. This checks all 238 recovered slices across seven viewport sizes and two uploaded texture sizes, for 3,332 recorded image commands. It verifies finite in-bounds UVs, stable placement under texture downsampling, the Stats/Party/Arch art ownership, retained original stat glyphs, and missing-asset behavior. The existing sculpted-artwork regression also passed after its two intentional Stats/Party ownership expectations were updated for R79.

```sh
g++ -std=c++23 -O2 -UNDEBUG -Itests/fixtures/sculpted-imgui -Inative/GridInventory/src tests/recovered-silver-r79.cpp -o /tmp/ouroboros-recovered-silver-r79
/tmp/ouroboros-recovered-silver-r79
g++ -std=c++23 -O2 -UNDEBUG -Itests/fixtures/sculpted-imgui -Inative/GridInventory/src tests/sculpted-restoration-r78.cpp -o /tmp/ouroboros-sculpted-restoration-r78
/tmp/ouroboros-sculpted-restoration-r78
```

The texture-policy tests also passed: only `r77/frame-inner.png` receives the 3840-pixel upload allowance; legacy owned textures retain their 2560-pixel limit. The message frame retains the approved 1671 × 941 ornate source with four triquetra corners, drawn at 35 authored units. The plain inner frame uses 8-unit corners. Native frame tests confirm normalized UVs and destination geometry are unchanged when either source texture is downsampled.

Two further production-function checks cover the live controls around the recovered art:

- `python3 tests/storage-headings-r79.py` compiles `BoxText`, `Button`, and `StorageHeadings` from the actual native header. All 189 viewport, selection, click, and hover combinations preserve the tab controls and draw both live storage captions with the shared reference font at the preview's 17.5-pixel authored size.
- `python3 tests/perk-vitals-r79.py` compiles the actual perk-vitals loader and renderer. All 140 cases retain the three live resource fills and six labels with the recovered 1695 × 928 frame, a downsampled upload, an invalid texture size, or an unavailable asset. The existing normalized UVs and fallback border behavior remain valid.

These C++ checks record drawing commands and validate source behavior. They do not create a Direct3D renderer or load Skyrim.

## Delivery audit

After updating the release manifests and synchronizing both preview editions, run:

```sh
python3 tests/compact-assets-r72.py
python3 tests/verify_r71_delivery.py
python3 tests/scaleform-frame-contract-r79.py
python3 tests/scaleform-silver-contract-r79.py
```

The compact-assets audit preserves the general 2560-pixel raster limit with an exact allowlist for the three runtime copies of the approved 3840 × 2160 plain inner frame and its optional authoring master. Every allowed copy must be byte-identical RGBA artwork with transparent and opaque pixels. The message frame stays within the ordinary raster limit. The delivery audit checks compiled-source hashes, material adapter inheritance, required inputs, preview embedding, release identity, and embedded JavaScript syntax.

Final available gates passed: the shipped Node builder suite (167 tests), the additional tooltip/visibility suite (12 tests), the Python installer suite (23 tests passed, two PowerShell-only tests unavailable), both SWF contracts, the focused main-load and main-copy checks, and the delivery/compact-asset audits. The installer suite validates all 20,160 option combinations with bounded fixtures; it does not produce an installable game DLL. The delivery audit parsed 176 embedded JavaScript blocks and resolved all 711 required paths to 703 supplied files plus the eight declared Windows-generated outputs.

Two historical title tests expected vector masks although their production title/reveal sources were byte-identical to R78 and already used the approved alpha reveal. Their assertions now positively check the existing opacity curve, ordering, timing, and cleanup. No title behavior or production source changed for that test correction. Evidence is in `title-reveal-test-audit.json`.

## Validation limits

The AS2 adapters and symbol libraries were actually compiled. Native Windows DLLs were not built, and the project was not run in Skyrim. Static source-layout renders are separate evidence from browser rendering or game captures. The packaged Windows source launcher remains the route for producing the native release binaries with the project's pinned Windows toolchain and dependencies.
