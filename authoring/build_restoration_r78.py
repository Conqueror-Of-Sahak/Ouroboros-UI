"""Restore the approved sculpted components without repainting source images.

All masks are geometry. Chrome, live text, icons and the continuous menu ground
have separate owners; no screenshot text or character model is used as chrome.
"""
from pathlib import Path
import json, math, re
from build_reference_tooltips_r63 import mesh, rect, f

ROOT = Path(__file__).resolve().parents[1]

def rounded(x,y,w,h,r=9):
    points=[]
    for cx,cy,start in [(x+w-r,y+r,-90),(x+w-r,y+h-r,0),(x+r,y+h-r,90),(x+r,y+r,180)]:
        points += [[round(cx+r*math.cos(math.radians(start+i*90/12)),4),round(cy+r*math.sin(math.radians(start+i*90/12)),4)] for i in range(13)]
    return points

def arched(x,y,w,h,shoulder):
    return [[x,y+h]]+[[round(x+w/2+w/2*math.cos(math.pi+i*math.pi/32),4),round(shoulder+(shoulder-y)*math.sin(math.pi+i*math.pi/32),4)] for i in range(33)]+[[x+w,y+h]]

def polys(quads):
    return [[[tl,a],[tr,a],[br,b],[bl,b]] for tl,tr,bl,br,a,b in quads]

def pack_array(name,quads):
    return 'inline constexpr std::array<Quad,'+str(len(quads))+'> '+name+'{{\n'+ '\n'.join('    {'+','.join(f(v) for v in q)+'},' for q in quads)+'\n}};'

def replace_array(text,name,quads):
    text,n=re.subn(r'inline constexpr std::array<Quad,\d+> '+name+r'\{\{.*?\}\};',pack_array(name,quads),text,flags=re.S)
    assert n==1,name
    return text

