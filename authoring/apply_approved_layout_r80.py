#!/usr/bin/env python3
"""One measured layout for the approved menu family. Geometry only."""
from pathlib import Path
import json, subprocess, sys, re
raise SystemExit('Retired layout migration. R81 already contains the current approved layout.')
R=Path(__file__).resolve().parents[1];A=R/'authoring'
def read(n):return json.loads((A/n).read_text())
def save(n,d):(A/n).write_text(json.dumps(d,indent=2)+'\n')
d=read('approved-inventory-layout-r79.json')
d['revision']=80;d['status']='Approved inventory: tall left grid, clear actor center, right stats, shared torn-ink frame.'
d['referenceImage']={'filename':'Ouroboros_Inventory_Approved.png','role':'Approved design; retained in Approved Menu Designs, not loaded as a fake menu.'}
d['transform']={'mode':'uniform contain','scale':1,'offset':[0,0]};d['sceneStage']=[1672,941]
rects={'scene':[0,0,1672,941],'allUI':[28,4,1616,930],'outerFrame':[56,70,1560,860],
 'grid':[144,137,418.2,697],'party':[658,96,351,78],
 'characterArch':[650,179,380,682],'characterAperture':[648,176,380,671],
 'characterModel':[703,199,275,640],'characterBase':[633,812,412,57],
 'stats':[1120,270,454,568],'identity':[1115,108,459,143],
 'identityPortrait':[1118,113,120,128], 'navigation':[536,5,610,74],
 'sideBook':[36,183,85,112],'tooltipExample':[665,222,356,535],
 'footer':[505,875,662,35]}
# Nine by seventeen real cells. Square slots, no second grid or scroll pages.
rects['grid']=[144,137,9*41,17*41]
for k in ['gridFrame','gridInterior','gridFrameInterior']:rects[k]=rects['grid'][:]
d['rects']=rects;d['sceneRects']=rects.copy()
d['grid'].update(rect=rects['grid'],frame=rects['grid'],cell=41,columns=9,visibleRows=17,logicalRows=17,lastLogicalRowCells=9,
 normalExtentRule='9 columns by 17 rows; 153 actual cells; 77 initially usable and 76 padlocked.',authority='Approved inventory tall left grid; square recessed cells, no surrounding frame.')
d['party'].update(rect=rects['party'],selectedLift=5,previous=[0,0,0,0],next=[0,0,0,0],attachedToGrid=False)
for i,c in enumerate(d['party']['cells']):
 x=660+i*71;c.update(rect=[x,103,65,65],selectedRect=[x,98,65,70],photoRect=[x+5,109,55,54],selectedPhotoRect=[x+5,104,55,54])
 d['party']['cells'][i]=c
sockets=[]
for row in range(5):
 for x in [566,1033]:sockets.append([x,265+row*107,76,94])
d['sockets']=sockets
d['equipment'].update(rect=rects['characterArch'],aperture=rects['characterAperture'],model=rects['characterModel'],base=rects['characterBase'],separateDarkFade=True)
for s,b in zip(d['equipment']['sockets'],sockets):s['rect']=b
d['identity']['rect']=rects['identity']
d['identity']['fields']={'portrait':[1124,129,107,109],'portraitFrame':[1115,108,128,136],
 'name':[1270,113,304,25],'raceLevel':[1270,145,304,24],'race':[1270,145,85,24],'level':[1360,145,214,24],
 'xpText':[1270,179,304,24],'xp':[1280,220,280,13],'xpFrame':[1261,212,310,31]}
st=d['stats'];st['rect']=rects['stats'];st['cells']={};st['fields']={};st['icons']={}
for row,keys in enumerate([['health','magicka','stamina'],['armor','damage','carry']]):
 for col,k in enumerate(keys):
  x=1120+col*151;y=270+row*128
  st['cells'][k]=[x,y,149,119];st['icons'][k]=[x+63,y+18,23,23]
  st['fields'][k+'Label']=[x+5,y+57,139,23];st['fields'][k+'Value']=[x+5,y+81,139,26]
for row,keys in enumerate([['fire','frost'],['shock','poison']]):
 for col,k in enumerate(keys):
  x=1120+col*233;y=579+row*45;st['cells'][k]=[x,y,221,38]
  st['icons'][k]=[x+5,y+5,27,27];st['fields'][k+'Label']=[x+42,y+6,100,26];st['fields'][k+'Value']=[x+147,y+6,66,26]
for row,k in enumerate(['regen_health','regen_magicka','regen_stamina','gold']):
 y=688+row*34+(18 if k=='gold' else 0);st['cells'][k]=[1120,y,454,29]
 st['fields'][k+'Label']=[1145,y,300,29];st['fields'][k+'Value']=[1460,y,97,29]
