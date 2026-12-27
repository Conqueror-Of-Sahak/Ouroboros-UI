"""Fail a compact release if cleanup leaves broken asset/installer references."""
from pathlib import Path
import json,re,hashlib,subprocess,xml.etree.ElementTree as ET
from PIL import Image
from html.parser import HTMLParser
class Dependencies(HTMLParser):
 def __init__(self):super().__init__();self.urls=[]
 def handle_starttag(self,tag,attrs):
  if tag in ("script","link"):
   a=dict(attrs);url=a.get("src",a.get("href"))
   if url:self.urls.append(url)
R=Path(__file__).resolve().parents[1]
report={'previewAssets':0,'installerArt':0,'rasterFiles':0,'passed':False}
# R79 keeps the existing compact budget for every legacy image. Only the
# approved, shared 3840x2160 silver frame and its runtime copies may exceed it.
frame_roots=(
 'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r77',
 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r77',
 'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets/r77',
)
frame_copies={folder+'/frame-inner.png' for folder in frame_roots}
frame_masters=frame_copies|{'authoring/approved-silver-r79/frame-inner.png'}
frame_hashes=set();maximum_raster_edge=0;four_k=[]
for edition in ('Silver','Crimson'):
 p=R/f'PC-Preview/Ouroboros_{edition}_Fix62_PC_Preview.html';s=p.read_text();data=json.loads(re.search(r'<script id="embedded" type="application/json">(.*?)</script>',s,re.S)[1])
 for assets in [data['assets'],data['hud']['assets'],data['dialogue']['assets']]:
  for name,url in assets.items():
   if not isinstance(url,str) or url.startswith(('data:','https:','http:')):continue
   assert (p.parent/url).resolve().is_file(),(edition,name,url)
   report['previewAssets']+=1
 # External script/styles are actual browser dependencies, unlike inert
 # historical source labels in embedded strings.
 parser=Dependencies();parser.feed(s)
 for url in parser.urls:
  if url.startswith(('http:','https:','data:')):continue
  assert (p.parent/url.split('?')[0]).resolve().is_file(),(edition,url)
 for retired in ['preview-assets/concepts-v2/','../installer/options/material-crimson-silver/']:
  assert retired not in s,(edition,retired)
spec=json.loads((R/'build-tools/FixedPackage.json').read_text())
for group in spec['installer']['groups']:
 for choice in group['options']:
  folder=R/'installer'/choice['source'];assert folder.is_dir(),folder
  for rel in choice.get('assetFiles',[]):
   assert (folder/rel).is_file(),(choice['id'],rel)
   report['installerArt']+=1
xml=ET.parse(R/'installer/fomod/ModuleConfig.xml')
for image in xml.findall('.//image'):
 assert (R/'installer'/image.attrib['path'].replace('\\','/')).is_file(),image.attrib
for name in ['installer/options/material-crimson-silver','installer/fomod/images/fix62/crimson-silver','native/OuroborosHUD/mod/PrismaUI/views/OuroborosHUD','runtime/40-Slim-HUD']:
 assert not (R/name).exists(),name
for p in R.rglob('*'):
 if p.is_file() and p.suffix.lower() in ('.png','.jpg','.jpeg','.webp','.dds','.tga'):
  rel=p.relative_to(R).as_posix()
  with Image.open(p) as im:
   maximum_raster_edge=max(maximum_raster_edge,max(im.size))
   if rel in frame_masters:
    assert im.size==(3840,2160) and im.mode=='RGBA',(p,im.size,im.mode)
    assert im.getchannel('A').getextrema()==(0,255),(p,'frame lost transparency')
    frame_hashes.add(hashlib.sha256(p.read_bytes()).hexdigest());four_k.append(rel)
   else:assert max(im.size)<=2560,(p,im.size)
  report['rasterFiles']+=1
assert frame_copies<=set(four_k),'Missing 4K runtime frame copies: '+str(frame_copies-set(four_k))
assert len(frame_hashes)==1,'The approved shared frame changed between consumers'
inv=json.loads((R/'authoring/concept-inventory-r62.json').read_text())
assert (inv['grid']['logicalColumns'],inv['grid']['visibleRows'],inv['grid']['cell'])==(17,14,42.25)
# Dynamic SVG URLs do not appear in the preview's static asset map. Exercise
# the actual tooltip resolver so deduplication cannot orphan its backing plate.
tooltips=subprocess.run(['node','--test',str(R/'tests/tooltip-reference-r74.test.cjs')],capture_output=True,text=True)
assert tooltips.returncode==0,tooltips.stdout+tooltips.stderr
report['activeTooltipAssetChecks']=True
report.update(passed=True,inventoryCell=42.25,inventoryRows=14,maximumRasterEdge=maximum_raster_edge,
              legacyMaximumRasterEdge=2560,approved4KFrames=sorted(four_k),
              sharedFrameCopiesIdentical=True,browserRendered=False,skyrimTested=False)
(R/'docs/qa-r72').mkdir(exist_ok=True,parents=True)
(R/'docs/qa-r72/compact-validation.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