def main():
    if (ROOT/'authoring/approved-reference-chrome-r79.json').exists():
        from build_approved_reference_chrome_r79 import main as approved_reference
        approved_reference()
        return
    path=ROOT/'authoring/concept-inventory-r62.json'
    data=json.loads(path.read_text());stats=data['stats'];data['revision']=78
    # Only the metal rails and pediments are retained. Every cavity shares the
    # inventory's single ground. Dynamic fields never sample a material patch.
    components=[
        ([rounded(839,253,264,593,12)],[rounded(845,260,252,579,7)]),
        ([[[845,282],[882,279],[905,270],[942,267],[970,245],[986,267],[1012,271],[1032,279],[1098,282],[1098,288],[845,288]]],[]),
        ([rect(844,283,255,32)],[rect(852,288,239,22)]),
        ([rect(844,315,255,62)],[rect(850,332,76,37),rect(937,321,67,54),rect(1017,332,76,37)]),
        ([[[845,397],[858,375],[1086,375],[1100,397],[1087,415],[857,415]]],[[[853,397],[863,381],[1081,381],[1091,397],[1081,411],[862,411]]]),
        ([rounded(864,399,215,13,5)],[rounded(868,402,207,7,3)]),
        ([rect(846,570,251,7)],[]),
        ([rect(844,718,255,82)],[rect(851,724,242,20),rect(851,750,242,18),rect(851,775,242,19)]),
        ([[[844,817],[857,803],[951,803],[970,798],[985,803],[1088,803],[1100,817],[1100,833],[1088,845],[986,845],[970,855],[956,845],[856,845],[844,833]]],[rounded(861,810,225,29,5)]),
    ]
    for i,(key,cell) in enumerate(stats['cells'].items()):
        x,y,w,h=cell['bounds'];shoulder=y+(38 if i<6 else 34)
        components.append(([arched(x,y,w,h,shoulder)],[stats['interiors'][i]]))
    # Retire all old text/icon pixels before restoring the measured icon masks.
    # Stat cavities already clear their glyphs. Their generous live-text boxes
    # extend across the foot of the arches and must never erase that metal.
    cell_fields={key+suffix for key in stats['cells'] for suffix in ('Label','Value')}
    retired=[rect(*b) for k,b in stats['sourceFields'].items() if k!='xp' and k not in cell_fields]
    retired += [p for g in stats['resizedArtwork'] for p in g['keep']]
    chrome=[]
    for keep,holes in components:chrome.extend(mesh(keep,holes+retired))
    stats['keep']=polys(chrome);stats['holes']=[]
    stats['resizedArtwork']=[p for p in stats['resizedArtwork'] if p['key'].startswith('icon:')]
    stats['sourceCaptionsRetained']=False;stats['fixedGroundWells']=[];stats['frameRepairPatches']=[]
    stats['fields']=dict(stats['sourceFields'])
    stats['fields']['goldLabel']=[913,811,85,26]
    stats['fields']['goldValue']=[1000,811,87,26]
    stats['labelFonts']={k:(11.2 if k=='carry' else 13.2 if k.startswith('regen_') else 15.5 if k=='gold' else 13.8) for k in ['health','magicka','stamina','armor','damage','carry','fire','frost','shock','poison','regen_health','regen_magicka','regen_stamina','gold']}
    for key,cell in stats['cells'].items():
        cell['label']=stats['fields'][key+'Label'];cell['value']=stats['fields'][key+'Value']
    # Original architecture: its sockets were designed around this aperture.
    # A straight floor removes the old rocky pedestal and its bottom emblem.
    left=[[1318.5,162],[1302,165],[1281.5,170],[1268.5,175],[1257.5,180],[1241.5,190],[1228.5,200],[1218.5,210],[1210.5,220],[1204.5,230],[1198.5,240],[1195.5,250],[1192.5,260],[1191.5,270],[1192.5,280],[1197.5,290],[1199,300],[1199,837]]
    right=[[1447,837],[1447,300],[1449,290],[1454.5,280],[1456,270],[1455.5,260],[1453,250],[1449.5,240],[1444.5,230],[1438,220],[1430,210],[1420.5,200],[1408.5,190],[1392.5,180],[1383,175],[1370,170],[1352,165],[1332,162],[1331,168],[1328.5,175],[1326,180],[1323.5,175],[1320.5,168]]
    opening=left+right
    roof=[[1106,251],[1140,243],[1166,228],[1190,203],[1215,178],[1241,158],[1270,143],[1297,132],[1310,121],[1326,104],[1342,121],[1360,133],[1392,147],[1420,165],[1447,188],[1471,214],[1492,233],[1518,245],[1540,252],[1531,271],[1530,294],[1451,294],[1447,300],[1199,300],[1197,294],[1117,294],[1116,271]]
    sockets=[rounded(*b,15) for b in data['sockets']]
    arch=mesh([roof],[opening,*sockets])
    # Rounded original socket rims, each outside its immutable item envelope.
    for b,hole in zip(data['sockets'],sockets):
        x,y,w,h=b;arch.extend(mesh([rounded(x-8,y-7,w+16,h+14,21)],[hole]))
    data['restoredArch']={'keep':polys(arch),'rect':[1104,104,445,740],'bottomSymbols':False}
    data['worldOpening']=opening
    data['underlay']={'keep':[rect(44,78,1584,848),rect(378,28,916,55)],'holes':[opening],'equipmentRefills':[]}
    underlay=mesh(data['underlay']['keep'],[opening])
    # Keep only original party portrait arches/nameplate rails, never fixtures.
    party=[]
    for cell in data['party']['cells']:
        x,y,w,h=cell['rect'];inner=cell['photoRect'];ix,iy,iw,ih=inner
        cap=arched(x+2,y+7,w-4,h-15,iy+iw/2)
        party.extend(mesh([cap],[arched(ix,iy,iw,ih,iy+iw/2),rect(*cell['name'])]))
    data['party']['keep']=polys(party);data['party']['holes']=[]
    path.write_text(json.dumps(data,indent=2)+'\n')
    js=ROOT/'PC-Preview/concept-inventory-r62.js';text=js.read_text()
    before,rest=text.split('/* INVENTORY62_DATA_BEGIN */',1);_,after=rest.split('/* INVENTORY62_DATA_END */',1)
    js.write_text(before+'/* INVENTORY62_DATA_BEGIN */'+json.dumps(data,separators=(',',':'))+'/* INVENTORY62_DATA_END */'+after)
    # Native and preview consume exactly the same masks and text rectangles.
    header=ROOT/'native/GridInventory/src/ui/OuroborosConceptInventoryData62.h';text=header.read_text()
    for name,quads in [('Stats',chrome),('Underlay',underlay),('Party',party)]:text=replace_array(text,name,quads)
    if ' RestoredArch{{' in text:text=replace_array(text,'RestoredArch',arch)
    else:text=text.replace('inline constexpr std::array<Quad',pack_array('RestoredArch',arch)+'\ninline constexpr std::array<Quad',1)
    for group,keys in [('Pool',['health','magicka','stamina']),('Equipment',['armor','damage','carry']),('Resistance',['fire','frost','shock','poison'])]:
        lines=['inline constexpr std::array<StatCellGeometry,'+str(len(keys))+'> '+group+'StatCells{{']
        lines += ['    {'+','.join('{'+','.join(f(v) for v in stats['cells'][key][field])+'}' for field in ['bounds','icon','label','value'])+'},' for key in keys]
        lines+=['}};']
        text,n=re.subn(r'inline constexpr std::array<StatCellGeometry,\d+> '+group+r'StatCells\{\{.*?\}\};','\n'.join(lines),text,flags=re.S);assert n==1
    art=[]
    for piece in stats['resizedArtwork']:
        sx,sy,sw,sh=piece['source'];dx,dy,dw,dh=piece['target']
        bands=piece['maskBands']
        # Disjoint alpha bands avoid triple-compositing translucent edge texels.
        for i,band in enumerate(bands):
            holes=bands[i+1]['keep'] if i+1<len(bands) else []
            for q in mesh(band['keep'],holes):
                target=[dx+(v-sx)*dw/sw for v in q[:4]]+[dy+(v-sy)*dh/sh for v in q[4:]]
                art.append('    {{'+','.join(f(v) for v in q)+'},{'+','.join(f(v) for v in target)+'},'+str(band['alpha'])+'},')
    code='inline constexpr std::array<StatGlyphQuad,'+str(len(art))+'> ScaledStatArtwork{{\n'+'\n'.join(art)+'\n}};'
    text,n=re.subn(r'inline constexpr std::array<StatGlyphQuad,\d+> ScaledStatArtwork\{\{.*?\}\};',code,text,flags=re.S);assert n==1
    header.write_text(text)
    # Keep the shared preview's original arch mask in sync as well.
    frame=ROOT/'PC-Preview/nordic-frame-r71.js';text=frame.read_text()
    text,n=re.subn(r'const RESTORED_ARCH78=.*?;\n', 'const RESTORED_ARCH78='+json.dumps(data['restoredArch'],separators=(',',':'))+';\n',text);assert n==1
    frame.write_text(text)
    print(json.dumps({'revision':78,'statMetalQuads':len(chrome),'iconQuads':len(art),'archQuads':len(arch),'gridCell':data['grid']['cell']}))

if __name__=='__main__':main()
