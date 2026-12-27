#!/usr/bin/env python3
from pathlib import Path
from hashlib import sha256
import json
root=Path(__file__).resolve().parents[1]
orig=json.loads((root/'docs/r66-reconstruction/R64-ORIGINAL-SOURCE-FILES-SHA256.json').read_text())
missing=[x for x in orig if not (root/x).is_file()]
if missing:raise SystemExit('R64 files missing: '+str(missing[:20]))
locked=[k for k in orig if k.startswith(('runtime/41-Ouroboros-HUD/','native/OuroborosHUD/'))]
for k in locked:
 if sha256((root/k).read_bytes()).hexdigest()!=orig[k]:raise SystemExit('Locked HUD changed: '+k)
for x in ('native/GridInventory/src/ui/OuroborosPerkR66.h',
  'native/GridInventory/src/ui/OuroborosPerkViewR66.inl',
  'PC-Preview/Ouroboros_R66_Recreated_Perk_Preview.html',
  'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r66/perks/perk-bg-mage-r66.png'):
 if not (root/x).is_file():raise SystemExit('Required R66-R file missing: '+x)
fixed=json.loads((root/'build-tools/FixedPackage.json').read_text())
assert fixed['version']=='R66-R Reconstructed Perk Tree'
assert fixed['archive']=='Ouroboros_UI_R66-R_Reconstructed_Perk_Tree_FOMOD.zip'
assert all('r66/perks/'+p in '|'.join(fixed['required']) for p in ('hud-bars-frame-v31.png','perk-bg-mage-r66.png','perk-bg-warrior-r66.png','perk-bg-thief-r66.png'))
print('PASS: source baseline present, protected HUD hashes identical, reconstruction inputs present, build manifest coherent')
