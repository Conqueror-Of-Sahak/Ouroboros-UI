#!/usr/bin/env python3
"""Portable source-regression gate for R67, not an in-game Skyrim test."""
from pathlib import Path
import json,hashlib,xml.etree.ElementTree as ET
R=Path(__file__).resolve().parent.parent
read=lambda p:(R/p).read_text(encoding='utf-8')
checks={}

def check(name,value):
  checks[name]=bool(value)
  if not value: raise AssertionError(name)

native=read('native/GridInventory/src/ui/OuroborosPages.cpp')
magic=native.split('void DrawSpells(',1)[1].split('void DrawActiveEffects(',1)[0] if 'void DrawActiveEffects(' in native.split('void DrawSpells(',1)[1] else native.split('void DrawSpells(',1)[1]
check('native no drawn spell icons', 'MagicIcon(dl' not in magic and 'IconCache::MagicDisplayObject(e->form)' not in magic)
check('native spell names use recovered width','row.x+30*a' in magic and 'e->name.c_str()' in magic)
check('native magicka costs live','CalculateMagickaCost' in magic and 'referenceCosts' not in magic)
ui=read('native/GridInventory/src/ui/UIRoot.cpp')
block=ui.split('if(!modal&&page==OuroborosMenuTabs::Page::kSpells)',1)[1].split('if(a_idCode==K::kLeft)',1)[0]
check('Dpad vertical schools','K::kUp' in block and 'K::kDown' in block and 'K::kLeft' not in block)
check('left stick spell selection','spellRows.Update(g_padMoveY.load()' in ui)
check('magic footer vertical markers','Small direction markers physically represent Up/Down' in ui)
cpp=read('native/GridInventory/src/ui/Grid.cpp')
check('jewellery redundant subtype suppressed','if(TooltipJewellery63(object))return {};' in cpp)
item=read('native/GridInventory/src/ui/OuroborosItemTooltip.cpp')
check('custom enchantment score hidden','p.footerSize=0' in item and 'p.points.c_str()' not in item and 'const auto& metal=OuroborosLootFrames::tiers' in item)
js=read('PC-Preview/fix61-magic.js')
check('browser icons absent from spell rows','${esc(e.name)}</strong><small>' in js and '${thumbnail34(e)}' not in js)
preview=read('PC-Preview/concept-world-r62.js')
check('no baked source spell icons', 'const rowIcons=' not in preview and 'else if(rowIcons[' not in preview)
check('clean row cavities for all spell records', "art(row,'03_Magic',src,[[441,sy+3,531,67]]" in preview)
check('live visible non-clipped text', "set(label,'opacity','1')" in preview and "set(label,'white-space','normal')" in preview)
check('native never truncates magic titles', 'std::string label=name;' not in magic and 'MagicTitle(dl,titleBox,e.name,s*.86f);' in magic)
retirement=read('build-tools/Retire-R43-Overlays.ps1')
check('R43 array flatten startup fix', "$entry -is [System.Array]" in retirement and "$entries=New-Object 'System.Collections.Generic.List[string]'" in retirement)
check('R43 pre-validates paths before moves',retirement.index('if($relative -cnotmatch $allowed)') < retirement.index('Move-Item -LiteralPath'))
for stem in ('Silver','Crimson'):
    html=read(f'PC-Preview/Ouroboros_{stem}_Fix62_PC_Preview.html')
    check(f'{stem} executable preview synchronized','${esc(e.name)}</strong><small>' in html and 'r67/tooltips/rare.png' in html)
for tier in ('common','uncommon','rare','exquisite','gold'):
    src=R/f'PC-Preview/preview-assets/concepts-r63/tooltips/{tier}.png'
    clean=R/f'PC-Preview/preview-assets/r67/tooltips/{tier}.png'
    runtime=R/f'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r67/tooltips/{tier}.png'
    check(f'{tier} cleaned source valid and runtime identical',clean.is_file() and clean.read_bytes()==runtime.read_bytes() and src.read_bytes()!=clean.read_bytes())
d=json.loads(read('build-tools/FixedPackage.json'))
check('R67 package identity',d['version']=='R67 Magic and Tooltip Usability' and d['packageVersion']=='0.67.0.0')
check('all five new textures required',all(f'SKSE/Plugins/GridInventory_ink/r67/tooltips/{tier}.png' in d['required'] for tier in ('common','uncommon','rare','exquisite','gold')))
check('FOMOD module matches source',ET.parse(R/'installer/fomod/ModuleConfig.xml').getroot().find('moduleName').text=='Ouroboros UI - '+d['version'])
baseline=json.loads(read('docs/r66-reconstruction/R64-ORIGINAL-SOURCE-FILES-SHA256.json'))
locked=[k for k in baseline if k.startswith('runtime/41-Ouroboros-HUD/') or k.startswith('native/OuroborosHUD/')]
changed=[k for k in locked if not (R/k).is_file() or hashlib.sha256((R/k).read_bytes()).hexdigest()!=baseline[k]]
check('all locked HUD files unchanged',not changed)
missing=[p for p in baseline if not (R/p).is_file()]
check('R64 source baseline complete',not missing)
result={'release':'R67','checks_passed':len(checks),'checks_total':len(checks),'checks':checks,'locked_hud_files_protected':len(locked),'missing_r64_baseline_files':missing,'hud_changes':changed,'browser_execution':'full preview navigation blocked by environment policy (ERR_BLOCKED_BY_ADMINISTRATOR); DOM inline load errors with about:blank; browser visual verification unavailable','windows_dll_compiled':False,'skyrim_tested':False}
print(json.dumps(result,indent=2)); Path('/mnt/data/R67_QA_Portable.json').write_text(json.dumps(result,indent=2)+'\n')
