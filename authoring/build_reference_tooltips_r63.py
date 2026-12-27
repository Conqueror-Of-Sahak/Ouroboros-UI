#!/usr/bin/env python3
"""Compile logical tooltip geometry without changing approved PNG bytes.

R79 uses five transparent silver frames at their original incoming resolution.
The old screenshot references remain preserved and verified independently.
Logical geometry stays 1536x1152; all labels and item facts remain live.
The historical extraction never replaces an R77-or-newer definition.
"""
from pathlib import Path
import hashlib
import json
import math
import shutil

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import ConvexHull

ROOT = Path(__file__).resolve().parents[1]
UPLOAD = ROOT.parents[1] / 'upload'
SOURCES = {'common': '07-6689.png', 'uncommon': '10-6685.png',
           'rare': '06-6688.png', 'exquisite': '09-6686.png', 'gold': '08-6687.png'}


def rect(x, y, w, h):
    return [[x, y], [x+w, y], [x+w, y+h], [x, y+h]]


STYLES = {
    'common': {
        'bounds': [83, 130, 1370, 860],
        'outer': rect(83, 130, 1370, 860),
        'inner': [[236, 162], [1295, 162], [1420, 286], [1420, 839],
                  [1290, 956], [237, 956], [115, 837], [115, 286]],
        'holes': [[194, 192, 710, 276], [1007, 180, 379, 296],
                  [188, 539, 1202, 82], [188, 688, 600, 79], [190, 842, 615, 83]],
        'title': [201, 194, 715, 108], 'rarity': [204, 299, 710, 87],
        'category': [206, 389, 720, 70], 'model': [1024, 187, 356, 291],
        'weight': [204, 536, 580, 83], 'value': [923, 536, 443, 83],
        'body': [204, 686, 1175, 101], 'footer': [205, 841, 1174, 83],
        'dividers': [[150, 476, 1237, 63], [150, 614, 1237, 63], [150, 785, 1237, 63]],
        'bullet': [748, 488, 39, 39], 'bulletTextOffset': 0, 'rowPitch': 90,
        'fonts': [92, 74, 60, 62, 64, 58], 'footerAlign': 'left', 'footerItalic': False,
        'colour': '#a8a8a3',
    },
    'uncommon': {
        'bounds': [96, 100, 1345, 931],
        'outer': [[140,108],[170,122],[721,121],[768,100],[816,121],[1367,121],
                  [1396,108],[1440,141],[1425,171],[1434,934],[1434,985],
                  [1397,1020],[1370,1008],[815,1008],[770,1030],[724,1008],
                  [168,1008],[140,1020],[99,982],[98,931],[105,174],[96,142]],
        'inner': [[333,153],[719,153],[749,173],[789,173],[818,153],[1203,153],
                  [1404,330],[1404,811],[1204,982],[820,982],[790,969],[750,969],
                  [719,982],[332,982],[129,811],[129,331]],
        'holes': [[215, 198, 737, 272], [998, 191, 350, 286],
                  [230, 543, 1115, 80], [299, 690, 1017, 92], [431, 851, 683, 92]],
        'title': [225, 198, 727, 109], 'rarity': [226, 307, 730, 84],
        'category': [225, 390, 736, 72], 'model': [1009, 193, 340, 289],
        'weight': [245, 541, 580, 83], 'value': [997, 541, 350, 83],
        'body': [237, 685, 1093, 112], 'footer': [344, 855, 851, 88],
        'dividers': [[203, 478, 1131, 61], [203, 621, 1131, 62], [204, 800, 1130, 62]],
        'bullet': [235, 712, 43, 43], 'bulletTextOffset': 74, 'rowPitch': 90,
        'fonts': [90, 72, 59, 63, 60, 60], 'footerAlign': 'center', 'footerItalic': True,
        'colour': '#87b968',
    },
    'rare': {
        'bounds': [68, 43, 1400, 1026],
        'outer': [[164,43],[205,71],[316,71],[340,85],[1197,85],[1221,71],
                  [1330,71],[1371,43],[1406,76],[1435,106],[1467,126],[1467,269],
                  [1452,298],[1452,851],[1467,884],[1467,996],[1400,1066],
                  [1371,1048],[1221,1048],[1197,1034],[339,1034],[315,1048],
                  [161,1048],[139,1067],[69,998],[69,887],[84,852],[84,298],
                  [68,270],[69,128],[104,98]],
        'inner': [[343,132],[1193,132],[1417,313],[1417,837],[1259,1003],
                  [279,1003],[115,837],[115,315]],
        'holes': [[216, 159, 738, 259], [1025, 151, 323, 270],
                  [212, 486, 1155, 91], [265, 643, 1082, 175], [459, 902, 700, 83]],
        'title': [226, 159, 738, 106], 'rarity': [226, 262, 738, 80],
        'category': [227, 340, 741, 76], 'model': [1021, 151, 331, 271],
        'weight': [226, 483, 600, 95], 'value': [909, 483, 449, 95],
        'body': [202, 641, 1156, 207], 'footer': [394, 904, 766, 88],
        'dividers': [[153, 420, 1229, 65], [153, 575, 1229, 66], [153, 847, 1229, 65]],
        'bullet': [199, 661, 43, 43], 'bulletTextOffset': 74, 'rowPitch': 101,
        'fonts': [94, 74, 60, 66, 56, 60], 'footerAlign': 'center', 'footerItalic': False,
        'colour': '#3cb1e9',
    },
    'exquisite': {
        'bounds': [108, 54, 1321, 997],
        'outer': [[167,55],[1369,55],[1427,111],[1427,991],[1369,1047],
                  [168,1047],[110,992],[109,112]],
        'inner': [[344,103],[1196,103],[1386,264],[1386,837],[1218,1004],
                  [324,1004],[154,838],[154,266]],
        'holes': [[229, 133, 710, 239], [983, 131, 318, 253],
                  [295, 438, 1030, 76], [297, 571, 1014, 242], [485, 884, 630, 85]],
        'title': [238, 134, 711, 101], 'rarity': [240, 229, 700, 84],
        'category': [242, 311, 703, 68], 'model': [985, 132, 321, 257],
        'weight': [307, 434, 563, 86], 'value': [959, 434, 360, 86],
        'body': [233, 568, 1082, 253], 'footer': [416, 886, 705, 87],
        'dividers': [[190, 385, 1159, 63], [190, 504, 1159, 63], [190, 833, 1159, 63]],
        'bullet': [232, 582, 50, 50], 'bulletTextOffset': 77, 'rowPitch': 88,
        'fonts': [86, 68, 56, 58, 51, 58], 'footerAlign': 'center', 'footerItalic': True,
        'colour': '#b47bc7',
    },
    'gold': {
        'bounds': [95, 42, 1348, 1006],
        'outer': [[96,43],[149,52],[201,45],[261,52],[1276,52],[1329,45],
                  [1387,53],[1441,43],[1430,100],[1430,980],[1441,1047],
                  [1374,1035],[1328,1042],[1270,1035],[266,1035],[209,1042],
                  [160,1035],[96,1047],[108,980],[107,108]],
        'inner': [[294,86],[1238,86],[1392,250],[1392,846],[1238,999],
                  [292,999],[145,848],[145,250]],
        'holes': [[240, 121, 729, 226], [1018, 103, 303, 250],
                  [302, 400, 1018, 76], [277, 528, 1050, 306], [460, 897, 680, 82]],
        'title': [249, 123, 710, 95], 'rarity': [250, 215, 710, 80],
        'category': [251, 288, 710, 66], 'model': [1016, 104, 312, 252],
        'weight': [314, 399, 546, 80], 'value': [931, 399, 395, 80],
        'body': [215, 526, 1110, 317], 'footer': [399, 900, 744, 84],
        'dividers': [[174, 353, 1192, 60], [174, 464, 1192, 61], [174, 852, 1192, 62]],
        'bullet': [215, 546, 43, 43], 'bulletTextOffset': 73, 'rowPitch': 78,
        'fonts': [86, 67, 53, 56, 51, 56], 'footerAlign': 'center', 'footerItalic': False,
        'colour': '#d4a62f',
    },
}

