"""Verify current R79 evidence and write its delivery metadata."""
from pathlib import Path
import json,hashlib,re,datetime,argparse
ROOT=Path(__file__).resolve().parents[1]
def read(p):return json.loads((ROOT/p).read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def save(p,v):(ROOT/p).write_text(json.dumps(v,indent=2)+'\n')
p=argparse.ArgumentParser();p.add_argument('--baseline',type=Path,required=True);a=p.parse_args();base=json.loads(a.baseline.read_text())['files']
gates={
 'gridRuntime':'docs/qa-r79-correction/inventory-runtime-contract.json',
 'lockedCells':'docs/qa-r79-correction/locked-slots-native.json',
 'packing':'docs/qa-r79-no-scroll/packing.json',
 'nativeUnitChecks':'docs/qa-r79-no-scroll/native-unit-tests.json',
 'keyInput':'docs/qa-r79-gem-tooltip/grid-key-input-contract.json',
 'navigation':'docs/qa-r79-menu-fixes/native-navigation.json',
 'sharedMenuFit':'docs/qa-r79-menu-fixes/shared-menu-layout.json',
 'navigationOwner':'docs/qa-r79-ui-fixes/navigation-owner.json',
 'scaleformContent':'docs/qa-r79-shared-shell/scaleform-shared-menu.json',
 'vanillaMap':'docs/qa-r79-seamless/vanilla-map.json',
 'tooltipContent':'docs/qa-r79-gem-tooltip/tooltip-native-contract.json',
 'exactCompiledFrame':'docs/qa-r79-ui-fixes/scaleform-outer-frame.json',
 'portraits':'docs/qa-r79-reviewed/portrait-fixture-review.json',
 'fogCpuFlow':'docs/qa-r79-reviewed/fog-native-review.json'}
for k,n in gates.items():
 d=read(n);assert d.get('passed') or d.get('status')=='pass',(k,n)
log=(ROOT/'docs/qa-r79-seamless/integration-tests.log').read_text();assert re.search(r'^# fail 0$',log,re.M);count=int(re.search(r'^# pass (\d+)$',log,re.M)[1])
compiled=read('docs/qa-r71/scaleform-build.json');assert compiled['compilationPerformedDuringRepair'] and len(compiled['records'])==3
for r in compiled['records']:assert sha(ROOT/r['path'])==r['sha256'],r['path']
for n,h in compiled['sourceInputs'].items():assert sha(ROOT/n)==h,n
proofs=['docs/qa-r79-ui-fixes/static-'+n+'-reviewed' for n in ['inventory','journal','system','stats']]+['docs/qa-r79-reviewed-tooltips/static-tooltip-content']
for n in proofs:
 d=read(n+'.json');assert not d.get('sourcesChangedDuringRender',[])
 for name,h in d['sourceSha256'].items():assert sha(ROOT/name)==h,(n,name)
 assert sha(ROOT/(n+'.png'))==d['pngSha256'],n
protected=[n for n in base if n.startswith(('native/OuroborosHUD/','runtime/41-Ouroboros-HUD/'))]
rasters=[n for n in base if n.startswith(('runtime/','installer/','PC-Preview/','authoring/')) and Path(n).suffix.lower() in ('.png','.jpg','.jpeg','.webp','.dds')]
for n in protected+rasters:assert sha(ROOT/n)==base[n]['sha256'],n
save('docs/qa-r79-reviewed/preservation.json',{'passed':True,'protectedHudFiles':len(protected),'unchangedPriorRasters':len(rasters),'baseline':'Delivered R79 version 7'})
L=read('authoring/approved-inventory-layout-r79.json');assert [L['grid']['columns'],L['grid']['visibleRows'],L['grid']['totalCells'],L['grid']['baseCells']]==[17,9,153,77];assert L['grid']['cell']==36.60172294117647
changes=['General Stats moved under System; six top tabs, with System selected while browsing stats',
 'Journal renamed Quests; two-page quest book with native quest records and objectives',
 'Selected tab rises; all tab icons and portrait photos keep their original proportions',
 '153 slots in 17 columns by 9 rows,77 usable and76 padlocked; original cell dimensions and viewport scale unchanged',
 'Distorted grid ornament removed; outer inventory frame ends22 authored units below the final row',
 'Compact inventory character sheet, consistent labels/values and18/16-unit tooltip hierarchy',
 'System and General Stats use independent proportional panel frames',
 'Content changes exclude stationary navigation, metal frames, book paper and background art from transition targets']
v={'revision':'R79','version':'R79 reviewed menus and fixed153-slot grid','passed':True,'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),
 'scope':'Source C++/JS/AS2 fixtures and compiled Scaleform; static source renders with sample data. No live browser, GPU or Skyrim rendering claim.',
 'changes':changes,'behavior':{'visibleGrid':[17,9],'totalCells':153,'baseCapacity':77,'initialPadlocks':76,'cellSize':L['grid']['cell'],'cellSizeUnchanged':True,'paging':False,'gridScrolling':False,'ornamentalGridFrame':False,'outerFrameGap':22,'topTabs':['Inventory','Magic','Perk Tree','Map','Quests','System'],'statsRoute':'System > General Stats','selectedTabRaises':True,'selectedPortraitPhotoResizes':False,'fogScope':'changing content; stationary frames/navigation/paper excluded','overflowAccess':'Excess item records retained; free slots required to display them.'},
 'gates':{k:{'passed':True,'report':n} for k,n in gates.items()},'javascriptTests':count,'nativeUnitTargets':read(gates['nativeUnitChecks'])['cases'],'compiledScaleformAdapters':3,
 'protectedHudFiles':len(protected),'unchangedPriorRasters':len(rasters),'sourceRenderProofs':[n+'.png' for n in proofs],
 'windowsNativeBuilt':False,'browserRendered':False,'gpuRendered':False,'skyrimTested':False,
 'browserLimitation':'Local browser launch unavailable; cloud browser local-file policy blocked access. No bypass attempted.',
 'remainingGates':['Build native DLLs and extract game fonts with RUN-ME.bat on Windows','Verify menu/gamepad focus, fonts, portrait captures and transitions in Skyrim','Inspect actual Silver/Crimson preview and in-game layout; current images are static source fixtures'],
 'externalArchiveValidation':'Packager checks all ZIP CRCs and each source-entry SHA256, plus512MiB per-file limit.'}
save('docs/qa-r79/verification.json',v)
m=read('SOURCE-MANIFEST.json');m['recorded_verification']=v;m['reviewed_menu_correction']={'changes':changes,'report':'docs/qa-r79/verification.json'};save('SOURCE-MANIFEST.json',m)
readme='''OUROBOROS UI R79 — QUESTS, SYSTEM STATS AND FIXED GRID

CURRENT UPDATE
General Stats is an option in System, with Back to System. It is no longer a
separate top tab. The header has Inventory, Magic, Perk Tree, Map, Quests and
System. The selected tab rises; Inventory lowers when inactive. Icon heads keep
their proportions. Character stats remain beside the inventory.

The inventory has exactly153 slots in17 columns and9 complete rows:77 usable
and76 padlocked initially (the closest half for an odd total). Cell dimensions
and viewport scaling are unchanged. The stretched ornamental grid frame is
removed; the thin square lattice remains. The outer inventory frame ends just
below the last row. There is no empty dark panel beneath the grid, no inventory
pages and no grid scrolling. Other menus retain their full reading area.

Portrait selection moves the face upwards without resizing or stretching it.
The character arch/model/socket group is scaled uniformly. Compact stat cards
and resistances use independent slim frames. Tooltip titles/body use18/16-unit
sizes; ordinary menu labels/values use a consistent hierarchy.

Journal is now Quests, laid out as an open book: live quest list on the left,
selected quest description/objectives on the right. System and General Stats
have independently fitted panel borders. Changing content owns transitions;
frames, navigation, paper and fixed artwork are excluded from local morphs.
The existing transition preference/timing and full-menu lifecycle remain.

CAPACITY
The grid has finite space. Excess or oversized inventory records are retained,
but require free slots before they can appear. They are not deleted, paged or
made smaller. The main-grid overflow footer is removed to avoid blank space.
Quest Items/Keys still use the side book and fixed6x3 tray. Party LT/RT and
right-stick rotation are preserved. Verify old-save migration in Skyrim.

FILES AND BUILD
Extract ALL FIVE Source_Part_*_of_05.zip archives to the same destination.
Together they create one complete Ouroboros_UI_R79 source folder; no older
source is required. Each part is an ordinary ZIP.

Update.zip is cumulative for a COMPLETE R75/R76/R77/R78 or earlier R79 source
folder. Extract beside RUN-ME.bat, replacing matching files.

Open PC-Preview/START.html from the complete folder. Run RUN-ME.bat on Windows
to compile native plugins, extract game fonts and create:
dist/Ouroboros_UI_R79_Weathered_Silver_FOMOD.zip
Install that generated FOMOD through your mod manager. These downloads are
source packages, not prebuilt Skyrim installs.

VERIFICATION AND LIMITS
Current evidence: docs/qa-r79/verification.json. JavaScript checks, portable
native C++ fixtures, actual AS2 adapter functions, compiled Scaleform and source
layout renders are checked. All supplied raster artwork and protected HUD files
retain their prior hashes. Static images are labelled SAMPLE / NOT IN-GAME.
The browser policy blocked local-preview access; no live capture was obtained.
Windows DLL compilation, real fonts, GPU animation and Skyrim acceptance remain
pending. The source contains the implemented changes, not an in-game guarantee.

The native inventory/Magic/Perks remain ImGui/DX11; Quests/System/Stats remain
Skyrim/SkyUI Scaleform. HUD/dialogue remain PrismaUI. No inventory port is claimed.
The vanilla map and its existing containment/input behavior are retained.
Runtime raster assets remain at most2560px. Historical reports are retained for
provenance; only verification.json identifies the current checked evidence.

AUTHORING
approved-inventory-layout-r79.json controls placement. Use its generator before
rebuilding preview embeds and Scaleform. Shared fit and tooltip frames have
separate contracts. Newly generated SVG proof intermediates are omitted from
shipping archives; the PNGs, hash records and repeatable render scripts remain.
'''
(ROOT/'README-R79.txt').write_text(readme)
p=ROOT/'README.md';s=p.read_text();s=re.sub(r'^Current correction:[^\n]+','Current correction: General Stats under System; Quests book; raised selected tabs;153 cells in17x9 at unchanged size; no grid ornament, lower empty panel, pages or scrolling. See README-R79.txt for build instructions and verification limits.',s,count=1,flags=re.M);p.write_text(s)
(ROOT/'docs/qa-r79/BUILD-VALIDATION.md').write_text(f'# R79 reviewed-menu source checks\n\n{count} JavaScript tests, {v["nativeUnitTargets"]} native test targets and three compiled Scaleform adapters pass. Current reports and explicit runtime limits are recorded in verification.json. Static proof images use sample data and do not show a running game or browser.\n')
p=ROOT/'R71-REPAIR-MANIFEST.json';m=json.loads(p.read_text());entries={r['path']:r for r in m['changedFiles'] if (ROOT/r['path']).is_file()}
for f in ROOT.rglob('*'):
 if not f.is_file() or '__pycache__' in f.parts or f.suffix in ('.pyc','.pyo','.tmp'):continue
 n=f.relative_to(ROOT).as_posix()
 if n in ('SOURCE-MANIFEST.json','SOURCE-FILES-SHA256.json','R71-REPAIR-MANIFEST.json'):continue
 h=sha(f)
 if n in entries:entries[n].update(sha256=h,bytes=f.stat().st_size)
 elif n not in base or base[n]['sha256']!=h:entries[n]={'path':n,'sha256':h,'bytes':f.stat().st_size,'previousSha256':base.get(n,{}).get('sha256')}
m['changedFiles']=sorted(entries.values(),key=lambda r:r['path']);m['reviewedMenus']=changes;p.write_text(json.dumps(m,indent=2)+'\n')
print(json.dumps({'passed':True,'javascriptTests':count,'nativeTargets':v['nativeUnitTargets'],'compiledAdapters':3,'proofs':len(proofs),'protectedHudFiles':len(protected),'unchangedRasters':len(rasters)}))
