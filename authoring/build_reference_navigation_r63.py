"""R64: one Inventory source header for every tabbed menu.

Only geometry/UV data is written. Source pictures are never edited. The
Inventory's dragons, chevrons, pendant, metal weight and grain retain one
source scale; live captions/input continue to belong to their real owners.
"""
from pathlib import Path
import hashlib
import json
import math
import re
from build_concept_inventory_r62 import intervals, f
from build_reference_tooltips_r63 import glyph_holes
from reference_menu_edges_r64 import PERIMETERS, BODY_RECTS, GROUND_SAMPLES, SHELL_KEEPS, MAP_FOOTER_KEEP, retired_corners

ROOT = Path(__file__).resolve().parents[1]


def mesh(keep, holes=(), clip=()):
    polygons = list(keep) + list(holes) + list(clip)
    edges = [(a, b) for p in polygons for a, b in zip(p, p[1:] + p[:1])]
    cuts = {y for p in polygons for _, y in p}
    for i, (a, b) in enumerate(edges):
        for c, d in edges[i + 1:]:
            rx, ry, sx, sy = b[0]-a[0], b[1]-a[1], d[0]-c[0], d[1]-c[1]
            den = rx*sy - ry*sx
            if abs(den) < 1e-9:
                continue
            qx, qy = c[0]-a[0], c[1]-a[1]
            t, u = (qx*sy-qy*sx)/den, (qx*ry-qy*rx)/den
            if 0 < t < 1 and 0 < u < 1:
                cuts.add(a[1] + t*ry)
    out = []
    ys = sorted(cuts)
    for ya, yb in zip(ys, ys[1:]):
        if yb-ya < 1e-5:
            continue
        count = max(1, math.ceil((yb-ya)/6))
        for i in range(count):
            a, b = ya+(yb-ya)*i/count, ya+(yb-ya)*(i+1)/count
            e = min(1e-4, (b-a)*1e-3)
            top, bottom = intervals(keep, holes, a+e), intervals(keep, holes, b-e)
            if clip:
                def intersect(a,b):
                    return [(max(x,u),min(y,v)) for x,y in a for u,v in b if min(y,v)>max(x,u)+1e-7]
                top=intersect(top,intervals(clip,[],a+e))
                bottom=intersect(bottom,intervals(clip,[],b-e))
            if len(top) != len(bottom):
                raise ValueError((a, b, top, bottom))
            out.extend([[round(tl,4),round(tr,4),round(bl,4),round(br,4),round(a,4),round(b,4)]
                        for (tl,tr),(bl,br) in zip(top,bottom)])
    return out


def rect(r):
    x,y,w,h = r
    return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]


def bounds(polygons):
    points = [p for polygon in polygons for p in polygon]
    x,y = min(p[0] for p in points), min(p[1] for p in points)
    return [x,y,max(p[0] for p in points)-x,max(p[1] for p in points)-y]


def move(polygon, dx, dy=0):
    return [[x+dx,y+dy] for x,y in polygon]