# Only mutable glyph/model wells are removed. Rarity names and the fixed
# Weight/Value/Enchantment-points captions are already the exact approved art.
# Individual clean Journal samples cover each hole at one source pixel per
# source pixel. No material is enlarged, repeated or tiled across the plate.
WELLS = {
 'common': [[194,193,710,111],[199,387,710,81],[1027,190,351,287],
            [427,539,152,79],[1113,539,100,79],[195,683,580,89],[743,850,54,72]],
 'uncommon': [[215,197,740,111],[216,390,730,79],[999,192,350,288],
              [469,542,146,82],[1186,543,126,81],[299,690,1005,94],
              [229,703,56,62],[1055,856,47,83]],
 'rare': [[216,159,738,108],[216,339,737,78],[1027,151,323,272],
          [464,486,151,91],[1105,486,135,91],[265,644,1005,85],[266,746,900,85],
          [193,655,55,57],[193,755,55,57],[1032,904,57,80]],
 'exquisite': [[229,134,710,101],[233,311,710,72],[984,131,320,258],
               [492,436,125,83],[1118,436,121,83],[301,570,914,78],
               [301,655,856,79],[301,740,910,80],[225,576,63,62],
               [225,662,63,62],[225,748,63,62],[1003,888,56,84]],
 'gold': [[240,122,729,97],[241,285,730,70],[1018,103,313,255],
          [513,399,122,81],[1098,399,156,81],[278,529,918,79],
          [278,607,854,79],[278,687,934,79],[278,766,861,79],
          [208,540,56,55],[208,620,56,55],[208,699,56,55],[208,778,56,55],
          [1001,901,79,81]],
}
NUMBER_FIELDS = {
 'common': [[434,533,351,88],[1120,533,260,88],[751,840,160,86]],
 'uncommon': [[477,536,394,92],[1193,537,190,91],[1058,853,160,90]],
 'rare': [[471,479,390,101],[1112,479,267,101],[1038,903,160,86]],
 'exquisite': [[498,430,363,91],[1124,430,238,91],[1009,886,160,90]],
 'gold': [[519,393,362,89],[1105,393,254,89],[1007,899,190,89]],
}


