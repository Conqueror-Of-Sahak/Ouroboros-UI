# Browser checks for the R61 PC preview

These Playwright scripts exercise the actual live HTML/DOM preview. They do not substitute image-generation mockups for the application and do not claim to run Skyrim's engine.

## Requirements and execution

Use Node.js with the `playwright` package available to Node's module resolver, and either Playwright's installed Chromium or a normal compatible Chromium executable. No browser-security bypass is used.

From the source root:

```text
node authoring/qa-r61-preview/regression.cjs
node authoring/qa-r61-preview/final-scenes.cjs
node authoring/qa-r61-preview/footer-tooltip.cjs
```

Optional environment variables:

| Variable | Purpose |
| --- | --- |
| `OUROBOROS_SOURCE_ROOT` | Source-root override; otherwise resolved relative to the script. |
| `OUROBOROS_QA_OUTPUT` | Output directory override; otherwise `docs/qa-r61-preview`. |
| `OUROBOROS_CHROMIUM_EXECUTABLE` | Use a specific Chromium binary instead of Playwright's installed browser. |
| `OUROBOROS_CHROMIUM_LIBRARY_PATH` | Optional Linux shared-library search directory for a user-space Chromium installation. |

The regression script starts a local HTTP server on an automatically selected loopback port and closes it afterward. It also checks normal `file://` launches. It uses temporary in-memory long-content fixtures, restores them, and does not change game saves or source records.

## Coverage

`regression.cjs` checks viewport fit, complete frame ownership, fixed-proportion character architecture, every socket's exact mapped opening, stat icon/label/value order, label overflow, five item-rarity records, honest 3D-provider availability, focused detail scrolling and card switching, followers, all nine Magic categories, forgotten spells, and the seven existing material choices.

`final-scenes.cjs` checks the live Item Actions links, Main title gate, save list, character filter, settings focus return, loading XP/frame ownership, notification typography/original quest artwork, and compact Main/Load bounds. It records final screenshots of the affected menus. The settled Main menu is deliberately reached through its actual title-gate API; the gate is not removed for a screenshot.

`footer-tooltip.cjs` checks the gold hover tooltip above the controller footer at 2K, 720p, and ultrawide. It asserts that the title font remains 24 reference pixels and that the browser model well honestly reports its offline state.

The supplied reports record 56 passing browser checks, zero failures, and zero JavaScript page exceptions. Hardware controller behavior and native engine rendering remain separate Skyrim validation gates.
