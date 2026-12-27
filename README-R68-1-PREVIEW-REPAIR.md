# R68.1 — Full source preview startup repair

## Fixed
`PC-Preview/fix61-preview-launch.js` had a stale hard-coded check expecting the Magic module to report R36, although the R68 Magic source correctly reports R68. This prevented `__previewDelivery` from ever being initialized and left the preview showing a misleading generic message: "Preview launch script missing". The launcher now expects component-fit R36 and Magic R68, records the R68 build identity, and reports a useful mismatch if a real mixed-source install is detected. Both standalone Silver and Crimson previews have been resynchronized from the authored source.

## Open
Open `PC-Preview/START.html`, then choose Silver or Crimson. Launches are offline local HTML files; no game runtime is involved.

## Boundaries
This package contains the entire cumulative R68 source, including the restored inventory rock platform and native school->spells->schools->exit flow. Windows DLL compilation and Skyrim in-game testing have not been performed. Source/browser syntax checks are not a substitute for real in-game verification.