def patch_for(destination):
    x, y, w, h = destination
    sample = [1010, 503, 530, 328] if h > 170 else [535, 640, 1005, 170]
    assert w <= sample[2] and h <= sample[3], (destination, sample)
    # Matching dimensions, deliberately not a cover() scale.
    return {'dest': destination, 'sample': [sample[0]+(sample[2]-w)/2,
                                           sample[1]+(sample[3]-h)/2, w, h]}



def simplify(points, tolerance=.75):
    """Ramer-Douglas-Peucker simplification, below one original source pixel."""
    if len(points) <= 3:
        return points
    a, b = np.array(points[0]), np.array(points[-1])
    vec = b-a
    if (vec == 0).all():
        at = max(range(1, len(points)-1), key=lambda i: sum((np.array(points[i])-a)**2))
        return simplify(points[:at+1], tolerance)[:-1]+simplify(points[at:], tolerance)
    q = np.array(points[1:-1])-a
    distances = np.abs(q[:, 0]*vec[1]-q[:, 1]*vec[0])/np.sqrt(sum(vec*vec))
    at = int(np.argmax(distances))+1
    if distances[at-1] <= tolerance:
        return [points[0], points[-1]]
    return simplify(points[:at+1], tolerance)[:-1]+simplify(points[at:], tolerance)


def contour_polygons(mask, offset):
    # Pixel boundaries can share a vertex when two strokes touch diagonally.
    # Keep every directed edge and take the rightmost turn at a junction.
    mask = ndimage.binary_fill_holes(mask)
    edges = {}
    def add(a,b): edges.setdefault(a,set()).add(b)
    h, w = mask.shape
    for y, x in zip(*np.nonzero(mask)):
        x,y = int(x),int(y)
        if y == 0 or not mask[y-1, x]: add((x,y),(x+1,y))
        if x == w-1 or not mask[y, x+1]: add((x+1,y),(x+1,y+1))
        if y == h-1 or not mask[y+1, x]: add((x+1,y+1),(x,y+1))
        if x == 0 or not mask[y,x-1]: add((x,y+1),(x,y))
    directions = {(1,0):0,(0,1):1,(-1,0):2,(0,-1):3}
    order = {1:0,0:1,3:2,2:3}
    result = []
    while edges:
        start = next(iter(edges)); point = start; loop = []; previous = None
        while point in edges:
            loop.append(point)
            choices = edges[point]
            if previous is None: nxt = next(iter(choices))
            else:
                direction = directions[(point[0]-previous[0],point[1]-previous[1])]
                nxt = min(choices,key=lambda q:order[(directions[(q[0]-point[0],q[1]-point[1])]-direction)%4])
            choices.remove(nxt)
            if not choices: del edges[point]
            previous,point = point,nxt
            if point == start: break
        if point != start or len(loop) < 5: continue
        loop.append(start); poly = simplify(loop)
        if poly[-1] == poly[0]: poly.pop()
        if len(poly) >= 3: result.append([[int(x)+offset[0],int(y)+offset[1]] for x,y in poly])
    return result


