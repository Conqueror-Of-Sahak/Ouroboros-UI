# R64 shared header portable verification

Run from the source kit root:

```sh
python docs/qa-r64-header-native/run.py
```

A C++20 compiler is required. Use `--compiler clang++` or another compatible executable to change it. Pass `--output result.json` to keep a machine-readable result. The runner compiles into a temporary directory and does not modify runtime assets.

## Verified scope

`header_geometry.cpp` includes the generated production `OuroborosReferenceNavigationData63.h` and `OuroborosConceptWorldData62.h`. It checks that all eight tabbed routes reference the same original `02_Inventory` source, use source rectangle `[379, 7, 916, 92]`, retain the canonical caption slot sizes, and have finite, ordered, in-range source quads. The checks include the shared rail variants, original left/right rim pieces and main Magic/Journal shell geometry.

`header_render.cpp` includes the production `OuroborosConceptNavigation62.h`, `OuroborosConceptWorld62.h`, and their real layout helpers. It runs the production `Fit` and `Paint` paths for eight routes at four viewports in controller and keyboard modes: 64 render cases. It verifies identical rail placement between routes at each viewport, emitted geometry, finite destination vertices, and normalized source UV bounds. This exercises the native material tiling, seam alpha, source rim patches and rail geometry.

The two small headers under `stubs/ui/` supply only the interfaces needed to capture draw vertices and return texture dimensions. They do not replace the production geometry, layout, header compositor or UV calculations. They are test-only files and must never be added to the game plugin include path.

## Limits

This is not a full Windows plugin build, GPU screenshot comparison or Skyrim runtime test. It does not verify font rasterization, D3D rendering, controller hardware or game-owned data/model bindings. Browser visual captures and the portable modal occlusion test are separate checks. The observed compiler and executed checks are recorded in `result.json`.
