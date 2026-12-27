# OUROBOROS UI — R66-R reconstructed perk-tree release

**IMPORTANT:** This is a new reconstruction made from the complete verified R64 source, the
surviving R65 preview study and the documented original R66 requirements. The historical
R65 patch and historical R66 patch could not be retrieved. R66-R is **not** the original
lost R66 file and its checksum must **not** match the original R66 checksum.

## Included

- All R64 source files, art, FOMOD templates, native projects, tests and preview assets
- 18-skill carousel: selected skill stays centred and D-pad Left/Right changes skill
- D-pad Up/Down and left-stick directional movement among installed perk-node positions
- Installed AVIF perk nodes, authored coordinates, child links and installed skydome artwork
- Enhanced Warrior, Mage and Thief celestial background artworks (no guardian labels)
- Live Health/Magicka/Stamina indicators using existing HUD bar frame source
- Perk tooltip rarity visual tiers: Common, Uncommon, Rare, Exquisite using the
  existing original Inventory tooltip border plates without baking Silver Ring text
- Safe dynamically measured placement outside the top skill rail and resource bars
- Rarity preview frame cleanups, native UI easing, crossfade, and actual saved preview
- All other R64 menu and player HUD data unchanged, except active packaging metadata

## SOURCE USE

The FULL SOURCE ZIP is delivered in ten **independent** ZIP parts. Extract all ten
into the **same parent folder** and merge the folder, which is named
`Ouroboros_R66-R_Reconstructed_Full_Source`.

Open `PC-Preview/Ouroboros_R66_Recreated_Perk_Preview.html` for the **offline
fixture**. The three sample trees and sample rank values are not claims about live Skyrim.

Windows native build: run `RUN-ME.bat` from the full-source folder. It invokes
`BUILD-AIO.bat`, and the expected candidate installer filename is
`Ouroboros_UI_R66-R_Reconstructed_Perk_Tree_FOMOD.zip`.

Note: the native DLLs and generated fonts still require Windows compilation.
The generated FOMOD is **not** supplied here as a tested game mod. In-game
controller input, render scale, perk purchase, 18-tree topology, performance,
and installed texture path need live testing before publishing as a final mod.

## PATCH ALTERNATIVE

The standalone `Ouroboros_R66-R_Reconstructed_Patch.zip` contains only files
changed/added relative to the complete original R64 source. Overlay it onto
an already fully extracted R64 source root, preserving paths and replacing
existing files. R65 original patch is **not** required with this reconstruction.
This patch is not a separate MO2-installable plugin.

## VERIFICATION

- Original R64 baseline is preserved; changed files are explicitly documented
  in `docs/r66-reconstruction/reconstruction-qa.json` and source hash indexes.
- No original HUD runtime/native files changed, verified by SHA-256.
- C++20 rules/geometry unit test passed in this environment.
- 23 JavaScript/FOMOD checks passed (selected existing regression suites).
- The browser simulation checked 31 sample perk-node placements over three
  sample trees, with zero resource-meter/rail overlap.
- ZIP parts and patch integrity are separately checked after packaging.
- Windows SKSE/D3D compilation and Skyrim itself were **not** run.

## HONEST SCOPE

This rebuild preserves the previous R64 working tree and restores the agreed
Perk Tree direction. It is *not* byte-identical to the original R65/R66 patch,
and final correctness of the in-game implementation must not be inferred from
browser screenshot checks.
