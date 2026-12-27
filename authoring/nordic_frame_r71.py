"""One open-knot, weathered silver frame specification for all three UI renderers.
Reference: user-supplied triquetra, 10 November 2026. No bitmap is modified.
Coordinates are passive decoration only; layout and inventory cells stay fixed.
"""
from pathlib import Path
import json, math
ROOT=Path(__file__).resolve().parents[1]
# Original reference is a lower-left corner. These cubic strands retain its
# three pointed arms and intentional over/under gaps; no closed filled plate.
STRANDS=[
 [(32,29),(28,20,23,13,18,8),(11,35,15,43,25,49)],
 [(19,53),(18,64,17,73,17,83),(29,70,35,57,35,44)],
 [(27,39),(38,31,49,36,57,43),(46,53,40,56,33,59)],
 [(29,86),(37,86,45,84,50,82)],
 [(57,72),(47,66,50,53,58,48),(55,63,62,68,76,69),(87,73,96,80,102,86),(80,91,66,88,59,84)],
 [(74,81),(65,78,61,75,60,71)]
]
def curves():
 out=[]
 for strand in STRANDS:
  p=strand[0];line=[p]
  for x1,y1,x2,y2,x3,y3 in strand[1:]:
   x0,y0=p
   for i in range(1,13):
    t=i/12;s=1-t
    line.append((s*s*s*x0+3*s*s*t*x1+3*s*t*t*x2+t*t*t*x3,s*s*s*y0+3*s*s*t*y1+3*s*t*t*y2+t*t*t*y3))
   p=(x3,y3)
  out.append([[round(x-12,3),round(94-y,3)] for x,y in line])
 return out
PATHS=curves()
# Retirement bounds cover the entire former corner, including its filled plate.
# Edge material is sampled separately from the unchanged black leather atlas.
FRAMES={
 'inventory':dict(scene='02_Inventory',rect=[44,78,1584,848],match=[[0,0,1672,941]],corner=58,edge=15,clear=80),
 'magic':dict(scene='03_Magic',rect=[39,94,1595,812],match=[[39,94,1595,810],[39,94,1595,812]],corner=43,edge=14,clear=40),
 'journal':dict(scene='06_Journal',rect=[87,88,1500,824],match=[[87,88,1496,818],[87,88,1500,824]],corner=35,edge=13,clear=32),
 'stats':dict(scene='07_General_Stats',rect=[126,107,1421,764],match=[[128,107,1417,761],[126,107,1421,764]],corner=45,edge=20,clear=90),
 'system':dict(scene='08_System_Load',rect=[141,108,1391,788],match=[[142,108,1387,784],[141,108,1391,788]],corner=45,edge=20,clear=90),
 'mcm':dict(scene='09_Mod_Configuration',rect=[150,111,1371,763],match=[[152,111,1367,761],[150,111,1371,763]],corner=45,edge=20,clear=90),
 'perkRail':dict(scene='04_Perk_Tree',rect=[17,73,302,788],match=[[17,73,302,788]],corner=28,edge=10,clear=30),
 'perkTree':dict(scene='04_Perk_Tree',rect=[319,71,981,792],match=[[327,73,963,788],[319,71,981,792]],corner=28,edge=8,clear=29,transparent=True),
 'perkInfo':dict(scene='04_Perk_Tree',rect=[1300,73,356,788],match=[[1300,73,356,788]],corner=28,edge=10,clear=30),
 'mapFooter':dict(scene='05_World_Map',rect=[0,880,1672,49],match=[[0,888,1672,45],[0,880,1672,49]],corner=19,edge=7,clear=16),
 'container':dict(scene='13_Container_Loot',rect=[118,80,1434,793],match=[[118,80,1434,793]],corner=42,edge=19,clear=45),
 'actions':dict(scene='15_Item_Actions',rect=[637,103,400,743],match=[[637,75,400,787]],corner=32,edge=16,clear=34),
 'inspect':dict(scene='16_Item_Inspect',rect=[45,70,1581,834],match=[[45,32,1581,872]],corner=36,edge=18,clear=40),
 'archive':dict(scene='17_Forgotten_Spells',rect=[409,198,854,589],match=[[409,176,854,611]],corner=36,edge=18,clear=40),
 'confirmation':dict(scene='12_Confirmation',rect=[489,284,691,308],match=[[489,284,691,308]],corner=32,edge=18,clear=37),
 'loadingLevel':dict(scene='11_Loading',rect=[36,48,414,76],match=[[36,48,414,76]],corner=21,edge=9,clear=26),
 'loadingLocation':dict(scene='11_Loading',rect=[1143,47,489,69],match=[[1143,47,489,69]],corner=21,edge=9,clear=26),
 'loadingLore':dict(scene='11_Loading',rect=[782,260,764,438],match=[[782,260,764,438]],corner=34,edge=17,clear=48),
 'dialogueChoices':dict(scene='10_Dialogue',rect=[1075,587,566,270],match=[[1075,587,566,270]],corner=30,edge=18,clear=30),
}
# R73: visible metal has a real face and bevel. Open negative space remains.
for key,corner in dict(inventory=60,magic=52,journal=48,stats=52,system=52,mcm=52,
                      perkRail=46,perkTree=42,perkInfo=46,mapFooter=22,container=48,
                      actions=44,inspect=52,archive=48,confirmation=44,
                      loadingLevel=25,loadingLocation=25,loadingLore=48,dialogueChoices=48).items():
 FRAMES[key]['corner']=corner
