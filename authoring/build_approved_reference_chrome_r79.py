#!/usr/bin/env python3
"""Compile geometry sampling the unchanged, user-approved inventory reference.

This does not generate, repaint, upscale, or crop a raster asset. The exact
reference is an atlas; masks remove scenery and mutable game contents.
"""
from pathlib import Path
import hashlib,json,re,shutil
from build_reference_tooltips_r63 import mesh,f

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'authoring/reference-approved/20_inventory_tooltip.png'
SPEC=ROOT/'authoring/approved-reference-chrome-r79'
EXPECTED='3cd25649893f34a0071bc8856d10734b6a3290fcfc4269cfca3340d0faeeedf1'
SCALE=941/992
OFFSET=(1672-1585*SCALE)/2

def main():
    assert hashlib.sha256(SOURCE.read_bytes()).hexdigest()==EXPECTED
    SPEC.mkdir(exist_ok=True)
    if (SPEC/'outer.json').exists() and (SPEC/'equipmentArch.json').exists():
        outer=json.loads((SPEC/'outer.json').read_text());arch=json.loads((SPEC/'equipmentArch.json').read_text())
        underlay={'name':'Underlay','bounds':outer['bounds'],'keep':outer['keep'],'holes':[arch['worldOpening']],
                  'target':outer['target'],'notes':'Geometry only for a plain near-black ground; the source picture is never painted inside this mask.'}
        (SPEC/'underlay.json').write_text(json.dumps(underlay,indent=2)+'\n')
    components={}
    lines=['#pragma once','#include "ui/OuroborosApprovedReferenceRenderer79.h"',
           '// Generated masks only. Atlas PNG is byte-identical to the approved reference.',
           'namespace FUI::OuroborosApprovedReference79 {']
    for path in sorted(SPEC.glob('*.json')):
        d=json.loads(path.read_text())
        if not all(k in d for k in ('name','bounds','keep')):continue
        name=d['name'][0].upper()+d['name'][1:];key=name
        assert re.fullmatch(r'[A-Za-z][A-Za-z0-9_]*',name),name
        x,y,w,h=d['bounds']
        assert 0<=x<x+w<=1585 and 0<=y<y+h<=992,(key,d['bounds'])
        d.setdefault('holes',[])
        d.setdefault('target',[OFFSET+x*SCALE,y*SCALE,w*SCALE,h*SCALE])
        d['quads']=mesh(d['keep'],d['holes'])
        for q in d['quads']:
            assert min(q[:4])>=x-.001 and max(q[:4])<=x+w+.001,(key,q)
            assert q[4]>=y-.001 and q[5]<=y+h+.001,(key,q)
        components[key]=d
        lines.append('inline constexpr std::array<Quad,'+str(len(d['quads']))+'> '+name+'Quads{{')
        lines.extend('    {'+','.join(f(v) for v in q)+'},' for q in d['quads'])
        lines.append('}};')
        patches=d.get('patches',[])
        lines.append('inline constexpr std::array<Patch,'+str(len(patches))+'> '+name+'Patches{{')
        lines.extend('    {{'+','.join(f(v) for v in p['source'])+'},{'+','.join(f(v) for v in p['target'])+'}},' for p in patches)
        lines.append('}};')
        lines.append('inline const Component '+name+'{{'+','.join(f(v) for v in d['bounds'])+'},{'+','.join(f(v) for v in d['target'])+'},'+name+'Quads,'+name+'Patches};')
        if name=='IdentityPortrait':
            interior=d['liveInteriorSource']
            lines.append('inline constexpr std::array<OuroborosLayout::Point,'+str(len(interior))+'> IdentityPortraitInterior{{')
            lines.extend('    {'+f((px-x)/w)+','+f((py-y)/h)+'},' for px,py in interior)
            lines.append('}};')
    lines.append('}')
    (ROOT/'native/GridInventory/src/ui/OuroborosApprovedReference79.h').write_text('\n'.join(lines)+'\n')
    data={'asset':'r79/approved-inventory-reference.png','size':[1585,992],
          'sha256':EXPECTED,'sourcePixelsUnmodified':True,
          'canonicalTransform':{'scale':SCALE,'offsetX':OFFSET},'components':components}
    (ROOT/'authoring/approved-reference-chrome-r79.json').write_text(json.dumps(data,indent=2)+'\n')
    # The live rectangular model viewport cannot describe the pointed crown
    # and scalloped shoulders of the actual silver arch. Project the measured
    # opening with the same map as its frame, including any layout reflow.
    inventory_path=ROOT/'authoring/concept-inventory-r62.json'
    inventory=json.loads(inventory_path.read_text())
    arch=components['EquipmentArch'];bx,by,bw,bh=arch['bounds'];tx,ty,tw,th=arch['target']
    inventory['worldOpeningSource']=arch['worldOpening']
    inventory['worldOpening']=[[tx+(px-bx)*tw/bw,ty+(py-by)*th/bh] for px,py in arch['worldOpening']]
    inventory_path.write_text(json.dumps(inventory,indent=2)+'\n')
    js=ROOT/'PC-Preview/concept-inventory-r62.js'
    text=js.read_text()
    payload='const APPROVED79=/* APPROVED_REFERENCE79_BEGIN */'+json.dumps(data,separators=(',',':'))+'/* APPROVED_REFERENCE79_END */;'
    if '/* APPROVED_REFERENCE79_BEGIN */' in text:
        text=re.sub(r'const APPROVED79=/\* APPROVED_REFERENCE79_BEGIN \*/.*?/\* APPROVED_REFERENCE79_END \*/;',lambda _:payload,text,count=1)
    else:text=text.replace('let A,readyResolve',payload+'\nlet A,readyResolve',1)
    pattern=r'/\* INVENTORY62_DATA_BEGIN \*/.*?/\* INVENTORY62_DATA_END \*/'
    payload='/* INVENTORY62_DATA_BEGIN */'+json.dumps(inventory,separators=(',',':'))+'/* INVENTORY62_DATA_END */'
    text,count=re.subn(pattern,lambda _:payload,text,count=1);assert count==1
    js.write_text(text)
    for target in [ROOT/'PC-Preview/preview-assets/r79/approved-inventory-reference.png',
                   ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r79/approved-inventory-reference.png',
                   ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r79/approved-inventory-reference.png']:
        target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(SOURCE,target)
        assert hashlib.sha256(target.read_bytes()).hexdigest()==EXPECTED
    print(json.dumps({'components':{k:len(v['quads']) for k,v in components.items()},'atlasSha256':EXPECTED}))


if __name__ == '__main__':
    raise SystemExit('Retired generator: use build_original_assets_r81.py and build_original_movies_r81.py. Older generators restore superseded artwork.')
if __name__=='__main__':main()
