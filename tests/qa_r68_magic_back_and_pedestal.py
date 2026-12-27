#!/usr/bin/env python3
"""Portable structural checks for R68 behavior; not a substitute for a Skyrim run."""
from pathlib import Path
from hashlib import sha256
from PIL import Image
import json
ROOT=Path(__file__).resolve().parent.parent
src=lambda rel:(ROOT/rel).read_text(encoding='utf-8')
assertions={}
def check(label,value):
 assertions[label]=bool(value)
 if not value: raise AssertionError(label)
pages=src('native/GridInventory/src/ui/OuroborosPages.cpp')
menu=src('native/GridInventory/src/ui/GridMenu.cpp')
tabs=src('native/GridInventory/src/ui/OuroborosMenuTabs.cpp')
ui=src('native/GridInventory/src/ui/UIRoot.cpp')
preview=src('native/GridInventory/src/ui/OuroborosSpellPreview.cpp')
js=src('PC-Preview/fix61-magic.js')
flow=src('native/GridInventory/src/ui/OuroborosMagicFocusR68.h')
check('two-tier back contract',all(x in flow for x in ['BackAction','kReturnToSchools','kExitMenu','kSchools','kSpells']))
check('B handler goes popup then schools then exit',menu.index('UIRoot::CloseTopWindow()')<menu.index('OuroborosPages::BackToMagicSchools()')<menu.index('UIRoot::Close();'))
check('inventory hotkey still closes', 'data->fixedStr == ue->cancel && OuroborosPages::BackToMagicSchools()' in menu)
check('B does not close immediately from spell list', 'OuroborosMagicFocusR68::OnBack(magicFocus.load())' in pages)
check('A enters school', 'kActMagicEnter' in ui and 'OuroborosPages::EnterMagicSpells()' in ui)
check('mouse school click enters spell list', 'if(clicked) { SelectMagicCategory(i); EnterMagicSpells(); }' in pages)
check('school focus resets when leaving or entering magic','ResetMagicFocus()' in tabs)
check('Dpad moves schools or spells according to focus','if(page==OuroborosMenuTabs::Page::kSpells&&OuroborosPages::MagicSpellsFocused())' in ui)
check('Left stick only moves spells after selection','if(OuroborosPages::MagicSpellsFocused()){' in ui and 'spellRows.Update(g_padMoveY.load()' in ui)
check('only focused spells can equip','if(!MagicSpellsFocused()||' in pages)
check('school stage shows no selected spell','if(MagicSchoolsFocused()) {' in pages and 'OuroborosSpellPreview::Select(nullptr);' in pages)
check('live scene reserved for selected spells','OuroborosPages::MagicSpellsFocused()&&OuroborosPages::MagicTab()!=3' in preview)
render=pages.split('void DrawSpells(',1)[1].split('void DrawActiveEffects(',1)[0]
check('no fake static fallback in native spell preview','Theme::RasterAssetInfo(study.file' not in render and 'OuroborosSpellPreview::Draw(dl,preview)' in render)
check('no fake static fallback in offline preview', 'Available in Skyrim' in js and 'class="magic42-live-preview"' in js and 'study-plate59"' not in js)
check('offline keyboard two-stage back',"e.code==='Escape'&&state.focus==='spells'" in js)
check('correct nine-entry visible school order','DisplayOrder{{0,1,2,3,4,5,6,7,8}}' in src('native/GridInventory/src/ui/OuroborosMagicCategories.h'))
check('footer labels reflect stage','"Back",130,7' in ui and '"Close",130,7' in ui)
check('pedestal drawn beneath live actor','"r68/rock-platform.png"' in src('native/GridInventory/src/game/OuroborosPlayerView.cpp'))
asset='SKSE/Plugins/GridInventory_ink/r68/rock-platform.png'
spec=json.loads(src('build-tools/FixedPackage.json'))
check('rock asset installer required',asset in spec['required'])
assetpath=ROOT/'runtime/10-Ouroboros-Inventory'/asset
check('runtime rock asset transparent',assetpath.is_file() and Image.open(assetpath).mode=='RGBA' and Image.open(assetpath).getchannel('A').getextrema()==(0,255))
check('R67 internal build identity preserved',spec['version']=='R67 Magic and Tooltip Usability')
for variant in ('Silver','Crimson'):
 html=src(f'PC-Preview/Ouroboros_{variant}_Fix62_PC_Preview.html')
 check(variant+' standalone synced',"e.code==='Escape'&&state.focus==='spells'" in html and 'Available in Skyrim' in html)
baseline=json.loads(src('docs/r66-reconstruction/R64-ORIGINAL-SOURCE-FILES-SHA256.json'))
locked=[k for k in baseline if k.startswith('runtime/41-Ouroboros-HUD/') or k.startswith('native/OuroborosHUD/')]
check('locked HUD unchanged',all((ROOT/k).is_file() and sha256((ROOT/k).read_bytes()).hexdigest()==baseline[k] for k in locked))
check('R64 baseline source complete',all((ROOT/k).is_file() for k in baseline))
summary={'release':'R68 source overlay','passed':sum(assertions.values()),'total':len(assertions),'checks':assertions,
 'baseline_r64_files':len(baseline),'hud_files_untouched':len(locked),'windows_compiled':False,'skyrim_tested':False,
 'warning':'Browser preview is a fixture and native spell-preview capture must be validated in Skyrim'}
print(json.dumps(summary,indent=2))
(ROOT/'docs/qa-r68').mkdir(exist_ok=True)
(ROOT/'docs/qa-r68/structural.json').write_text(json.dumps(summary,indent=2)+'\n')