def glyph_holes(source, wells, *, model_index=None, dilation=3, threshold=85, model_margin=40, model_clip=None):
    pixels = np.array(Image.open(source).convert('RGB'))
    result = []
    for i, (x,y,w,h) in enumerate(wells):
        region = pixels[y:y+h,x:x+w]
        # Baked ivory lettering is brighter than the dark leather. A eight
        # source-pixel dilation includes its antialiasing and engraved shadow.
        mask = region.max(axis=2) > threshold
        labels, count = ndimage.label(mask)
        area = np.bincount(labels.ravel())
        mask = np.isin(labels, np.flatnonzero(area >= 5)[1:])
        if i == model_index: # The example ring: exclude its full silhouette and shadow.
            ys,xs = np.nonzero(mask)
            if len(xs):
                hull = ConvexHull(np.column_stack([xs,ys]))
                polygon = np.column_stack([xs,ys])[hull.vertices]
                # Include the original model cast shadow, bounded by its chrome-free header well.
                center = polygon.mean(axis=0); vec = polygon-center
                polygon = polygon+vec/np.maximum(np.linalg.norm(vec,axis=1,keepdims=True),1)*model_margin
                poly = [[round(float(px+x),2),round(float(py+y),2)] for px,py in polygon]
                if model_clip:
                    for axis, edge, lower in [(0,model_clip[0],True),(0,model_clip[0]+model_clip[2],False),(1,model_clip[1],True),(1,model_clip[1]+model_clip[3],False)]:
                        out=[]
                        for a,b in zip(poly,poly[1:]+poly[:1]):
                            ain = a[axis]>=edge if lower else a[axis]<=edge
                            bin = b[axis]>=edge if lower else b[axis]<=edge
                            if ain:out.append(a)
                            if ain!=bin:
                                t=(edge-a[axis])/(b[axis]-a[axis]);out.append([round(a[0]+t*(b[0]-a[0]),2),round(a[1]+t*(b[1]-a[1]),2)])
                        poly=out
                result.append(poly)
            continue
        mask = ndimage.binary_dilation(mask, iterations=dilation)
        result.extend(contour_polygons(mask, (x,y)))
    return result

def scan(poly, y):
    xs = []
    for a, b in zip(poly, poly[1:]+poly[:1]):
        if min(a[1], b[1]) <= y < max(a[1], b[1]) and a[1] != b[1]:
            xs.append(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]))
    xs.sort()
    return list(zip(xs[::2], xs[1::2]))


def union(values):
    out = []
    for a, b in sorted(values):
        if not out or a > out[-1][1]+1e-6:
            out.append([a, b])
        else:
            out[-1][1] = max(out[-1][1], b)
    return out


def intervals(keep, holes, y):
    runs = union([r for p in keep for r in scan(p, y)])
    for c, d in union([r for p in holes for r in scan(p, y)]):
        result = []
        for a, b in runs:
            if d <= a or c >= b:
                result.append([a, b])
            else:
                if c > a: result.append([a, c])
                if d < b: result.append([d, b])
        runs = result
    return runs


