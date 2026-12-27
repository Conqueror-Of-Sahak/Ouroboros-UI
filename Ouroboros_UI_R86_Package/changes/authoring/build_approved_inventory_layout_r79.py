#!/usr/bin/env python3
"""Emit portable native geometry from the user-confirmed 6807 layout contract."""
import json
import copy
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / 'authoring/approved-inventory-layout-r79.json').read_text())

def number(value):
    return f'{float(value):.6f}f'

def box(values):
    return '{' + ','.join(number(v) for v in values) + '}'

def array(name, values):
    return f'inline constexpr std::array<Rect,{len(values)}> {name}{{{{' + ','.join(box(v) for v in values) + '}};'

lines = ['#pragma once', '#include <array>',
         '// Generated from authoring/approved-inventory-layout-r79.json; do not hand edit.',
         'namespace FUI::OuroborosInventoryLayout79 {',
         'struct Rect {float x,y,w,h;constexpr float Right()const{return x+w;}constexpr float Bottom()const{return y+h;}};',
         'struct StatCell {Rect bounds,icon,label,value;};',
         'struct HousingEllipse {float cx,cy,rx,ry,alpha;};',
         f'inline constexpr float SceneScale={number(DATA["transform"]["scale"])};',
         f'inline constexpr float SceneOffsetX={number(DATA["transform"]["offset"][0])};',
         'inline constexpr Rect Scene(Rect r){return {SceneOffsetX+r.x*SceneScale,r.y*SceneScale,r.w*SceneScale,r.h*SceneScale};}',
         f'inline constexpr float Cell={number(DATA["grid"]["cell"])};',
         'inline constexpr int '+','.join(f'{name}={DATA["grid"][key]}' for name,key in [('Columns','columns'),('VisibleRows','visibleRows'),('BaseCells','baseCells'),('TotalCells','totalCells'),('LogicalRows','logicalRows')])+';']
for name, key in [('Outer','outerFrame'),('GridFrame','gridFrame'),('Grid','grid'),('Party','party'),('Character','characterArch'),('Aperture','characterAperture'),('Model','characterModel'),('Base','characterBase'),('Stats','stats'),('Identity','identity'),('Navigation','navigation')]:
    lines.append(f'inline constexpr Rect {name}={box(DATA["rects"][key])};')
for name,key in [('Portrait','portrait'),('PortraitFrame','portraitFrame'),('Name','name'),('RaceLevel','raceLevel'),('Race','race'),('Level','level'),('XPText','xpText'),('XP','xp'),('XPFrame','xpFrame')]:
    lines.append(f'inline constexpr Rect {name}={box(DATA["identity"]["fields"][key])};')
for name,key in [('StorageAccess','access'),('StorageFrame','frame'),('StorageGrid','grid')]:
    lines.append(f'inline constexpr Rect {name}={box(DATA["storage"][key])};')
lines.append(array('StorageTabs',DATA['storage']['tabs']))
lines.append(array('Sockets',DATA['sockets']))
for name,key in [('PartyRects','rect'),('PartySelectedRects','selectedRect'),('PartyPhotos','photoRect'),('PartySelectedPhotos','selectedPhotoRect')]:
    lines.append(array(name,[cell[key] for cell in DATA['party']['cells']]))
lines.append(array('PartyTriggers',[DATA['party']['previous'],DATA['party']['next']]))
lines.append(array('NavTabs',[tab['rect'] for tab in DATA['nav']['tabs']]))
lines.append('inline constexpr float NavSelectedLift='+number(DATA['nav']['selectedLift'])+';')
lines.append('inline constexpr std::array<int,6> NavSourceIndices{{'+','.join(str(t['sourceIndex']) for t in DATA['nav']['tabs'])+'}};')
lines.append(array('NavIcons',[tab['iconRect'] for tab in DATA['nav']['tabs']]))
lines.append(array('NavTriggers',[DATA['nav']['previous'],DATA['nav']['next']]))
lines.append(f'inline constexpr Rect TooltipBounds={box(DATA["tooltip"]["bounds"])};')
lines.append(f'inline constexpr Rect Footer={box(DATA["footer"]["rect"])};')
if 'housingEllipses' in DATA['footer']:
    ellipses = ','.join('{' + ','.join(number(v) for v in [e['cx'], e['cy'], e['rx'], e['ry'], e['alpha']]) + '}' for e in DATA['footer']['housingEllipses'])
    lines.append(f'inline constexpr std::array<HousingEllipse,{len(DATA["footer"]["housingEllipses"])}> FooterHousing{{{{{ellipses}}}}};')
