"""Delivery and geometry checks; deliberately does not fabricate UI screenshots."""
from pathlib import Path
from PIL import Image
import hashlib,json,re
R=Path(__file__).resolve().parents[1]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
backgrounds=json.loads((R/'authoring/background-generation-r75.json').read_text())
seen=set()
for entry in backgrounds['assets']:
 assert entry['sha256'] not in seen,'A distinct replacement reused another background'
 seen.add(entry['sha256'])
 for name in entry['installed']:
  p=R/name;assert sha(p)==entry['sha256'],name
  with Image.open(p) as im:
   im.load();assert im.size==(1672,941),name
   if 'A' in im.getbands():assert im.getchannel('A').getextrema()==(255,255),name
# Prisma material styles must be byte-identical to the newly generated masters.
for p in (R/'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets/book-covers').glob('*-material.png'):
 assert sha(p)==sha(R/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/book-covers'/p.name)
# All lettering remains complete inside its destination and on the button axis.
title=json.loads((R/'authoring/title-alignment-r75.json').read_text())
assert title['axis']==60+235/2
for part in title['parts']:
 x,y,w,h=part['source'];dx,dy,dw,dh=part['destination']
 assert dx+dw/2==title['axis'] and dw==w and dh==h
 for poly in part['keep']:
  assert all(x<=px<=x+w and y<=py<=y+h for px,py in poly)
  if part['key']=='letters' and max(py for px,py in poly)<185:
   assert max(px for px,py in poly)<=342,'Neighboring plaque frame leaked into wordmark'
 for filename in ['PC-Preview/concept-system-r62.js','PC-Preview/load-portal-r51.js']:
  data=json.loads(re.search(r'const titleArtwork75=(.*?);/\* TITLE75_END', (R/filename).read_text()).group(1))
  assert data==title
# Replaced backgrounds are not used through repeat patterns in active compositors.
for filename in ['PC-Preview/concept-art-r62.js','PC-Preview/nordic-frame-r71.js','PC-Preview/concept-system-r62.js','PC-Preview/load-portal-r51.js']:
 s=(R/filename).read_text()
 assert '<pattern' not in s and "element('pattern'" not in s and 'createPattern(' not in s
for filename in ['PC-Preview/concept-system-r62.js','PC-Preview/concept-art-r62.js']:
 assert not re.search(r'\brepeat-[xy]\b',(R/filename).read_text())
report={'passed':True,'newFullImageBackgrounds':len(seen),'imageDimensions':[1672,941], 'resampled':False,'titleAxis':title['axis'],'tierFrames':'checked separately against R74 original masters','actualScreenshotsCaptured':False,'browserRendered':False,'nativeWindowsBuilt':False,'skyrimTested':False}
(R/'docs/qa-r75/background-check.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report))