def mesh(keep, holes=()):
    ys = sorted({y for p in [*keep, *holes] for _, y in p})
    out = []
    for ya, yb in zip(ys, ys[1:]):
        count = max(1, math.ceil((yb-ya)/4))
        for n in range(count):
            a, b = ya+(yb-ya)*n/count, ya+(yb-ya)*(n+1)/count
            top, bottom = intervals(keep, holes, a+1e-5), intervals(keep, holes, b-1e-5)
            if len(top) != len(bottom):
                # Polygon intersections require a topology split. The one
                # pixel band remains exact enough for source UV masking and
                # never changes any sampled source texel.
                for y in range(math.floor(a), math.ceil(b)):
                    low, high = max(a, y), min(b, y+1)
                    if high <= low: continue
                    for left, right in intervals(keep, holes, (low+high)*.5):
                        out.append([left, right, left, right, low, high])
                continue
            for (tl, tr), (bl, br) in zip(top, bottom):
                out.append([tl, tr, bl, br, a, b])
    return [[round(x, 5) for x in r] for r in out]


def f(value):
    return f'{int(value)}.f' if float(value).is_integer() else f'{value:.6f}'.rstrip('0')+'f'


def cpp_rect(r):
    return '{'+','.join(f(x) for x in r)+'}'


def write_native(data):
    """Compile the active card metadata without copying or editing artwork."""
    code = ['#pragma once', '// Logical 1536x1152 geometry; R79 transparent artwork retains incoming PNG bytes.',
            '#include "ui/OuroborosTooltipLayout.h"', '#include <array>', '#include <span>',
            'namespace FUI::OuroborosTooltipReference63 {',
            'using Rect=OuroborosTooltipLayout::Rect;',
            'struct Quad { float tl,tr,bl,br,top,bottom; };',
            'struct FadeQuad {Quad shape;unsigned alpha;};',
            'inline constexpr float SourceWidth=1536.f,SourceHeight=1152.f;',
            'inline constexpr float HoverWidth=600.f,DetailWidth=790.f;',
            'inline constexpr const char* MaterialAsset="'+data['material']['asset']+'";',
            'struct Patch {Rect destination,source;};',
            'struct Artwork { const char* id;const char* asset;OuroborosTooltipLayout::ReferenceSpec layout;',
            'std::span<const Quad> border;std::span<const Quad> silhouette;std::span<const FadeQuad> modelFeather;std::span<const Patch> patches;std::array<Rect,3> dividers;Rect bullet;',
            'unsigned rarityColour;bool italicFooter;bool centerFooter; };']
    for key, record in data['frames'].items():
        for suffix, polygons, holes in [('Border', record['borderKeep'], record['borderHoles']),
                                        ('Silhouette', record['borderKeep'], [])]:
            quads = mesh(polygons, holes)
            if suffix == "Border": quads += mesh(record.get("metalIslands", []))
            if suffix == 'Border': record['maskGeometry']['nativeQuads'] = len(quads)
            code.append(f'inline constexpr std::array<Quad,{len(quads)}> {key.title()}{suffix}{{{{')
            code.extend('  {'+','.join(f(x) for x in row)+'},' for row in quads)
            code.append('}};')
        fade=[(q,band['alpha']) for band in record['modelFeather'] for q in mesh([band['outer']],[band['inner']])]
        record['maskGeometry']['nativeFeatherQuads']=len(fade)
        code.append(f'inline constexpr std::array<FadeQuad,{len(fade)}> {key.title()}ModelFeather{{{{')
        code.extend('  {{'+','.join(f(x) for x in q)+'},'+str(alpha)+'},' for q,alpha in fade)
        code.append('}};')
        code.append(f'inline constexpr std::array<Patch,{len(record["patches"])}> {key.title()}Patches{{{{')
        code.extend('  {'+cpp_rect(p['dest'])+','+cpp_rect(p['sample'])+'},' for p in record['patches'])
        code.append('}};')
    code.append('inline constexpr std::array<Artwork,5> Styles{{')
    for key, r in data['frames'].items():
        fields = ['bounds', 'title', 'rarity', 'category', 'model', 'weight', 'value', 'body', 'footer']
        layout = '{'+','.join(cpp_rect(r[k]) for k in fields)+','+cpp_rect(r['bodyText'])+','+\
                 '{'+','.join(f(n) for n in r['fonts'])+'},'+f(r['rowPitch'])+','+f(r['bulletTextOffset'])+'}'
        code.append('  {"'+key+'","'+r['asset']+'",'+layout+','+key.title()+'Border,'+key.title()+'Silhouette,'+key.title()+'ModelFeather,'+key.title()+'Patches,{{'+
                    ','.join(cpp_rect(v) for v in r['dividers'])+'}},'+cpp_rect(r['bullet'])+',0x'+r['colour'][1:]+
                    ','+str(r['footerItalic']).lower()+','+str(r['footerAlign']=='center').lower()+'},')
    code += ['}};', 'inline const Artwork& For(unsigned tier){return Styles[(std::min)(tier,4u)];}', '}']
    (ROOT/'native/GridInventory/src/ui/OuroborosTooltipReference63.h').write_text('\n'.join(code)+'\n')