stats=DATA['stats']
lines.append(array('StatDividers',stats['dividers']))
for name,keys in [('Pools',['health','magicka','stamina']),('Equipment',['armor','damage','carry']),('Resists',['fire','frost','shock','poison'])]:
    cells=[]
    for key in keys:
        cells.append('{'+','.join(box(v) for v in [stats['cells'][key],stats['icons'][key],stats['fields'][key+'Label'],stats['fields'][key+'Value']])+'}')
    lines.append(f'inline constexpr std::array<StatCell,{len(cells)}> {name}{{{{'+','.join(cells)+'}};')
for name,suffix in [('RegenLabels','Label'),('RegenValues','Value')]:
    lines.append(array(name,[stats['fields'][key+suffix] for key in ['regen_health','regen_magicka','regen_stamina']]))
for name,key in [('GoldLabel','goldLabel'),('GoldValue','goldValue')]:
    lines.append(f'inline constexpr Rect {name}={box(stats["fields"][key])};')
lines.append(f'inline constexpr Rect ResistanceHeading={box(stats["resistanceHeading"])};')
lines.append('}')
target=ROOT/'native/GridInventory/src/ui/OuroborosInventoryLayout79.h'
target.write_text('\n'.join(lines)+'\n')
print(target.relative_to(ROOT))

# Publish only canonical target geometry. Historical source masks and UVs are
# retained, and source scene coordinates are not reused as reflowed positions.
path=ROOT/'authoring/concept-inventory-r62.json'
legacy=json.loads(path.read_text())
legacy['grid']={'logicalColumns':DATA['grid']['columns'],'logicalRows':DATA['grid']['logicalRows'],
 'visibleRows':DATA['grid']['visibleRows'],'startingCells':DATA['grid']['baseCells'],
 'totalCells':DATA['grid']['totalCells'],'rect':DATA['grid']['rect'],'cell':DATA['grid']['cell'],
 'reason':f"{DATA['grid']['totalCells']} cells: {DATA['grid']['baseCells']} usable and {DATA['grid']['totalCells']-DATA['grid']['baseCells']} padlocked; one square cell size; no pages or scrolling."}
legacy['sockets']=copy.deepcopy(DATA['sockets']);legacy['character']=DATA['equipment']['model']
# The R82 original frame has one transparent world aperture. Keep its live
# opening identical to the canonical owner so an old rectangle cannot expose
# the offline world behind the relocated party portraits.
ax,ay,aw,ah=DATA['equipment']['aperture']
legacy['worldOpening']=[[ax,ay],[ax+aw,ay],[ax+aw,ay+ah],[ax,ay+ah]]
x,y,w,h=DATA['rects']['outerFrame'];legacy['outer']=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
legacy['party']['cells']=copy.deepcopy(DATA['party']['cells'])
legacy['stats']['rect']=DATA['stats']['rect']
legacy['stats']['fields']={**DATA['identity']['fields'],**DATA['stats']['fields']}
legacy['stats']['iconDest']=copy.deepcopy(DATA['stats']['icons'])
legacy['stats']['cells']={k:{'bounds':v,'icon':DATA['stats']['icons'].get(k),
 'label':DATA['stats']['fields'].get(k+'Label'),'value':DATA['stats']['fields'].get(k+'Value')}
 for k,v in DATA['stats']['cells'].items()}
legacy['identity']=copy.deepcopy(DATA['identity']);legacy['gridFrame']['target']=DATA['rects']['gridFrame']
legacy['nav']['rect']=DATA['nav']['rect'];legacy['nav']['cells']=copy.deepcopy(DATA['nav']['tabs'])
legacy['storage']=copy.deepcopy(DATA['storage']);legacy['footer']=DATA['footer']['rect']
if 'housingEllipses' in DATA['footer']: legacy['footerHousing']=copy.deepcopy(DATA['footer']['housingEllipses'])
path.write_text(json.dumps(legacy,indent=2)+'\n')
# Fresh read plus bounded payload replacement avoids overwriting adjacent live
# navigation/portrait functions maintained independently.
path=ROOT/'PC-Preview/concept-inventory-r62.js';text=path.read_text()
for token,data in [('APPROVED_INVENTORY79',DATA),('INVENTORY62_DATA',legacy)]:
 pattern=r'/\* '+token+r'_BEGIN \*/.*?/\* '+token+r'_END \*/'
 replacement='/* '+token+'_BEGIN */'+json.dumps(data,separators=(',',':'))+'/* '+token+'_END */'
 text,count=re.subn(pattern,lambda _:replacement,text,count=1);assert count==1,token
path.write_text(text)