FRAMES.pop('loadingLore') # Loading lore is text-only, per the latest instruction.
FRAMES['inventory']['groundOwned']=True
for key in ('perkRail','perkInfo'):FRAMES[key]['clear']=28
FRAMES['perkFooter']=dict(scene='04_Perk_Tree',rect=[17,879,1638,49],match=[[17,879,1638,49]],corner=22,edge=7,clear=22)
# Source retirement may be a polygon. Narrow polygons retain adjacent inner
# panel decoration and remove the entire former shoulder, including AA fringe.
inv_left=[[59,94],[182,94],[182,122],[150,122],[133,139],[113,162],[91,186],[75,220],[59,220]]
magic_left=[[39,94],[254,94],[254,120],[104,120],[76,143],[61,166],[54,197],[52,197],[52,151],[39,151]]
EXTRA_HOLES={
 'inventory':[inv_left,[[1672-x,y] for x,y in inv_left],[44,873,145,53],[1483,873,145,53]],
 'magic':[magic_left,[[1673-x,y] for x,y in magic_left],[[39,810],[145,906],[39,906]],[[1634,810],[1528,906],[1634,906]]],
 'stats':[[[135,770],[152,784],[162,814],[180,834],[215,849],[213,862],[135,862]],[[1456,849],[1491,834],[1511,814],[1522,784],[1537,770],[1537,862],[1458,862]]],
 'system':[[[149,763],[166,782],[180,806],[206,823],[226,829],[223,846],[177,837],[156,814]],[[1446,829],[1470,820],[1490,802],[1506,774],[1521,763],[1521,814],[1500,837],[1448,846]]],
 'perkFooter':[[17,879,80,49],[1575,879,80,49]],
 'perkRail':[[[17,73],[63,73],[17,119]],[[319,73],[273,73],[319,119]],[[17,861],[63,861],[17,815]],[[319,861],[273,861],[319,815]]],
 'perkInfo':[[[1300,73],[1346,73],[1300,119]],[[1656,73],[1610,73],[1656,119]],[[1300,861],[1346,861],[1300,815]],[[1656,861],[1610,861],[1656,815]]],
}
def bands(d):
 x,y,w,h=d['rect'];e=d['edge'];c=d['clear']
 return [[x,y,w,e],[x,y+h-e,w,e],[x,y,e,h],[x+w-e,y,e,h],
         [x,y,c,c],[x+w-c,y,c,c],[x,y+h-c,c,c],[x+w-c,y+h-c,c,c]]
