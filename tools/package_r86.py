#!/usr/bin/env python3
"""Package R86 changes with manifest, SHA-256 list, and README."""
import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PKG_DIR = ROOT / "Ouroboros_UI_R86_Package"
CHANGES_DIR = PKG_DIR / "changes"

# Clean destination
if PKG_DIR.exists():
    shutil.rmtree(PKG_DIR)
CHANGES_DIR.mkdir(parents=True, exist_ok=True)

CHANGED_FILES = [
    # Authoring & Layout
    "authoring/approved-inventory-layout-r79.json",
    "authoring/build_approved_inventory_layout_r79.py",
    "authoring/concept-inventory-r62.json",
    "authoring/original-assets-r81.json",
    "authoring/original-assets-r82.json",
    "authoring/publish_assets_r82.py",
    "authoring/theme/OuroborosArtMetadata82.as",
    "authoring/theme/OuroborosOriginal81.as",
    "authoring/theme/OuroborosOuterFrame79.as",
    "authoring/theme/OuroborosR82ArtMetadata.as",
    "authoring/theme/OuroborosSystemLayout82.as",
    # PC Preview
    "PC-Preview/character-stats-overlay.css",
    "PC-Preview/concept-inventory-r62.js",
    "PC-Preview/original-assets-r81.js",
    "PC-Preview/preview-core-r45.js",
    "PC-Preview/reference-layout-r34.js",
    "PC-Preview/Ouroboros_Silver_Fix62_PC_Preview.html",
    "PC-Preview/Ouroboros_Crimson_Fix62_PC_Preview.html",
    # Native C++ Source & Headers
    "native/GridInventory/src/ui/OuroborosApprovedReference79.h",
    "native/GridInventory/src/ui/OuroborosFooterHousing.h",
    "native/GridInventory/src/ui/OuroborosInventoryLayout79.h",
    "native/GridInventory/src/ui/OuroborosOriginalAssets81.h",
    "native/GridInventory/src/ui/OuroborosProfile.h",
    "native/GridInventory/src/ui/UIRoot.cpp",
    # Native Unit Tests
    "native/GridInventory/tests/OuroborosBookCoverFitTests.cpp",
    "native/GridInventory/tests/OuroborosCharacterRulesTests.cpp",
    "native/GridInventory/tests/OuroborosCompanionNavigationTests.cpp",
    "native/GridInventory/tests/OuroborosInventoryViewportTests.cpp",
    "native/GridInventory/tests/OuroborosLayoutTests.cpp",
    "native/GridInventory/tests/OuroborosPackingTests.cpp",
    "native/GridInventory/tests/OuroborosProfileTests.cpp",
    "native/GridInventory/tests/OuroborosReferenceControlsTests.cpp",
    "native/GridInventory/tests/OuroborosTooltipLayoutTests.cpp"
]

manifest = {
    "release": "R86",
    "base": "R85 + F86",
    "description": "Ouroboros UI R86: 10-column inventory grid (170 total cells, 80 usable / 90 padlocked), Character Stats column centered & aligned, fitted XP frame, decluttered 4-divider layout, outer frame hardening, and inventory footer action prompts ink-fade housing.",
    "files": []
}

for rel_path in sorted(CHANGED_FILES):
    src = ROOT / rel_path
    if not src.is_file():
        raise FileNotFoundError(f"Missing expected changed file: {rel_path}")
    dst = CHANGES_DIR / rel_path
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)
    
    raw = src.read_bytes()
    sha = hashlib.sha256(raw).hexdigest()
    manifest["files"].append({
        "path": rel_path,
        "bytes": len(raw),
        "sha256": sha
    })

manifest_path = PKG_DIR / "MANIFEST-R86.json"
manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

readme_text = """OUROBOROS UI R86 - INVENTORY STATS & HOUSING UPDATE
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
"""

(PKG_DIR / "README-R86.txt").write_text(readme_text, encoding="utf-8")
print(f"Packaged {len(manifest['files'])} files into {PKG_DIR}")
