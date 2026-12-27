"""Verify the current loading/message/HUD correction and record its limits."""
from pathlib import Path
import argparse,datetime,hashlib,json,re
ROOT=Path(__file__).resolve().parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(n):return json.loads((ROOT/n).read_text())
def save(n,v):(ROOT/n).write_text(json.dumps(v,indent=2)+'\n')
p=argparse.ArgumentParser();p.add_argument('--baseline',type=Path,required=True);a=p.parse_args()
base=json.loads(a.baseline.read_text())['files'];out='docs/qa-r79-loading/'
def tap(name):
 s=(ROOT/out/name).read_text();assert re.search(r'^# fail 0$',s,re.M),name
 return int(re.search(r'^# pass (\d+)$',s,re.M)[1])
javascript=tap('integration-tests.log');caustics=tap('caustics-tests.log')
portable=read(out+'portable-checks.json');assert portable['passed'] and portable['nativeCompassPassed']
for n,h in portable['sourceSha256'].items():assert sha(ROOT/n)==h,n
compiled=read('docs/qa-r71/scaleform-build.json')
assert compiled['compilationPerformedDuringRepair'] and len(compiled['records'])==3
for r in compiled['records']:assert sha(ROOT/r['path'])==r['sha256'],r['path']
for n,h in compiled['sourceInputs'].items():assert sha(ROOT/n)==h,n
proofs=[]
for mode in ['loading','message','dialogue','hud','main-load']:
 n=out+'static-'+mode+'-loading-review';d=read(n+'.json')
 for f,h in d['sourceSha256'].items():assert sha(ROOT/f)==h,(n,f)
 for f,h in d['assets'].items():assert sha(ROOT/f)==h,(n,f)
 assert sha(ROOT/(n+'.png'))==d['pngSha256'];proofs.append(n+'.png')

# Existing pixel artwork is immutable for this correction. The requested dark
# landscape is one new image, and compass art reuses existing crops in SWFs.
rasters=[n for n in base if n.startswith(('runtime/','installer/','PC-Preview/','authoring/')) and Path(n).suffix.lower() in ('.png','.jpg','.jpeg','.webp','.dds')]
allowed_hud={'native/OuroborosHUD/src/NativeCompassRules.h','native/OuroborosHUD/src/main.cpp','native/OuroborosHUD/tests/native_compass.cpp'}
hud=[n for n in base if n.startswith(('native/OuroborosHUD/','runtime/41-Ouroboros-HUD/')) and n not in allowed_hud]
water=[n for n in base if n.startswith(('runtime/','PC-Preview/','authoring/theme/')) and any(t in n.lower() for t in ['caustic','waterclock','waterrestore'])]
inventory=['authoring/approved-inventory-layout-r79.json','authoring/inventory-fit-r79.json','native/GridInventory/src/ui/OuroborosInventoryLayout79.h','native/GridInventory/src/ui/OuroborosInventoryFit79.h','native/GridInventory/src/ui/OuroborosFogMorph.cpp','native/GridInventory/src/ui/OuroborosTooltipContent79.h']
for n in set(rasters+hud+water+inventory):assert n in base and sha(ROOT/n)==base[n]['sha256'],n
L=read('authoring/approved-inventory-layout-r79.json')
assert [L['grid']['columns'],L['grid']['visibleRows'],L['grid']['totalCells'],L['grid']['baseCells']]==[17,9,153,77]
assert L['grid']['cell']==36.60172294117647
contract=read('authoring/loading-review-r79.json');assert sha(ROOT/contract['background'])==contract['backgroundSha256']
preservation={'passed':True,'baseline':'Delivered R79 version 8','unchangedPriorRasters':len(rasters),'unchangedOtherHudFiles':len(hud),'authorizedCompassChanges':sorted(allowed_hud),'unchangedCausticInputs':water,'unchangedInventoryAndFogInputs':inventory}
save(out+'preservation.json',preservation)
changes=[
 'Dark imagegen landscape under the unchanged native MistMenu model and existing animated caustics',
 'Loading model remains left; level/XP upper left, location upper right, lore right and spinner lower right',
 'Normal and adaptive confirmations use the agreed weathered silver triquetra frame and slim selection flourish',
 'Main crescent is uniformly inset with no mismatched clipping mask; long save titles wrap at a readable fixed size',
 'Offline dialogue tavern backdrop removed; speech, portrait and reply frames have readable proportional corners',
 'Quest tracker uses consistent readable Roman type without decorative tails or a filled backdrop',
 'Compass uses a slim weathered silver rail and proportional knot terminals without the old box/bevel',
 'Changed-content transitions exclude stationary frames, background, main plaque, water and standing controls',
 'Prior 153-slot fixed grid, Quests tab, System > General Stats and proportional portrait changes retained']