def holes(d):
 out=bands(d)+EXTRA_HOLES.get(d['key'],[])
 x,y,w,h=d['rect']
 for a,b,c,e in d['match']:
  if b<y:out.append([a,b,c,y-b])
  if b+e>y+h:out.append([a,y+h,c,b+e-y-h])
 return out
for key,d in FRAMES.items():d['key']=key;d['bands']=bands(d);d['holes']=holes(d)
def matching(scene,r):
 return next((d for d in FRAMES.values() if d['scene']==scene and list(r) in d['match']),None)
def cpp_f(n):return f'{float(n):.3f}f'
def main():
 (ROOT/'authoring/nordic-frame-r71.json').write_text(json.dumps(dict(revision=73,paths=PATHS,frames=FRAMES),indent=2)+'\n')
 js=ROOT/'PC-Preview/nordic-frame-r71.js';raw=js.read_text();raw=raw.replace('/* GENERATED_DATA */', 'const DATA='+json.dumps(dict(paths=PATHS,frames=FRAMES),separators=(',',':'))+';') if '/* GENERATED_DATA */' in raw else __import__('re').sub(r'const DATA=.*?;\n',lambda m:'const DATA='+json.dumps(dict(paths=PATHS,frames=FRAMES),separators=(',',':'))+';\n',raw,count=1);js.write_text(raw)
 # Runtime templates use the same atlas; generated lookup data stays canonical.
 templates=ROOT/'authoring/templates'
 native=(templates/'nordic_frame_native_r73.h.in').read_text()
 (ROOT/'native/GridInventory/src/ui/OuroborosNordicFrame71.h').write_text(native)
 find=[]
 for d in FRAMES.values():
  if d['key']=='inventory':continue
  cond='||'.join('(r.x==%s&&r.y==%s&&r.w==%s&&r.h==%s)'%tuple(r) for r in d['match'])
  find.append(' if(scene=="'+d['scene']+'"&&('+cond+'))return '+__import__('re').sub(r'"([A-Za-z]\w*)":',r'\1:',json.dumps(d,separators=(',',':')))+';')
 as2=(templates/'nordic_frame_as2_r73.as.in').read_text().replace('/* GENERATED_FIND */','\n'.join(find))
 (ROOT/'authoring/theme/OuroborosNordicFrame71.as').write_text(as2)
 owners=dict(MagicShell='magic',JournalShell='journal',PerkRail='perkRail',PerkTree='perkTree',PerkInfo='perkInfo',PerkFooter='perkFooter',MapFooter='mapFooter',Container='container',Actions='actions',Inspect='inspect',Archive='archive',DialogueChoices='dialogueChoices')
 dispatch=['// FRAME73_DISPATCH_BEGIN','// Generated from the canonical shared frame specification.',
  'inline bool Frame73(const void* key,Rect& r,float& corner,bool& transparent){',' transparent=false;']
 for owner,key in owners.items():
  d=FRAMES[key];coords=','.join(cpp_f(n) for n in d['rect'])
  dispatch.append(' if(key==static_cast<const void*>(&Data::'+owner+')){r={'+coords+'};corner='+cpp_f(d['corner'])+';transparent='+str(d.get('transparent',False)).lower()+';return true;}')
 dispatch+=[' return false;','}','// FRAME73_DISPATCH_END']
 world=ROOT/'native/GridInventory/src/ui/OuroborosConceptWorld62.h'
 raw=world.read_text();raw=__import__('re').sub(r'// FRAME73_DISPATCH_BEGIN.*?// FRAME73_DISPATCH_END',lambda m:'\n'.join(dispatch),raw,flags=__import__('re').S);world.write_text(raw)
 print('Generated shared weathered silver frame:',len(FRAMES),'surfaces')
if __name__=='__main__':main()
