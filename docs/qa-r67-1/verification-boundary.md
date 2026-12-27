# R67.1 QA boundary

R67.1 is a **source** fix, not a Windows plugin binary.

- 27/27 updated portable assertions passed.
- Engine-free C++ MagicRules and TooltipLayout tests passed; the MagicRules test uses `docs/qa42-magic/synthetic-font.swf`.
- 12/12 selected Node inventory/tooltip-related unit tests passed.
- `PC-Preview/concept-world-r62.js` passed `node --check`, embedded Silver/Crimson source blocks were synchronized.
- R43 PowerShell 5.1 array handling was corrected in code and its JSON paths checked by portable assertions, but the actual Windows PowerShell build could not be executed here.
- Full Chromium local file/localhost loading is blocked by environment policy; `set_content` executes incompletely because relative assets are unavailable, so **no full visual browser pass is claimed**.
- Windows SKSE/D3D compilation and in-game Skyrim validation remain required.
- The previous unrelated ActionScript menu-theme harness failure remains outside this fix.
- Protected player HUD files unchanged; original R64 baseline files retained.