v={'revision':'R79','version':'R79 loading, message and HUD review','passed':True,'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),
 'scope':'Source fixtures, portable native compass rules, compiled Scaleform and labelled static source layouts. No live browser, GPU or Skyrim rendering claim.',
 'changes':changes,'loading':contract,'behavior':{'visibleGrid':[17,9],'totalCells':153,'baseCapacity':77,'initialPadlocks':76,'cellSize':L['grid']['cell'],'cellSizeUnchanged':True,'paging':False,'gridScrolling':False,'statsRoute':'System > General Stats','topTabs':['Inventory','Magic','Perk Tree','Map','Quests','System'],'causticsPreserved':True,'transitionScope':'changing content; stationary frames and standing controls excluded'},
 'javascriptTests':javascript,'causticsTests':caustics,'portableNativeCompassPassed':True,'compiledScaleformAdapters':3,
 'evidence':{'javascript':out+'integration-tests.log','caustics':out+'caustics-tests.log','native':out+'portable-checks.json','compiled':'docs/qa-r71/scaleform-build.json','preservation':out+'preservation.json'},
 'sourceRenderProofs':proofs,'unchangedPriorRasters':len(rasters),'unchangedOtherHudFiles':len(hud),
 'historicalHarnessNote':'The superseded R39 caustic harness omits MaterialMain/Intro/Loading clips and fails during fixture construction. The current R40/R70 harness passes all six lighting/receiver tests with unchanged production sources. Its failure log is retained as legacy-r39-harness-tests.log.',
 'windowsNativeBuilt':False,'browserRendered':False,'gpuRendered':False,'skyrimTested':False,
 'browserLimitation':'Local launch unavailable; cloud browser local-file policy blocked access. No bypass attempted.',
 'remainingGates':['Build native DLLs and extract game fonts with RUN-ME.bat on Windows','Verify actual 3D model, caustic lighting, menu transitions, dialog callbacks and gamepad focus in Skyrim','Static proof renders use sample text, sample thumbnails and a 2D model fixture; they are not preview screenshots'],
 'archiveValidation':'Packager checks every ZIP CRC and source-entry SHA256 and enforces a 512 MiB per-file limit.'}
save('docs/qa-r79/verification.json',v)
m=read('SOURCE-MANIFEST.json');m['recorded_verification']=v;m['loading_message_correction']={'changes':changes,'report':'docs/qa-r79/verification.json'};save('SOURCE-MANIFEST.json',m)

