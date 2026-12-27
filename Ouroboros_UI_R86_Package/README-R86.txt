OUROBOROS UI R86 - INVENTORY STATS & HOUSING UPDATE
===================================================

SUMMARY OF CHANGES
------------------
1. STATS COLUMN GEOMETRY & ALIGNMENT (Change 1 & 2):
   - Width narrowed from 454 to 408 px, centered in the bay between the equipment slots (x 1109)
     and frame inner edge (x 1587.6) with ~35 px gutters on both sides.
   - Top of stats section lowered from y 108 to y 137, aligning level with the backpack inventory grid top.
   - Bottom of stats section raised from y 837 to y 787, aligning level with the bottom equipment slot.
   - Arch cells uniformly scaled to 134 x 104 with 137 px pitch.
   - Portrait frame centered over arch column 1.
   - XP frame scaled to 271 px wide spanning arch columns 2 and 3, with track fitted to opening.
   - Resistance pills resized to 200 x 30 with 8 px gap.
   - Consistent vertical hierarchy: 24 px gap between groups, 8 px within groups.
   - All 4 dividers preserved: 2 primary dividers plus 2 repositioned subtle dividers between regen rows.

2. STATS HOUSING HARDENING (Change 3):
   - Hardened #characterIdentity across preview JS and CSS (border: none, outline: none, background: none, box-shadow: none).
   - Removed latent border from character-stats-overlay.css.
   - Verified native C++ OuroborosForged::StatsHousing is not called.

3. FOOTER PROMPTS INK-FADE HOUSING (Change 5):
   - Soft dark radial ink-fade ellipses added to design coordinates in layout JSON.
   - In preview: rendered before action prompts using clean SVG radial gradients (no CSS blur or filters).
   - In native ImGui/DX11: rendered as alpha-faded triangle fans via OuroborosFooterHousing::Draw, gated on backpack inventory page.
   - No new textures, no asset pipeline changes, no FOMOD changes needed.

4. 10-COLUMN INVENTORY GRID EXPANSION:
   - Expanded main inventory grid from 9 to 10 columns (17 rows unchanged; 41 x 41 px square cells unchanged).
   - Grid rect expanded from 369 px to 410 px wide at x=144, y=137, h=697 (right edge x=554, leaving a 12 px gutter before left equipment sockets at x=566).
   - Total cells increased from 153 to 170 (80 initially usable / 90 padlocked — 8 unlocked rows + 9 locked rows).
   - Updated preview-core-r45.js, OuroborosProfile.h, OuroborosInventoryLayout79.h, and native layout/capacity unit tests.

5. NATIVE UNIT TEST REFRESH:
   - Refreshed OuroborosLayoutTests.cpp, OuroborosCharacterRulesTests.cpp, OuroborosProfileTests.cpp,
     OuroborosPackingTests.cpp, OuroborosInventoryViewportTests.cpp, OuroborosCompanionNavigationTests.cpp,
     OuroborosBookCoverFitTests.cpp, OuroborosTooltipLayoutTests.cpp, and OuroborosReferenceControlsTests.cpp
     to match current R86 10-column geometry and capacity rules (C++ compiler not present on host; source-verified).

INSTALLATION INSTRUCTIONS (WINDOWS)
-----------------------------------
CRITICAL: Run PREPARE-SOURCE.bat BEFORE applying this patch, NOT after!
PREPARE-SOURCE.bat verifies the hashes of original R85 source files; running it after applying
patches will report a hash mismatch and change nothing.

1. If starting fresh, extract all original R85 source ZIPs and run PREPARE-SOURCE.bat. Let it finish.
2. If F86 was already applied, you can apply R86 directly on top.
3. Copy all contents from the 'changes' folder into your Ouroboros_UI_R85 folder, replacing matching files.
4. Launch PC-Preview/START.html to verify the live preview in Google Chrome.

VERIFICATION EVIDENCE
---------------------
- Full-resolution browser captures taken at 1280x720, 1920x1080, 2560x1440, and 3440x1440 (Silver)
  and 1920x1080 (Crimson).
- Geometric diff verified: 10-column inventory grid, #characterIdentity, and footer housing regions updated cleanly with zero equipment-socket overlap.
- Check preview sources: all 92 embedded modules in both Silver and Crimson bundles verified with exact SHA-256.