st['resistanceHeading']=[1120,538,454,30];st['compactCards']=True
for i,t in enumerate(d['nav']['tabs']):t.update(rect=[599+i*81,14,72,56],iconRect=[614+i*81,24,42,34])
d['nav'].update(rect=rects['navigation'],previous=[538,25,42,31],next=[1099,25,42,31],selectedLift=7)
d['storage'].update(access=rects['sideBook'],frame=[134,191,412,310],tabs=[[149,203,188,34],[341,203,188,34]],grid=[154,253,372,186],cell=62)
d['footer'].update(rect=rects['footer'],visible=True,optional=False,purpose='Five centered context-aware action prompts; no close, rotation or navigation clutter.')
d['tooltip'].update(bounds=[654,220,378,615],exampleRect=rects['tooltipExample'])
d['observed']=['Grid left; party above clear live actor; all stats right.','One hanging book for Quest Items and Keys.','Five centered footer actions.','Shared weathered silver top/sides; entire bottom including metal dissolves into torn ink.']
d['implementationChoices']=['Render at 2560x1440 with uniform aspect-preserving fit.','Native ownership and record callbacks remain authoritative.']
d.pop('reflow79',None);d.pop('lockedSlotReference',None)
save('approved-inventory-layout-r79.json',d)
fit=read('inventory-fit-r79.json');fit.update(revision='R80-approved-full-screen',visibleBounds=rects['allUI'],gutterFraction=.006,note='Uniform 2K viewport fit, fixed centered tabs, no compressed inventory height.');fit.pop('scaleBounds',None);save('inventory-fit-r79.json',fit)
shared=read('shared-menu-layout-r79.json');shared.update(revision='R80-approved-shared-ink',outer=rects['outerFrame'],content=[92,116,1488,728],navigation=rects['navigation'])
shared['sourceBounds']['inventory']=rects['outerFrame'];
for route in ['journal','stats','system']:shared['sourceBounds'][route]=shared['content'][:]
save('shared-menu-layout-r79.json',shared)
for script in ['build_approved_inventory_layout_r79.py','build_inventory_fit_r79.py','build_shared_menu_layout_r79.py']:
 subprocess.run([sys.executable,str(A/script)],check=True)
# Retarget only the live-content chrome in the existing recovered atlas.
c=read('approved-reference-chrome-r79.json');comps=c['components']
for key,v in comps.items():
 if key.startswith('Card'):
  k=key[4:].lower();v['target']=st['cells'][k]
 elif key.startswith('Glyph'):
  k=key[5:].lower()
  if k in st['icons']:v['target']=st['icons'][k]
for key,value in [('EquipmentArch',rects['characterArch']),('EquipmentBase',rects['characterBase']),('IdentityPortrait',d['identity']['fields']['portraitFrame']),('IdentityXP',d['identity']['fields']['xpFrame'])]:comps[key]['target']=value
for i in range(5):comps['Party'+str(i)]['target']=d['party']['cells'][i]['rect']
save('approved-reference-chrome-r79.json',c)
subprocess.run([sys.executable,str(A/'build_approved_reference_chrome_r79.py')],check=True)
# The retired arch compiler does not own the open center any longer.
legacy=read('concept-inventory-r62.json');x,y,w,h=rects['characterAperture'];legacy['worldOpening']=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];save('concept-inventory-r62.json',legacy)
p=R/'PC-Preview/concept-inventory-r62.js';s=p.read_text();s=re.sub(r'/\* INVENTORY62_DATA_BEGIN \*/.*?/\* INVENTORY62_DATA_END \*/',lambda _: '/* INVENTORY62_DATA_BEGIN */'+json.dumps(legacy,separators=(',',':'))+'/* INVENTORY62_DATA_END */',s,count=1);p.write_text(s)
p=R/'native/GridInventory/src/ui/OuroborosProfile.h';s=p.read_text().replace('Columns=17','Columns=9').replace('VisibleRows=9','VisibleRows=17').replace('The final row contains13 actual cells.','The final row contains nine actual cells.');p.write_text(s)
p=A/'theme/OuroborosSharedMenuLayout79.as';s=p.read_text()
for key,val in [('Outer',shared['outer']),('Navigation',shared['navigation']),('Content',shared['content']),('AllUI',rects['allUI'])]:s=re.sub(r'static var '+key+r':Array=\[[^;]+;',lambda _: 'static var '+key+':Array='+json.dumps(val)+';',s)
s=re.sub(r'(width|height)\*\.98[0-9]*',r'\1*.988',s);p.write_text(s)
print('Approved inventory geometry + shared shell published.')

if __name__ == '__main__':
    raise SystemExit('Retired generator: use build_original_assets_r81.py and build_original_movies_r81.py. Older generators restore superseded artwork.')