readme='''OUROBOROS UI R79 — LOADING, MESSAGE FRAMES AND HUD CORRECTIONS

CURRENT UPDATE
Loading uses a new darker generated Nordic landscape. The native MistMenu
3D model stays on the left. Level/XP remains upper left, location upper right,
lore sits on the right and the spinner stays lower right. The original animated
caustic field, 20-second clock, Silver/Crimson tinting and fitted metal receivers
are preserved. The new image is 1672 x 941 pixels, fitted uniformly; it has not
been upscaled or falsely labelled a native 2K image.

Ordinary and adaptive message boxes now use the agreed weathered silver frame
with triquetra corners. The selected action uses the existing slim flourish
instead of an empty plaque. Main-menu crescent corners no longer use the
mismatched clipping polygon; the entire piece is uniformly inset. Save titles
wrap at a fixed readable size instead of cutting off or sliding sideways.

The baked Hulda/tavern backdrop is removed from the offline dialogue fixture.
The installed dialogue still reveals the live game world. Speech, portrait
and reply frames use proportional, more visible silver corners. The portrait
keeps its aspect ratio. Quest tracking uses consistent readable Roman type,
without decorative tails or a filled panel. The compass uses a slim weathered
rail and knot terminals instead of the heavy rectangular border.

Content changes preserve standing frames, navigation, background and water.
Only changing content enters local transitions. Existing full-menu opening
and closing behaviour remains; the caustic clock is not restarted by lore edits.

PREVIOUS CORRECTIONS RETAINED
General Stats is under System, with Back to System. Top tabs are Inventory,
Magic, Perk Tree, Map, Quests and System. The selected tab rises. Quests uses
the two-page book layout, with the list left and selected details right.

The inventory is exactly 153 slots, 17 columns by 9 rows: 77 usable and 76
padlocked initially. Cell size and viewport scale are unchanged. There are
no inventory pages or grid scrolling. The distorted ornamental grid frame is
removed and the outer border ends just below the final row. Excess item
records are retained and need free space before they can appear. Quest Items
and Keys retain their side storage. Portraits remain proportional; tooltips
retain their compact 18/16-unit hierarchy and item colours.

FILES AND BUILD
Extract ALL FIVE Source_Part_*_of_05.zip archives to the same destination.
Together they reconstruct the complete Ouroboros_UI_R79 source folder, with
no earlier source needed. Each part is an ordinary ZIP.

Update.zip is cumulative for a COMPLETE R75/R76/R77/R78 or earlier R79 source
folder. Extract beside RUN-ME.bat and replace matching files.

Open PC-Preview/START.html from the complete folder. Run RUN-ME.bat on Windows
to compile native plugins, extract game fonts and generate:
dist/Ouroboros_UI_R79_Weathered_Silver_FOMOD.zip
Install the generated FOMOD through your mod manager. These downloads are
source packages, not prebuilt Skyrim installs.

VERIFICATION AND LIMITS
Current evidence is docs/qa-r79/verification.json. 67 JavaScript menu/layout
tests and 6 current caustics/receiver tests pass, along with the portable native
compass tests and three compiled Scaleform adapters. Existing raster assets
are unchanged; the dark landscape is new. Static source layouts are in
docs/qa-r79-loading and clearly labelled SAMPLE DATA / NOT A LIVE PREVIEW.
They are useful for spacing and frame checks, not GPU or Skyrim validation.

Windows DLL compilation, game fonts, native 3D rendering, controller callbacks
and actual caustics/morph appearance still require an in-game check. Browser
preview access was blocked in this environment; no live capture was obtained.
Historical reports remain for provenance; verification.json identifies current
evidence and limitations. The superseded R39 lighting fixture omits receiver
clips; its failure is recorded, while the current R40/R70 fixture passes.

AUTHORING
Approved inventory placement, frame contracts and loading-review-r79.json are
retained with repeatable build and source-render scripts. Large generated SVG
proof intermediates are omitted; PNGs and their source/asset hashes are included.
The native inventory/Magic/Perks remain ImGui/DX11; Quests/System/Stats remain
Skyrim/SkyUI Scaleform. HUD/dialogue remain PrismaUI. No platform port is claimed.
'''
(ROOT/'README-R79.txt').write_text(readme)
q=ROOT/'README.md';s=q.read_text();s=re.sub(r'^Current correction:[^\n]+','Current correction: dark generated loading landscape with native model and caustics retained; agreed message frame; complete crescent corners, wrapped save names, dialogue frames, readable quest tracker and slim compass. Prior fixed 153-slot grid and System > General Stats are preserved. See README-R79.txt for build instructions and verification limits.',s,count=1,flags=re.M);q.write_text(s)
(ROOT/'docs/qa-r79/BUILD-VALIDATION.md').write_text(f'# R79 loading/message source checks\n\n{javascript} JavaScript menu tests, {caustics} current caustics tests, portable native compass tests and three compiled Scaleform adapters pass. Current reports and runtime limitations are recorded in verification.json. Five static proof layouts use sample data; they are not browser or Skyrim captures.\n')
q=ROOT/'R71-REPAIR-MANIFEST.json';m=json.loads(q.read_text());entries={r['path']:r for r in m['changedFiles'] if (ROOT/r['path']).is_file()}
for f in ROOT.rglob('*'):
 if not f.is_file() or '__pycache__' in f.parts or f.suffix in ('.pyc','.pyo','.tmp'):continue
 n=f.relative_to(ROOT).as_posix()
 if n in ('SOURCE-MANIFEST.json','SOURCE-FILES-SHA256.json','R71-REPAIR-MANIFEST.json'):continue
 h=sha(f)
 if n in entries:entries[n].update(sha256=h,bytes=f.stat().st_size)
 elif n not in base or base[n]['sha256']!=h:entries[n]={'path':n,'sha256':h,'bytes':f.stat().st_size,'previousSha256':base.get(n,{}).get('sha256')}
m['changedFiles']=sorted(entries.values(),key=lambda r:r['path']);m['loadingMessageReview']=changes;q.write_text(json.dumps(m,indent=2)+'\n')
print(json.dumps({'passed':True,'javascriptTests':javascript,'causticsTests':caustics,'compiledAdapters':3,'proofs':len(proofs),'unchangedRasters':len(rasters),'otherHudFilesUnchanged':len(hud)}))