def main():
    inv = json.loads((ROOT/'authoring/concept-inventory-r62.json').read_text())
    world = json.loads((ROOT/'authoring/concept-world-r62.json').read_text())['components']
    js = (ROOT/'PC-Preview/concept-world-r62.js').read_text()
    atlas = json.loads(re.search(r'const worldNavAtlas62=(.*?);\n', js).group(1))
    names = ['Inventory','Magic','Perk','Map','Journal','Stats','System','Mcm']
    scenes = ['02_Inventory','03_Magic','04_Perk_Tree','05_World_Map','06_Journal',
              '07_General_Stats','08_System_Load','09_Mod_Configuration']
    profiles = {}
    d = inv['nav']
    profiles[scenes[0]] = dict(rect=d['rect'],keep=inv['navKeep'],slots=[d['title'],d['previous'],d['next'],d['previousGlyph'],d['nextGlyph']])
    for scene in scenes[1:5]:
        profiles[scene] = {k: atlas[scene][k] for k in ('rect','keep','slots')}
    slots = {
        'Stats': [[733,62,232,31],[500,62,211,31],[982,62,210,31],[463,64,34,23],[1194,64,37,23]],
        'System': [[735,59,214,34],[423,59,288,34],[968,59,290,34],[372,63,38,25],[1263,63,37,25]],
        'Mcm': [[743,53,211,33],[488,53,240,33],[971,53,226,33],[432,59,37,25],[1208,59,34,25]],
    }
    for name, scene in zip(names[5:], scenes[5:]):
        part = world[name+'Nav']
        profiles[scene] = dict(rect=part['rect'],keep=part['keep'],slots=slots[name])
    legacy = profiles
    source = ROOT/'authoring/reference-concepts-v2/02_Inventory.png'
    source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
    # The previous disconnected polygons cut out the dark curved joint inside
    # each C-shaped terminal and stopped above part of the lower bevel. Keep
    # that connected joint and the complete pendant/crest tips explicitly.
    keep = json.loads(json.dumps(inv['navKeep']))
    keep[0][0] = [380,9]
    keep[0][2:3] = [[434,11],[437,7],[440,12]]
    keep[1][-3:-2] = [[1232,12],[1235,7],[1238,11]]
    keep[1][-1] = [1292,9]
    keep[2] = [[486,34],[1186,34],[1195,38],[1205,45],[1214,49],
               [1222,51],[1226,50],[1226,60],[1210,80],[462,80],
               [445,60],[444,50],[449,51],[457,50],[468,46],[478,39]]
    # R71: do not include the rectangular strip of world under the terminals.
    rail_rect = [379,7,916,92]
    nav_slots = [d['title'],d['previous'],d['next'],d['previousGlyph'],d['nextGlyph']]
    caption_wells = [[561,39,115,26],[748,39,178,26],[1000,39,105,26]]
    # Replace each complete text cavity, including its source shadow. A glyph-
    # shaped cut leaves the former word visible as a dark material silhouette.
    caption_holes = [rect(well) for well in caption_wells]
    key_wells = [[493,46,31,20],[1147,46,34,20]]
    key_holes = glyph_holes(source,key_wells,dilation=1,threshold=100)
    # Original raised edge and shoulder at one source pixel per reference
    # pixel. Large lower corner knotwork remains with each content owner.
    left_rim = [
        [[44,106],[51,99],[64,95],[148,94],[158,91],[170,83],[182,79],
         [196,77],[209,77],[209,87],[196,87],[184,89],[176,94],[164,103],
         [153,108],[68,108],[63,110],[59,117],[58,151],[44,151]],
        [[49,101],[56,104],[62,109],[65,115],[67,123],[63,119],[61,115],[57,111],[51,107]],
    ]
    right_rim = [[[1672-x,y] for x,y in reversed(p)] for p in left_rim]
    # Share the corrected Inventory contour. Its old bounding rectangle
    # included several blue source-world pixels outside the metal side edge.
    def polygons(quads):
        return [[[a,y],[b,y],[d,z],[c,z]] for a,b,c,d,y,z in quads]
    left_rim=polygons(mesh(left_rim,clip=[inv['outer']]))
    right_rim=polygons(mesh(right_rim,clip=[inv['outer']]))
    # Width is contextual; the sculpted terminal and corner sizes are not.
    bodies = {
        '02_Inventory':[44,78,1584,848], '03_Magic':[39,94,1595,810],
        '04_Perk_Tree':[327,73,963,788], '05_World_Map':[44,78,1584,848],
        '06_Journal':[87,88,1496,818], '07_General_Stats':[128,107,1417,761],
        '08_System_Load':[142,108,1387,784], '09_Mod_Configuration':[152,111,1367,761],
    }
    bodies.update(BODY_RECTS)
    protected = {
        '03_Magic': [world['MagicListBody']['keep'][0],world['MagicInfoBody']['keep'][0]],
        '04_Perk_Tree': [rect([548,103,574,54])],
        '06_Journal': [rect([696,101,282,33])],
        '09_Mod_Configuration': [rect([509,115,658,43])],
    }
    profiles = {}
    for scene in scenes:
        original_body=bodies[scene]
        rim_edges={'03_Magic':(39.5,1632.5),'04_Perk_Tree':(315.5,1304.5),'06_Journal':(89.5,1583.5),'07_General_Stats':(126.5,1546.5),'08_System_Load':(143.5,1531.5),'09_Mod_Configuration':(153.5,1520.5)}
        left,right=rim_edges.get(scene,(original_body[0],original_body[0]+original_body[2]))
        body=[left,original_body[1],right-left,original_body[3]]
        # These offsets move unchanged corner pixels; no axis is stretched.
        pieces = [dict(sourceRect=[44,77,165,74],destination=[left,77,165,74],keep=left_rim),
                  dict(sourceRect=[1463,77,165,74],destination=[right-165,77,165,74],keep=right_rim)]
        if left+165 < rail_rect[0]:
            w=rail_rect[0]-(left+165)
            pieces.append(dict(sourceRect=[196,78,w,10],destination=[left+165,78,w,10],keep=[rect([196,78,w,10])]))
        if right-165 > rail_rect[0]+rail_rect[2]:
            w=(right-165)-(rail_rect[0]+rail_rect[2])
            pieces.append(dict(sourceRect=[1476-w,78,w,10],destination=[rail_rect[0]+rail_rect[2],78,w,10],keep=[rect([1476-w,78,w,10])]))
        # Fill only newly exposed top material/retired edges. Existing inner
        # crests/date/title owners remain clear, and Inventory stays literal.
        end=max(110,original_body[1]+22)+10
        # The cap follows the exact Inventory contour as well as its metal;
        # a coarse rectangular material fill caused little black triangles.
        def remap_x(x):
            if x<=209:return x+(left-44)
            if x>=1463:return x+(right-1628)
            return left+165+(x-209)*(right-left-330)/(1463-209)
        cap_contour=[[remap_x(x),y] for x,y in inv['outer']]
        corner_retirement=retired_corners(scene)
        # A top strip alone left pieces of the old corner knots beneath the
        # new shoulders. Fill the precise retired corner area as well; do not
        # extend a full-width blanket over inner titles, frames or controls.
        ground_regions=[rect([left,78,right-left,end-78])]+corner_retirement
        ground=polygons(mesh([cap_contour],clip=ground_regions))
        ground_holes=protected.get(scene,[])
        if scene in ('02_Inventory','05_World_Map','04_Perk_Tree'):
            ground=[]
        retired=[] if scene=='02_Inventory' else legacy[scene]['keep'][:]
        # The Map has no opaque panel. Its inventory rail is shared but the
        # real map/compass are left visible below the header.
        if scene not in ('02_Inventory','05_World_Map'):
            retired.append(rect([original_body[0],original_body[1],original_body[2],22]))
        retired.extend(corner_retirement)
        p=dict(menuScene=scene,sourceScene='02_Inventory',rect=rail_rect,
               sourceRect=rail_rect,keep=keep,slots=nav_slots,
               captionHoles=caption_holes,keyHoles=key_holes,
               captionWells=caption_wells,keyWells=key_wells,
               captionSample=[535,40,26,26],captionSamples=[[535,37,26,30],[923,37,15,30],[1103,37,30,30]],captionFeather=[6,2],
               fixedCaptionsRetained=scene=='02_Inventory',
               sourceSha256=source_hash,sourcePixelsUnmodified=True,frameScale='uniform',
               rim=dict(sourceScene='02_Inventory',pieces=pieces,body=body,sourceBody=original_body,
                        ground=ground,groundHoles=ground_holes,groundRect=bounds(ground) if ground else [0,0,1,1],
                        groundSource=scene,groundSample=GROUND_SAMPLES.get(scene,[535,640,1005,170]),groundFadeBottom=10,groundFadeEnd=end,groundOpaque=corner_retirement,groundMaterialScale=1,
                        retired=retired,protected=protected.get(scene,[])),
               labels={'02_Inventory':['INVENTORY','SYSTEM','MAGIC'],
                       '03_Magic':['MAGIC','INVENTORY','PERK TREE'],
                       '04_Perk_Tree':['PERK TREE','MAGIC','MAP'],
                       '05_World_Map':['MAP','PERK TREE','JOURNAL'],
                       '06_Journal':['JOURNAL','MAP','GENERAL STATS'],
                       '07_General_Stats':['GENERAL STATS','JOURNAL','SYSTEM'],
                       '08_System_Load':['SYSTEM','GENERAL STATS','INVENTORY'],
                       '09_Mod_Configuration':['SYSTEM','GENERAL STATS','INVENTORY']}[scene])
        if scene=='04_Perk_Tree':
            p['rim']['pieces']=[]  # The transparent star field has no outer shoulder housing.
            pieces=[]
        # R73: the rail and panel are one assembly. A narrow material collar
        # closes the world strip below the terminals without resurrecting the
        # old shoulders. The source grain is sampled 1:1, never stretched from
        # a tiny well that contains metal or baked lettering.
        bridge=[]
        if scene not in ('02_Inventory','04_Perk_Tree','05_World_Map'):
            bridge=[rect([rail_rect[0],78,rail_rect[2],original_body[1]+14-78])]
        extent=[rect(rail_rect)]+bridge
        p['bounds']=bounds(extent)
        p['rim']['pieces']=[]
        p['rim']['ground']=bridge
        p['rim']['groundRect']=bounds(bridge) if bridge else [0,0,1,1]
        p['rim']['groundSource']='black-leather-r62'
        p['rim']['groundSample']=[0,0,1672,941]
        p['rim']['groundHoles']=protected.get(scene,[]) if bridge else []
        p['rim']['groundFadeEnd']=original_body[1]+14
        p['rim']['groundFadeBottom']=10
        p['rim']['groundOpaque']=[]
        p['rim']['protected']=[]
        p['rim']['retired']=legacy[scene]['keep'][:] if scene!='02_Inventory' else []
        profiles[scene]=p
    manifest={'revision':64,'sourceScene':'02_Inventory','sourceRect':rail_rect,
              'sourceSha256':source_hash,'profiles':profiles,'perimeters':PERIMETERS,'bodyRects':BODY_RECTS,
              'rules':['One rail geometry/source for all eight tabbed routes.',
                       'Only content labels and input glyphs vary.',
                       'Top-edge corner pieces retain original scale; flat runs crop.',
                       'Modal bounds include the complete rim, terminals and pendant.']}
    (ROOT/'authoring/reference-navigation-r63.json').write_text(json.dumps(manifest,indent=2)+'\n')
    code = ['#pragma once','#include "ui/OuroborosConceptWorldData62.h"',
            '#include "ui/OuroborosLayout.h"','namespace FUI::OuroborosReferenceNavigationData63 {',
            'using Quad=OuroborosConceptWorldData62::Quad;using Rect=OuroborosLayout::Rect;',
            'struct Profile {const char* scene;const char* menuScene;const char* groundScene;Rect frame,title,left,right,keyLeft,keyRight,body,groundRect,groundSample;};',
            'struct MaterialQuad {float tl,tr,bl,br,top,bottom,utl,utr,ubl,ubr,vtop,vbottom,alphaTop,alphaBottom;};']
    def emit(name,quads):
        code.append(f'inline constexpr std::array<Quad,{len(quads)}> {name}{{{{')
        code.extend(' {'+','.join(f(v) for v in q)+'},' for q in quads)
        code.append('}};')
    def emit_tiles(name,p):
        rim=p['rim'];r=rim['groundRect'];sample=rim['groundSample'];quads=[]
        if rim['ground']:
            fit=max(1,r[2]/sample[2],r[3]/sample[3])
            sx=sample[0]+(sample[2]-r[2]/fit)/2;sy=sample[1]+(sample[3]-r[3]/fit)/2
            for q in mesh(rim['ground'],rim['groundHoles'],[rect(r)]):
                def opacity(y):return max(0,min(1,(rim['groundFadeEnd']-y)/rim['groundFadeBottom']))
                quads.append(q+[sx+(q[0]-r[0])/fit,sx+(q[1]-r[0])/fit,sx+(q[2]-r[0])/fit,sx+(q[3]-r[0])/fit,sy+(q[4]-r[1])/fit,sy+(q[5]-r[1])/fit,opacity(q[4]),opacity(q[5])])
        code.append(f'inline constexpr std::array<MaterialQuad,{len(quads)}> {name}{{{{')
        code.extend(' {'+','.join(f(v) for v in q)+'},' for q in quads);code.append('}};')
    emit('SharedRail',mesh(keep))
    emit('SharedRailLive',mesh(keep,caption_holes))
    emit('SharedRailKeyboard',mesh(keep,key_holes))
    emit('SharedRailLiveKeyboard',mesh(keep,caption_holes+key_holes))
    emit('RimLeft',mesh(left_rim))
    emit('RimRight',mesh(right_rim))
    for name, scene in zip(names, scenes):
        p = profiles[scene]
        rects = ','.join('{'+','.join(f(v) for v in r)+'}' for r in [p['rect'],*p['slots'],p['rim']['body'],p['rim']['groundRect'],p['rim']['groundSample']])
        code.append(f'inline constexpr Profile {name}Profile{{"02_Inventory","{scene}","{p["rim"]["groundSource"]}",{rects}}};')
        emit(name+'Ground',mesh(p['rim']['ground'],p['rim']['groundHoles']) if p['rim']['ground'] else [])
        emit_tiles(name+'GroundSurface',p)
    code.append('inline constexpr std::array<Rect,3> CaptionWells{{'+','.join('{'+','.join(f(v) for v in r)+'}' for r in caption_wells)+'}};')
    code.append('inline constexpr std::array<Rect,2> KeyWells{{'+','.join('{'+','.join(f(v) for v in r)+'}' for r in key_wells)+'}};')
    code.append('inline constexpr Rect CaptionSample{535,40,26,26};')
    code.append('inline constexpr std::array<Rect,3> CaptionSamples{{{535,37,26,30},{923,37,15,30},{1103,37,30,30}}};')
    code.append('}')
    (ROOT/'native/GridInventory/src/ui/OuroborosReferenceNavigationData63.h').write_text('\n'.join(code)+'\n')
    path = ROOT/'PC-Preview/concept-art-r62.js'
    text = path.read_text()
    payload = '/* NAV63_DATA_BEGIN */const referenceNavigationProfiles63='+json.dumps(profiles,separators=(',',':'))+';const referencePerimeters64='+json.dumps(PERIMETERS,separators=(',',':'))+';const referenceBodyRects64='+json.dumps(BODY_RECTS,separators=(',',':'))+';const referenceShellKeeps64='+json.dumps(SHELL_KEEPS,separators=(',',':'))+';const referenceMapFooter64='+json.dumps(MAP_FOOTER_KEEP,separators=(',',':'))+';/* NAV63_DATA_END */'
    if '/* NAV63_DATA_BEGIN */' in text:
        text = re.sub(r'/\* NAV63_DATA_BEGIN \*/.*?/\* NAV63_DATA_END \*/',payload,text,flags=re.S)
    else:
        text = text.replace('function referenceNavigation(options){',payload+'\nfunction referenceNavigation(options){',1)
    path.write_text(text)
    # Scaleform uses identical source-coordinate limits and retirement masks.
    ac=['// Generated by build_reference_navigation_r63.py; source pixels unchanged.',
        'class OuroborosReferenceEdges64 {']
    for method,key in [('limits',None),('retired','retired'),('preserved','protected')]:
        ac.append(' static function '+method+'(scene:String):Array {')
        for scene in scenes[1:]:
            polygons=PERIMETERS.get(scene,[]) if key is None else profiles[scene]['rim'][key]
            ac.append('  if(scene=='+json.dumps(scene)+')return '+json.dumps(polygons,separators=(',',':'))+';')
        ac += ['  return [];',' }']
    ac.append(' static function shellKeep(scene:String):Array {')
    for scene,shape in SHELL_KEEPS.items():ac.append('  if(scene=='+json.dumps(scene)+')return '+json.dumps(shape,separators=(',',':'))+';')
    ac += ['  return limits(scene);',' }']
    ac.append(' static function mapFooter():Array {return '+json.dumps(MAP_FOOTER_KEEP,separators=(',',':'))+';}')
    ac.append(' static function viewport(scene:String,r:Object):Object {')
    ac.append('  if(scene=="05_World_Map"&&r.x==0&&r.y==888&&r.w==1672&&r.h==45)return {x:0,y:880,w:1672,h:49};')
    for scene,old in {'03_Magic':[39,94,1595,810],'04_Perk_Tree':[327,73,963,788],'06_Journal':[87,88,1496,818],'07_General_Stats':[128,107,1417,761],'08_System_Load':[142,108,1387,784],'09_Mod_Configuration':[152,111,1367,761]}.items():
        new=BODY_RECTS[scene]
        ac.append('  if(scene=='+json.dumps(scene)+'&&'+ '&&'.join('r.'+key+'=='+str(value) for key,value in zip(['x','y','w','h'],old))+')return {x:'+str(new[0])+',y:'+str(new[1])+',w:'+str(new[2])+',h:'+str(new[3])+'};')
    ac += ['  return r;',' }']
    ac += [' static function movedTitle(scene:String,r:Object):Boolean {return scene=="04_Perk_Tree"&&r.x==548&&r.y==89&&r.w==574&&r.h==54;}', '}']
    (ROOT/'authoring/theme/OuroborosReferenceEdges64.as').write_text('\n'.join(ac)+'\n')
    print(json.dumps({'revision':64,'profiles':len(profiles),'sharedSource':'02_Inventory','sourcePixelsUnmodified':True,'output':'authoring/reference-navigation-r63.json'}))


if __name__ == '__main__':
    main()