def validate_reference_sources(data):
    """Validate current approved art and archived original references separately.

    R79 must never bless a changed original by replacing its expected digest
    with the incoming frame digest. Every existing shipping owner is checked,
    and native plus preview copies are mandatory.
    """
    revision = int(str(data['revision']).removeprefix('R'))
    shipping = 0
    for key, record in data['frames'].items():
        original = ROOT/'authoring/reference-tooltips-r63'/(key+'.png')
        original_hash = record['originalSha256'] if revision >= 79 else record['sha256']
        if hashlib.sha256(original.read_bytes()).hexdigest() != original_hash:
            raise ValueError('Archived original tier artwork changed: '+key)
        if revision < 79:
            continue
        approved = ROOT/record['approvedAsset']
        if hashlib.sha256(approved.read_bytes()).hexdigest() != record['sha256']:
            raise ValueError('Approved R79 tier artwork changed: '+key)
        with Image.open(approved) as image:
            if list(image.size) != record['sourceSize'] or image.mode != 'RGBA':
                raise ValueError('Approved R79 tier dimensions or alpha format changed: '+key)
            if image.width*data['reference'][1] != image.height*data['reference'][0]:
                raise ValueError('Approved R79 tier must preserve logical aspect: '+key)
        mandatory = [ROOT/'PC-Preview/preview-assets'/record['asset'],
                     ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'/record['asset']]
        owners = set(ROOT.rglob(record['asset'])) | set(mandatory)
        for owner in owners:
            if not owner.is_file() or hashlib.sha256(owner.read_bytes()).hexdigest() != record['sha256']:
                raise ValueError('R79 shipping tier differs from approved art: '+str(owner.relative_to(ROOT)))
            shipping += 1
    return {'approvedSources': len(data['frames']) if revision >= 79 else 0,
            'originalReferences': len(data['frames']), 'shippingCopies': shipping}


def main():
    metadata = ROOT/'authoring/reference-tooltips-r63.json'
    current = json.loads(metadata.read_text()) if metadata.exists() else None
    if current and int(str(current['revision']).removeprefix('R')) >= 77:
        verified = validate_reference_sources(current)
        if all(record.get('slimSlices') for record in current['frames'].values()):
            # Fixed card fields are archived only. Regenerate the active slim
            # shell header without reviving old model wells or divider meshes.
            import build_slim_tooltip_frames_r79
            build_slim_tooltip_frames_r79.main()
        else:
            write_native(current)
        metadata.write_text(json.dumps(current, indent=2)+'\n')
        js = ROOT/'PC-Preview/concept-tooltip-r63.js'
        text = js.read_text()
        start, end = '/* tooltip-reference-r63:start */', '/* tooltip-reference-r63:end */'
        before, rest = text.split(start, 1)
        _, after = rest.split(end, 1)
        js.write_text(before+start+json.dumps(current, separators=(',', ':'))+end+after)
        print(json.dumps({'revision':current['revision'], 'styles':list(current['frames']),
                          'sourcePixelsUnmodified':True, 'verified':verified,
                          'material':current['material']['asset']}))
        return
    reference = ROOT/'authoring/reference-tooltips-r63'
    owners = [ROOT/'PC-Preview/preview-assets/concepts-r63/tooltips',
              ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/concepts-r63/tooltips',
              ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-r63/tooltips',
              ROOT/'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets/concepts-r63/tooltips']
    for folder in [reference, *owners]: folder.mkdir(parents=True, exist_ok=True)
    for key, original in SOURCES.items():
        source = reference/(key+'.png')
        if not source.exists(): shutil.copyfile(UPLOAD/original, source)
        for owner in owners: shutil.copyfile(source, owner/(key+'.png'))
        record = STYLES[key]
        record.update({'id': key, 'label': key.title(), 'sourceFile': original,
                       'asset': f'concepts-r63/tooltips/{key}.png',
                       'sha256': hashlib.sha256(source.read_bytes()).hexdigest()})
        record['borderKeep'] = [record['outer']]
        model_clip = {'common':[985,175,417,312],'uncommon':[975,166,410,326],'rare':[990,141,412,296],'exquisite':[950,109,417,294],'gold':[980,88,395,279]}[key]
        record['borderHoles'] = glyph_holes(source, WELLS[key], model_index=2, dilation=8, model_margin=70, model_clip=model_clip)
        model_polys=[glyph_holes(source,[WELLS[key][2]],model_index=0,model_margin=margin,model_clip=model_clip)[0] for margin in [70,60,50,40,30]]
        record['modelFeather']=[{'outer':model_polys[i],'inner':model_polys[i+1],'alpha':[204,153,102,51][i]} for i in range(4)]
        record['maskGeometry'] = {'polygons': len(record['borderHoles']), 'vertices': sum(len(p) for p in record['borderHoles']), 'glyphDilationSourcePixels': 8, 'modelShadowMarginSourcePixels': 70, 'modelTransition': 'four source-mask alpha bands, original RGB retained', 'simplifyToleranceSourcePixels': .75}
        record['patches'] = [patch_for(r) for r in WELLS[key]]
        model_poly = model_polys[0]
        x0,y0 = np.floor(np.min(model_poly,axis=0)).astype(int); x1,y1 = np.ceil(np.max(model_poly,axis=0)).astype(int)
        record['patches'][2] = patch_for([int(x0),int(y0),int(x1-x0),int(y1-y0)])
        record['weightCaption'] = record['weight']
        record['valueCaption'] = record['value']
        record['footerCaption'] = record['footer']
        record['weight'],record['value'],record['footer'] = NUMBER_FIELDS[key]
        record['bodyText'] = [record['body'][0]+record['bulletTextOffset'], record['body'][1],
                              record['body'][2]-record['bulletTextOffset'], record['body'][3]]
    data = {
        'revision': 63, 'reference': [1536, 1152], 'sourcePixelsUnmodified': True,
        'hoverWidth': 600, 'detailWidth': 790,
        'material': {'asset': 'concepts-v2/06_Journal.png', 'size': [1671, 941],
                     'method': 'Each mutable well uses one same-size clean source UV sample. Only mutable glyph/model silhouettes are masked; all remaining original plate pixels remain visible. No tiling, cover magnification, filter or pixel editing.'},
        'frames': STYLES,
        'rules': ['Preserve the complete card aspect, rails, gems, corners and original divider geometry.',
                  'All changing names, category labels, Weight/Value numbers, effects, scores and model imagery are live content. Fixed rarity and ledger captions retain their original pixels.',
                  'Overflow scrolls inside measured reading wells; frame geometry never grows or becomes thinner.',
                  'The offline preview does not substitute a painted ring for the actual native selected-instance model.'],
    }
    (ROOT/'authoring/reference-tooltips-r63.json').write_text(json.dumps(data, indent=2)+'\n')
    js = ROOT/'PC-Preview/concept-tooltip-r63.js'
    if js.exists():
        text = js.read_text()
        start, end = '/* tooltip-reference-r63:start */', '/* tooltip-reference-r63:end */'
        if start in text:
            before, rest = text.split(start, 1)
            _, after = rest.split(end, 1)
            js.write_text(before+start+json.dumps(data, separators=(',', ':'))+end+after)
    write_native(data)
    (ROOT/'authoring/reference-tooltips-r63.json').write_text(json.dumps(data, indent=2)+'\n')
    print(json.dumps({'styles': list(STYLES), 'sourcePixelsUnmodified': True,
                      'bounds': {k: v['bounds'] for k, v in STYLES.items()},
                      'owners': len(owners)}, indent=2))


if __name__ == '__main__': main()
