#!/usr/bin/env python3
"""Place unchanged recovered silver art in the user-approved 6807 composition.

This emits geometry only. It does not rewrite PNGs or copy the old layout.
The source coordinates for the original live stat glyphs remain untouched.
"""
import copy
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUTHOR = ROOT / 'authoring'
CONTRACT = AUTHOR / 'approved-inventory-layout-r79.json'
RECOVERED = AUTHOR / 'recovered-silver-r79.json'
LEGACY = AUTHOR / 'concept-inventory-r62.json'
HEADER = ROOT / 'native/GridInventory/src/ui/OuroborosRecoveredSilver79.h'


def main():
    if (AUTHOR / 'approved-reference-chrome-r79.json').exists():
        from build_approved_reference_chrome_r79 import main as approved_reference
        approved_reference()
        return
    layout = json.loads(CONTRACT.read_text())
    scale = layout['transform']['scale']
    offx, offy = layout['transform']['offset']

    def rect(r):
        x, y, w, h = r
        return [round(offx + x * scale, 6), round(offy + y * scale, 6),
                round(w * scale, 6), round(h * scale, 6)]

    def point(p):
        return [round(offx + p[0] * scale, 6), round(offy + p[1] * scale, 6)]

    def add(arr, source, target):
        if source[2] > 0 and source[3] > 0 and target[2] > 0 and target[3] > 0:
            arr.append({'source': [round(x, 6) for x in source], 'target': rect(target)})

    def tiled(arr, xs, ys):
        for (sx0, tx0), (sx1, tx1) in zip(xs, xs[1:]):
            for (sy0, ty0), (sy1, ty1) in zip(ys, ys[1:]):
                add(arr, [sx0, sy0, sx1-sx0, sy1-sy0],
                    [tx0, ty0, tx1-tx0, ty1-ty0])

    def frame_rect(arr, src, dst, hole):
        sx, sy, sw, sh = src
        hx, hy, hw, hh = hole
        dx, dy, dw, dh = dst
        mx = lambda x: dx + (x-sx) * dw/sw
        my = lambda y: dy + (y-sy) * dh/sh
        for x, y, w, h in [(sx, sy, sw, hy-sy), (sx, hy, hx-sx, hh),
                           (hx+hw, hy, sx+sw-hx-hw, hh),
                           (sx, hy+hh, sw, sy+sh-hy-hh)]:
            add(arr, [x, y, w, h], [mx(x), my(y), w*dw/sw, h*dh/sh])

    def obj(asset, size, base, slices, note):
        return {'asset': asset, 'size': size, 'base': rect(base), 'slices': slices,
                'alignment': note, 'sourceImagesUnmodified': True}

    # Source-to-target anchors align the three stat interiors with live fields.
    # No part of the old identity block (source y < 538) enters this housing.
    stats = []
    sx = [(0,714),(35,716),(57,722),(263,812),(294,818),(320,823),
          (512,909),(547,916),(573,921),(780,1011),(800,1015),(834,1019)]
    add(stats, [11,31,45,45], [714,215,10,10])
    add(stats, [55,37,260,20], [724,215,285,6])
    add(stats, [779,31,45,45], [1009,215,10,10])
    tiled(stats, sx, [(538,219),(557,230),(761,310),(777,314)])
    tiled(stats, sx, [(777,314),(799,322),(1000,406),(1022,409)])
    # Continuous side rails frame the compact resistance and regeneration area.
    add(stats, [13,1035,32,193], [714,407,8,187])
    add(stats, [790,1035,32,193], [1011,407,8,187])
    add(stats, [55,1534,724,12], [720,417,293,3])
    frame_rect(stats, [28,1699,780,143], [802,408,129,21], [82,1730,674,86])
    # Four compact horizontal cells replace the obsolete tall resistance arches.
    for name in ('fire','frost','shock','poison'):
        add(stats, [45,1457,744,92], layout['stats']['sceneCells'][name])
    xr = [(0,714),(35,716),(57,722),(780,1011),(800,1015),(834,1019)]
    tiled(stats, xr, [(1457,507),(1472,510),(1531,534),(1553,535),
                     (1603,559),(1625,560),(1686,584),(1699,586)])
    tiled(stats, xr, [(1699,586),(1729,592),(1818,634),(1885,647)])

    # Source arch includes ten socket rims but no stone platform. Its roof and
    # socket seams map to the new center column; the base is a separate owner.
    arch = []
    ax = [(0,392),(30,399),(228,453),(771,644),(970,698),(999,705)]
    ay = [(0,118),(190,164),(350,213),(416,231),(450,238),(622,295),
          (643,302),(656,309),(851,368),(878,374),(887,380),(1078,439),
          (1102,446),(1116,452),(1315,510),(1339,517),(1357,524),
          (1543,583),(1574,593)]
    tiled(arch, ax, ay)
    base = []
    frame_rect(base, [28,1699,780,143], [402,593,294,49], [82,1730,674,86])

    # Five independent arches permit the raised frame to follow selection.
    # Source y >= 511 is never sampled: the old baked nameplate is excluded.
    raw_tabs = [(12,438,43,410),(438,874,466,840),(868,1300,895,1268),
                (1294,1730,1322,1696),(1720,2160,1748,2127)]

    def portrait_arch(index, target):
        ox0, ox1, ix0, ix1 = raw_tabs[index]
        dx, dy, dw, dh = target
        result = []
        mx = lambda x: dx + (x-ox0) * dw/(ox1-ox0)
        my = lambda y: dy + (y-90) * (dh-2)/(493-90)
        cy, ry = 274, 148
        cx, rx = (ix0+ix1)/2, (ix1-ix0)/2
        ys = [90,126] + list(range(130,275,4)) + [493]
        for y0,y1 in zip(ys,ys[1:]):
            ym = (y0+y1)/2
            if ym < 126:
                runs = [(ox0,ox1)]
            else:
                half = rx if ym >= cy else rx*math.sqrt(max(0,1-((ym-cy)/ry)**2))
                runs = [(ox0,cx-half),(cx+half,ox1)]
            for x0,x1 in runs:
                add(result, [x0,y0,x1-x0,y1-y0],
                    [mx(x0),my(y0),mx(x1)-mx(x0),my(y1)-my(y0)])
        add(result, [ix0+12,495,ix1-ix0-24,16], [dx+3,dy+dh-2,dw-6,2])
        return result

    tabs = []
    for c in layout['party']['cells']:
        i = c['index']
        normal = obj('r79/party.png',[2170,725],c['sceneRect'],
                     portrait_arch(i,c['sceneRect']),
                     'Rounded portrait tab attached to the grid; old nameplate excluded.')
        selected = obj('r79/party.png',[2170,725],c['sceneSelectedRect'],
                       portrait_arch(i,c['sceneSelectedRect']),
                       'Raised selected tab, sharing the same bottom as every normal tab.')
        tabs.append({'index':i,'normal':normal,'selected':selected})
    identity = portrait_arch(0,layout['identity']['sceneFields']['portraitFrame'])
    xp = []
    frame_rect(xp, [91,479,655,42], layout['identity']['sceneFields']['xpFrame'],
               [106,487,632,19])

    inv = {
        'approvedContract':'approved-inventory-layout-r79.json',
        'stats':obj('r79/stats.png',[834,1885],layout['sceneRects']['stats'],stats,
            'Separate far-right body: six stat arches, compact paired resistance rows, regeneration and Septims. No embedded identity.'),
        'equipmentArch':obj('r79/equipment-arch.png',[999,1574],[392,118,313,475],arch,
            'Center roof and ten socket rims aligned to the approved reference; base is separate.'),
        'equipmentBase':obj('r79/stats.png',[834,1885],layout['sceneRects']['characterBase'],base,
            'Separate transparent rounded base chrome from the recovered stats housing; stone platform is positioned independently.'),
        'partyTabs':tabs,
        'party':obj('r79/party.png',[2170,725],layout['sceneRects']['party'],
                    [s for t in tabs for s in t['normal']['slices']],
                    'Compatibility all-normal tabs only. New renderers use partyTabs and live selected index.'),
        'identityPortrait':obj('r79/party.png',[2170,725],layout['identity']['sceneFields']['portraitFrame'],identity,
                    'Independent large portrait above the right stats housing, without a nameplate.'),
        'identityXP':obj('r79/stats.png',[834,1885],layout['identity']['sceneFields']['xpFrame'],xp,
                    'Independent XP rail. Entire original fill is excluded and replaced by the live XP fill.')
    }
    inv['stats']['excludedSourceIdentityBlock']=[0,0,834,538]
    inv['stats']['exceptionsToIdentityBlockExclusion']=[
        {'source':[11,31,45,45],'role':'plain outer top-left corner only'},
        {'source':[55,37,260,20],'role':'plain horizontal rim only'},
        {'source':[779,31,45,45],'role':'plain outer top-right corner only'}]
    inv['identityXP']['excludedStaticXPSource']=[[106,487,632,19],[146,476,364,3]]
    inv['party']['deprecatedForSelection']=True

    data=json.loads(RECOVERED.read_text())
    data['inventory']=inv
    data['approvedInventoryReference']={'contract':CONTRACT.name,
        'image':layout['referenceImage']['path'],'sha256':layout['referenceImage']['sha256'],
        'mapping':'Uniform contain from the 1080x676 scene crop to 1672x941.'}
    data['notes']=[n for n in data.get('notes',[]) if 'original layout' not in n.lower()]
    note='Inventory positions corrected to approved 6807 composition. Raw image files remain unchanged. All non-inventory owners retain their previous mappings.'
    if note not in data['notes']:data['notes'].append(note)
    RECOVERED.write_text(json.dumps(data,indent=2)+'\n')

    # Keep exact old source-glyph masks and fields for original icon sampling,
    # while replacing target geometry. Source and target are explicitly distinct.
    legacy=json.loads(LEGACY.read_text())
    legacy['revision']=79
    legacy['approvedTargetContract']=CONTRACT.name
    legacy['sourceReferencePurpose']='Original source pixels and stat glyph masks only; layout is approved-inventory-layout-r79.json.'
    legacy['grid']={'logicalColumns':10,'logicalRows':24,'visibleRows':16,
        'startingCells':153,'totalCells':238,'rect':layout['grid']['rect'],
        'cell':layout['grid']['cell'],'reason':'Approved square 10-column grid with 16 visible rows; overflow is dynamic.'}
    legacy['sockets']=copy.deepcopy(layout['sockets'])
    legacy['character']=layout['equipment']['model']
    legacy['worldOpeningSource']=legacy.get('worldOpeningSource',legacy.get('worldOpening'))
    x,y,w,h=layout['equipment']['aperture']
    legacy['worldOpening']=[[x,y+h],[x,y+0.23*h],[x+0.16*w,y+0.10*h],
        [x+0.38*w,y],[x+0.50*w,y+0.045*h],[x+0.62*w,y],
        [x+0.84*w,y+0.10*h],[x+w,y+0.23*h],[x+w,y+h]]
    legacy['outerSource']=legacy.get('outerSource',legacy.get('outer'))
    x,y,w,h=layout['rects']['outerFrame']
    legacy['outer']=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
    legacy['outerFrameAsset']='r77/frame-inner.png'
    legacy['party']['sourceCells']=legacy['party'].get('sourceCells',copy.deepcopy(legacy['party']['cells']))
    legacy['party']['cells']=copy.deepcopy(layout['party']['cells'])
    legacy['party']['nameplatesVisible']=False
    legacy['party']['separateDarkFade']=False
    legacy['stats']['sourceFields']=legacy['stats'].get('sourceFields',copy.deepcopy(legacy['stats']['fields']))
    legacy['stats']['sourceIconDest']=legacy['stats'].get('sourceIconDest',copy.deepcopy(legacy['stats']['iconDest']))
    legacy['stats']['rect']=layout['stats']['rect']
    legacy['stats']['fields']={**layout['identity']['fields'],**layout['stats']['fields']}
    legacy['stats']['iconDest']=copy.deepcopy(layout['stats']['icons'])
    legacy['stats']['cells']={k:{'bounds':r,'icon':layout['stats']['icons'].get(k),
        'label':layout['stats']['fields'].get(k+'Label'),
        'value':layout['stats']['fields'].get(k+'Value')}
        for k,r in layout['stats']['cells'].items()}
    legacy['stats']['identityInsideHousing']=False
    legacy['stats']['frameSizeUnchanged']=False
    legacy['stats']['fixedGroundWells']=False
    legacy['stats']['targetInteriors']=[]
    legacy['identity']=copy.deepcopy(layout['identity'])
    legacy['gridFrame']['target']=layout['rects']['gridFrame']
    legacy['gridFrame']['caption']=None
    legacy['gridFrame']['captionLabel']=None
    legacy['gridFrame']['captionVisible']=False
    legacy['nav']['source']=legacy['nav'].get('source',copy.deepcopy(legacy['nav']))
    legacy['nav']['rect']=layout['rects']['navigation']
    legacy['nav']['cells']=copy.deepcopy(layout['nav']['tabs'])
    legacy['nav']['iconTabs']=True
    legacy['storage']=copy.deepcopy(layout['storage'])
    legacy['footer']=rect([84,648.5,930,9])
    adaptation='R79 corrected composition follows approved 6807: left grid, centered character, separate identity above right stats. No Capacity pocket or party nameplates.'
    if adaptation not in legacy['adaptations']:legacy['adaptations'].append(adaptation)
    LEGACY.write_text(json.dumps(legacy,indent=2)+'\n')

    layout['storage']['accessAsset']='r60/field-book.png'
    layout['storage']['accessArtworkNote']='Existing clean-alpha silver field book; the reference orange book has not been recovered as a standalone sprite.'
    layout['footer']={'rect':rect([84,648.5,930,9]),'sceneRect':[84,648.5,930,9],
        'optional':True,'purpose':'Compact context controls between subframes and the outer bottom rim. No Capacity label or empty grid pocket.'}
    layout['sceneRects']['footer']=[84,648.5,930,9]
    layout['rects']['footer']=layout['footer']['rect']
    CONTRACT.write_text(json.dumps(layout,indent=2)+'\n')

    def fmt(v):
        text=f'{v:.6f}'.rstrip('0').rstrip('.')
        if '.' not in text:text+='.'
        return text+'f'

    lines=['#pragma once','#include "ui/OuroborosLayout.h"','#include <array>',
        '// Approved 6807 composition. Geometry only; every source PNG is unchanged.',
        'namespace FUI::OuroborosRecoveredSilver79 {',
        'using Rect=OuroborosLayout::Rect;','struct Slice {Rect source;Rect target;};']

    def emit(name, entry, asset=True):
        if asset:
            lines.append(f'inline constexpr const char* {name}Asset="{entry["asset"]}";')
            lines.append(f'inline constexpr std::array<float,2> {name}Size{{{",".join(fmt(v) for v in entry["size"])}}};')
        lines.append(f'inline constexpr std::array<Slice,{len(entry["slices"])}> {name}{{{{')
        for sl in entry['slices']:
            lines.append('    {{'+','.join(fmt(v) for v in sl['source'])+'},{'+','.join(fmt(v) for v in sl['target'])+'}},')
        lines.append('}};')

    for name,key in [('Stats','stats'),('EquipmentArch','equipmentArch'),
                     ('EquipmentBase','equipmentBase'),('IdentityPortrait','identityPortrait'),
                     ('IdentityXP','identityXP'),('Party','party')]:emit(name,inv[key])
    for t in tabs:
        for state in ('normal','selected'):emit('Party'+state.title()+str(t['index']),t[state],False)
    for state in ('Normal','Selected'):
        count=len(tabs[0][state.lower()]['slices'])
        assert all(len(t[state.lower()]['slices'])==count for t in tabs)
        lines.append(f'inline constexpr std::array<std::array<Slice,{count}>,5> Party{state}{{{{'+
            ','.join('Party'+state+str(i) for i in range(5))+'}};')
    lines.append('} // namespace FUI::OuroborosRecoveredSilver79')
    HEADER.write_text('\n'.join(lines)+'\n')

    for key,entry in inv.items():
        if not isinstance(entry,dict) or 'slices' not in entry:continue
        for sl in entry['slices']:
            x,y,w,h=sl['source']
            assert x>=0 and y>=0 and x+w<=entry['size'][0]+1e-5 and y+h<=entry['size'][1]+1e-5,(key,sl)
            assert all(math.isfinite(v) for v in sl['target'])
        print(key, len(entry['slices']), 'slices',entry['base'])
    print('partyTabs',len(tabs),'normal/selected pairs')
    print('Wrote',RECOVERED,HEADER,LEGACY,CONTRACT,sep='\n')
    # Preserve the final slimmer rail mapping after any geometry regeneration.
    from slim_stats_rails_r79 import main as slim_stats
    slim_stats()


if __name__=='__main__':main()
