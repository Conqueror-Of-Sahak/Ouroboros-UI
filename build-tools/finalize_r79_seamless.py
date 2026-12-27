"""Aggregate completed R79 source checks before building the deliverable ZIPs."""
from pathlib import Path
import argparse,datetime,hashlib,json,re
ROOT=Path(__file__).resolve().parents[1]
def read(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def save(p,data):p.write_text(json.dumps(data,indent=2)+'\n')
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--baseline',type=Path,required=True);args=parser.parse_args()
 baseline=read(args.baseline)['files'];qa=ROOT/'docs/qa-r79-seamless'
 gates={
  'lockedCellPainter':'docs/qa-r79-correction/locked-slots-native.json',
  'gridRuntime':'docs/qa-r79-correction/inventory-runtime-contract.json',
  'packing':'docs/qa-r79-no-scroll/packing.json',
  'nativeUnitTests':'docs/qa-r79-no-scroll/native-unit-tests.json',
  'keyInput':'docs/qa-r79-gem-tooltip/grid-key-input-contract.json',
  'fixedNavigation':'docs/qa-r79-menu-fixes/native-navigation.json',
  'sharedMenuFit':'docs/qa-r79-menu-fixes/shared-menu-layout.json',
  'navigationOwner':'docs/qa-r79-ui-fixes/navigation-owner.json',
  'scaleformContent':'docs/qa-r79-shared-shell/scaleform-shared-menu.json',
  'vanillaMap':'docs/qa-r79-seamless/vanilla-map.json',
  'tooltipContent':'docs/qa-r79-gem-tooltip/tooltip-native-contract.json',
  'tooltipArtwork':'docs/qa-r79-gem-tooltip/art-geometry.json',
  'backgroundSeal':'docs/qa-r79-outer-frame/background-seal-alpha.json',
  'textureLimit':'docs/qa-r79-2k/texture-audit.json',
  'exactCompiledFrame':'docs/qa-r79-ui-fixes/scaleform-outer-frame.json',
 }
 for key,name in gates.items():
  d=read(ROOT/name);assert d.get('passed') is True or d.get('status')=='pass',(key,name)
 log=(qa/'integration-tests.log').read_text();assert re.search(r'^# fail 0$',log,re.M)
 count=int(re.search(r'^# pass (\d+)$',log,re.M)[1])
 compiled=read(ROOT/'docs/qa-r71/scaleform-build.json')
 assert compiled['compilationPerformedDuringRepair'] and len(compiled['records'])==3
 for entry in compiled['records']:assert sha(ROOT/entry['path'])==entry['sha256']
 for name,h in compiled['sourceInputs'].items():assert sha(ROOT/name)==h,name
 proofs=['docs/qa-r79-ui-fixes/static-inventory-fixed-cells','docs/qa-r79-ui-fixes/static-inventory-fixed-storage','docs/qa-r79-gem-tooltip/static-tooltip-content']
 for name in proofs:
  d=read(ROOT/(name+'.json'))
  assert not d.get('sourcesChangedDuringRender',[])
  for source,h in d['sourceSha256'].items():assert sha(ROOT/source)==h,(name,source)
  assert sha(ROOT/(name+'.png'))==d['pngSha256']
 protected=[n for n in baseline if n.startswith(('native/OuroborosHUD/','runtime/41-Ouroboros-HUD/'))]
 rasters=[n for n in baseline if n.startswith(('runtime/','installer/','PC-Preview/','authoring/')) and Path(n).suffix.lower() in ('.png','.jpg','.jpeg','.webp','.dds')]
 for name in protected+rasters:assert sha(ROOT/name)==baseline[name]['sha256'],name
 save(qa/'preservation.json',{'passed':True,'protectedHudFiles':len(protected),'unchangedPriorRasters':len(rasters),'rasterRepainting':False,'source':'Previously delivered R79 version 6'})
 layout=read(ROOT/'authoring/approved-inventory-layout-r79.json');assert layout['grid']['columns']==14 and layout['grid']['visibleRows']==11 and layout['grid']['totalCells']==153 and layout['grid']['baseCells']==77 and layout['grid']['cell']==36.60172294117647
 old=read(ROOT/'docs/qa-r79/verification.json')
 changes=['Seven stationary tabs and one supplied outer frame across tabbed menus',
  '153 slots:77 initially usable and76 padlocked; original cell dimensions preserved by removing rows',
  'No inventory pages, scrolling or content-driven scaling; excess records retained and counted until free space is available',
  'Original Ouroboros snake for the player party tile; right face clipped beneath its actual portrait aperture',
  'Four unchanged supplied gemmed tooltip PNGs, slimmer proportional frames, one divider beneath the title',
  'Content-sized cards, readable wrapping, no empty rows, bounded content scrolling, hover over the character and Full Details model retained',
  'Real Skyrim map visible through the shared aperture; original footer retained; covered map areas reject complete mouse/gamepad-A press pairs',
  'Offline map preview explicitly labels the native-game surface; no fictional terrain or travel actions']
 verification={'revision':'R79','version':'R79 — fixed shared shell, no-scroll grids, gem tooltips and vanilla map',
  'passed':True,'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),
  'scope':'Source C++/JS/AS2 fixtures, supplied art identity and compiled Scaleform. No Windows native DLL, browser/Ultralight or Skyrim runtime claim.',
  'outerFrame':old['outerFrame'],'reference':old['reference'],
  'gates':{k:{'passed':True,'report':v}for k,v in gates.items()},'changes':changes,
  'behavior':{'visibleGrid':[14,11],'lastRowCells':13,'baseCapacity':77,'maximumCapacity':153,'initialVisibleLocks':76,'cellSizeUnchanged':True,'referenceCell':36.60172294117647,
   'gridScrolling':False,'storageScrolling':False,'wheelPaging':False,'gridPaging':False,'contentDrivenScaling':False,'overflowAccess':'Excess records retained and counted; visible access requires free slots. In-game migration remains pending.',
   'allSevenTabsStationary':True,'allTabbedMenusUseSameFrame':True,'playerPartySnake':True,'rightPortraitFrameOverFace':True,
   'tooltipSizing':'Content-based, empty fields omitted, readable wrapping; content scrolls at available height',
   'tooltipDividerCount':1,'tooltipDividerPosition':'Below title','suppliedGemFramesUnchanged':True,
   'exquisiteFrame':'Supplied blue frame with original Exquisite rarity text; no purple artwork supplied',
   'hoverOverCharacter':True,'fullDetailsRetainsNativeModel':True,'vanillaMap':True,
   'mapPresentation':'Native map revealed through shared aperture; exterior masked, original footer fit inside; engine coordinates unchanged',
   'prismaInventoryPorted':False,'allRuntimeRastersAtMost2560':True},
  'sourceRenderProofs':[n+'.png'for n in proofs],
  'windowsNativeBuilt':False,'browserRendered':False,'gpuRendered':False,'skyrimTested':False,
  'remainingGates':['Run RUN-ME.bat on Windows to compile native DLLs and extract game fonts',
   'Review Silver and Crimson in the browser and installed Skyrim',
   'Verify world/local map, location search, map edges, mouse/gamepad, pan/zoom and travel confirmation in Skyrim',
   'Inventory remains native; a PrismaUI inventory migration has not been implemented'],
  'externalArchiveValidation':{'report':'Ouroboros_UI_R79_Package_Checks.json','scope':'CRC and every entry SHA256 are checked by the packager after source finalization.'}}
 verification['gates'].update(preview={'passed':True,'tests':count,'report':'docs/qa-r79-seamless/integration-tests.log'},
  scaleformBuild={'passed':True,'entries':3,'report':'docs/qa-r71/scaleform-build.json'},
  preservation={'passed':True,'report':'docs/qa-r79-seamless/preservation.json'})
 save(ROOT/'docs/qa-r79/verification.json',verification)
 m=read(ROOT/'SOURCE-MANIFEST.json');m['recorded_verification']=verification;m['seamless_menu_correction']={'changes':changes,'report':'docs/qa-r79/verification.json'};save(ROOT/'SOURCE-MANIFEST.json',m)
 p=ROOT/'README.md';s=p.read_text();s=re.sub(r'^Current correction:[^\n]+','Current correction: 153 slots with77 usable/76 padlocked, unchanged cell dimensions, no grid pages or scrolling, stationary tabs and shared outer frame, corrected portraits, supplied gem tooltips and vanilla-map containment. Read `README-R79.txt` for build instructions and runtime limits.',s,count=1,flags=re.M);p.write_text(s)
 (ROOT/'docs/qa-r79/BUILD-VALIDATION.md').write_text(f'''# R79 shared-menu source update

Current evidence: `verification.json`. {count} combined JavaScript checks pass.
Native fixtures check fixed-cell packing and input, complete key events, fixed
navigation, portraits and 270 tooltip layout/painter cases. Seven visible-stage
map fits match native pixel apertures; complete input pairs and original footer
callbacks are checked. Three Scaleform adapters were rebuilt with MTASC 1.14.
Static images execute production geometry, include sample data and are labelled.

All {len(protected)} protected HUD files and {len(rasters)} previous raster assets
retain their original hashes. Supplied tooltip and outer-frame pixels are not
repainted. Existing inner reference art keeps its actual source resolution.

Windows DLL compilation, game fonts, browser/Ultralight and installed Skyrim
acceptance remain pending. In particular verify world/local-map search,
mouse/gamepad, pan/zoom and fast-travel confirmation. Inventory is still native;
HUD and dialogue use PrismaUI. See `../PRISMAUI-R79-ARCHITECTURE.md`.

The packager separately validates all ZIP CRCs and per-entry hashes. All five
parts form one complete source tree. RUN-ME.bat builds the installable FOMOD.
''')
 p=ROOT/'R71-REPAIR-MANIFEST.json';m=read(p);entries={v['path']:v for v in m['changedFiles']if (ROOT/v['path']).is_file()}
 for file in ROOT.rglob('*'):
  if not file.is_file() or '__pycache__' in file.parts or file.suffix in ('.pyc','.pyo','.tmp'):continue
  name=file.relative_to(ROOT).as_posix()
  if name in ('SOURCE-MANIFEST.json','SOURCE-FILES-SHA256.json','R71-REPAIR-MANIFEST.json'):continue
  h=sha(file)
  if name in entries:entries[name].update(sha256=h,bytes=file.stat().st_size)
  elif name not in baseline or baseline[name]['sha256']!=h:entries[name]={'path':name,'sha256':h,'bytes':file.stat().st_size,'previousSha256':baseline.get(name,{}).get('sha256')}
 m['changedFiles']=sorted(entries.values(),key=lambda v:v['path']);m['seamlessMenuCorrection']=changes;save(p,m)
 print(json.dumps({'passed':True,'javascriptTests':count,'compiledAdapters':3,'currentProofs':len(proofs),'protectedHudFiles':len(protected),'unchangedPriorRasters':len(rasters)}))
if __name__=='__main__':main()
