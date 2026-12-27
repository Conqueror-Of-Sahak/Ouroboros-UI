"""Integration consistency checks; not a browser or Skyrim rendering test."""
from pathlib import Path
import json,hashlib,re,sys
R=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(R/'authoring'))
from nordic_frame_r71 import FRAMES,PATHS
r=lambda p:(R/p).read_text()
data=json.loads(r('authoring/nordic-frame-r71.json'))
assert data['frames']==FRAMES and data['paths']==PATHS
js=json.loads(re.search(r'const DATA=(.*);\n',r('PC-Preview/nordic-frame-r71.js'))[1]);assert js==dict(paths=PATHS,frames=FRAMES)
nav=json.loads(r('authoring/reference-navigation-r63.json'))['profiles']
for name,p in nav.items():
 assert p['rim']['pieces']==[],name
 if name in ('03_Magic','06_Journal','07_General_Stats','08_System_Load','09_Mod_Configuration'):assert p['rim']['ground'],name
assert 'N::RimLeft' not in r('native/GridInventory/src/ui/OuroborosConceptNavigation62.h')
world=json.loads(r('authoring/concept-world-r62.json'))['components']
for owner in ['MagicShell','JournalShell','PerkRail','PerkInfo','PerkTree','PerkFooter','MapFooter','Container','Actions','Inspect','Archive','DialogueChoices']:
 d=world[owner];s=FRAMES[d['nordicFrame71']]
 for hole in s['holes']:
  if len(hole)==4 and isinstance(hole[0],(int,float)):
   x,y,w,h=hole;hole=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
  assert hole in d['holes'],(owner,hole)
inv=json.loads(r('authoring/concept-inventory-r62.json'))
assert inv['grid']['logicalColumns']==17 and inv['grid']['logicalRows']==14 and inv['grid']['cell']==42.25
assert inv['grid']['rect'][2]==17*42.25 and inv['grid']['rect'][3]==14*42.25
assert not list((R/'runtime').glob('**/Buttons/*.wav'))
assert (R/'runtime/10-Ouroboros-Inventory/Music/OuroborosUI/main_menu.wav').read_bytes()==(R/'runtime/10-Ouroboros-Inventory/Music/OuroborosUI/title_screen.wav').read_bytes()
manifest=json.loads(r('SOURCE-MANIFEST.json'));checked=0
for category in ['approved_concepts','approved_tooltip_references']:
 for source in manifest[category]['sources']:
  assert hashlib.sha256((R/source['path']).read_bytes()).hexdigest()==source['sha256'],source['path']
for d in world.values():
 p=R/'authoring/reference-concepts-v2'/(d['scene']+'.png')
 assert hashlib.sha256(p.read_bytes()).hexdigest()==d['sourceSha256'];checked+=1
result={'passed':True,'sharedFrameSurfaces':len(FRAMES),'worldSourceRecordsChecked':checked,'sourceImagesModified':False,'grid':[17,14],'sourceCellPixels':42.25,'mainMenuFrameExcluded':True,'browserRendered':False,'skyrimTested':False}
(R/'docs/qa-r71/nordic-integration.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
