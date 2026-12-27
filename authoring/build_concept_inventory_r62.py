"""Measure/compile the approved Inventory illustration into live UI chrome.

The PNG is never edited. The output is only geometry and source UVs. Dynamic
portraits, item models, record names, values and the actual world are excluded
from the artwork. Fixed captions and gamepad legends retain original pixels;
native and browser owners draw mutable contents and own all interaction.
"""
from pathlib import Path
import hashlib, json, math
import numpy as np
from PIL import Image
from scipy import ndimage
from build_reference_tooltips_r63 import contour_polygons, mesh as glyph_mesh

ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT = 1672, 941
SCALE = 1536 / WIDTH


def rect(x, y, w, h):
    return [[x, y], [x+w, y], [x+w, y+h], [x, y+h]]


def rounded(x, y, w, h, r):
    points = []
    for cx, cy, start in [(x+r,y+r,180),(x+w-r,y+r,270),
                           (x+w-r,y+h-r,0),(x+r,y+h-r,90)]:
        for i in range(9):
            a = math.radians(start + i * 90/8)
            points.append([round(cx+r*math.cos(a),3), round(cy+r*math.sin(a),3)])
    return points


def arch_photo(x, top, w, bottom):
    # The circular portrait opening is wider than the nameplate's inner field.
    r = w/2
    points = [[x, bottom], [x, top+r]]
    for i in range(25):
        a = math.pi + i*math.pi/24
        points.append([round(x+r+r*math.cos(a),3),round(top+r+r*math.sin(a),3)])
    points.extend([[x+w,bottom]])
    return points


# R64: follow the outer silver edge rather than a rectangle through source
# scenery. Corner tips keep their own bounds; the long rails retain full width.
outer = [[50,102],[51,102],[58,105],[62,102],[65,100],[72,97],
         [80,95.5],[149,95.5],[156,94.5],[160,93],[165,89.5],
         [170,85.5],[176,82.5],[184,80.5],[193,78.5],[196,78],
         [1476,78],[1491,82],[1510,96],
         [1603,97],[1613,103],[1622,101],[1620,113],[1624,127],
         [1623.5,880],[1623,912],[1625,925],[1610,924],
         [64,924],[45,925],[47,912],[47.5,132],[45.5,126],
         [48,119],[51,114],[50,102]]
nav_left = [[381,11],[405,21],[437,10],[455,16],[470,30],[471,37],
            [455,28],[448,30],[443,42],[442,49],[447,57],[455,62],
            [466,61],[462,71],[454,77],[436,78],[431,69],[422,78],
            [384,79],[394,67],[400,51],[404,37],[397,28],[388,24]]
nav_right = [[WIDTH-x,y] for x,y in nav_left[::-1]]
nav = [nav_left, nav_right, [[486,34],[1184,34],[1205,49],[1205,76],[468,76],[466,68],[475,44]],
       [[802,75],[819,79],[837,97],[852,80],[873,75]]]
# The world aperture follows the actual inner arch, including the pendant's
# concave notch. The previous coarse arch left a band of painted sky and cut
# into the straight inner silver rails. No backdrop pixels are a game UI asset.
world = [[1318.5,162],[1302,165],[1281.5,170],[1268.5,175],
         [1257.5,180],[1241.5,190],[1228.5,200],[1218.5,210],
         [1210.5,220],[1204.5,230],[1198.5,240],[1195.5,250],
         [1192.5,260],[1191.5,270],[1192.5,280],[1197.5,290],
         [1199,300],[1199,782],[1207,798],[1248,810],
         [1290,807],[1303,810],[1313,815],[1327,805],[1332,798],[1336,795],[1340,799],[1345,806],[1359,815],[1369,811],[1404,808],[1444,796],[1447,782],
         [1447,300],[1449,290],[1454.5,280],[1456,270],
         [1455.5,260],[1453,250],[1449.5,240],[1444.5,230],
         [1438,220],[1430,210],[1420.5,200],[1408.5,190],
         [1392.5,180],[1383,175],[1370,170],[1352,165],
         [1332,162],[1331,168],[1328.5,175],[1326,180],
         [1323.5,175],[1320.5,168]]
socket_boxes = [[1125,291,66,83],[1458,291,66,83],
                [1125,389,66,87],[1458,389,66,87],
                [1125,490,66,88],[1458,490,66,88],
                [1125,593,66,88],[1458,593,66,88],
                [1125,696,66,91],[1458,696,66,91]]
socket_holes = [rounded(*r,15) for r in socket_boxes]
nav_holes = [rect(493,47,29,18),rect(530,42,166,27),rect(744,41,184,29),
             rect(984,42,146,27),rect(1148,47,30,18)]

party = []
for i, (x,w) in enumerate([(226,112),(337,113),(448,114),(558,114),(669,116)]):
    photo = arch_photo(x+8,104,w-16,198)
    party.append({'rect':[x,89,w,144], 'photo':photo,
                  'photoRect':[x+8,104,w-16,94], 'name':[x+9,201,w-18,22]})
party_keep = [rect(182,91,635,141)]
party_holes = [r for p in party for r in [p['photo'],rect(*p['name'])]]
# Fixed LT/RT glyph plates remain part of the original assembly.

stats_rect = [839,245,264,612]
fields = {
 'name':[856,286,228,26], 'portrait':[938,320,65,56],
 'race':[849,333,80,31], 'level':[1011,333,83,31],
 'xpText':[856,378,234,22], 'xp':[868,402,207,7],
 'healthLabel':[852,453,70,19], 'healthValue':[852,473,70,21],
 'magickaLabel':[934,453,75,19], 'magickaValue':[935,473,73,21],
 'staminaLabel':[1017,453,77,19], 'staminaValue':[1017,473,77,21],
 'armorLabel':[853,532,69,18], 'armorValue':[853,550,69,21],
 'damageLabel':[935,532,73,18], 'damageValue':[935,550,73,21],
 'carryLabel':[1014,532,84,18], 'carryValue':[1017,550,78,21],
 'fireLabel':[855,606,111,19], 'fireValue':[855,626,111,20],
 'frostLabel':[976,606,117,19], 'frostValue':[976,626,117,20],
 'shockLabel':[855,678,111,16], 'shockValue':[855,694,111,22],
 'poisonLabel':[976,678,117,16], 'poisonValue':[976,694,117,22],
 'regen_healthLabel':[896,724,137,21], 'regen_healthValue':[1040,724,51,21],
 'regen_magickaLabel':[896,749,137,21], 'regen_magickaValue':[1040,749,51,21],
 'regen_staminaLabel':[896,773,137,21], 'regen_staminaValue':[1040,773,51,21],
 'goldLabel':[914,811,70,26], 'goldValue':[1001,811,86,26]
}
icons = {
 'health':[871,425,31,28], 'magicka':[956,422,29,32],
 'stamina':[1037,425,39,29], 'armor':[871,502,31,30],
 'damage':[955,501,34,31], 'carry':[1043,500,33,32],
 'fire':[894,574,29,33], 'frost':[1022,576,34,32],
 'shock':[894,648,28,31], 'poison':[1025,649,27,30],
 'regen_health':[861,725,27,21], 'regen_magicka':[861,748,26,25],
 'regen_stamina':[859,775,32,19], 'gold':[871,810,34,26]
}
def centered_scale(box, scale):
    x,y,w,h=box
    return [round(x+w*(1-scale)/2,5),round(y+h*(1-scale)/2,5),
            round(w*scale,5),round(h*scale,5)]


# R64 changes content density only. The sculpture and cell boundaries stay
# at their original source size. Isolated source glyphs are rendered smaller;
# the original full-size glyph silhouettes are removed from the passive plate
# so no second icon, caption, shadow or clipped text remains beneath them.
ICON_SCALE, LABEL_SCALE, VALUE_SCALE, IDENTITY_SCALE = .82, .86, .86, .9
source_fields = dict(fields)
icon_dest = {}
for key,box in source_fields.items():
    if key.endswith('Label'):
        fields[key] = centered_scale(box,LABEL_SCALE)
stats_artwork = []
fixed_ground_wells = []
fixed_glyph_holes = []
stat_clear_masks = {}
source_image = ROOT/'authoring/reference-concepts-v2/02_Inventory.png'
source_pixels = np.array(Image.open(source_image).convert('RGB')).astype(float)
# The R63 nominal icon rectangles were placement guides, not full source
# bounds. These extraction windows include every tip, rim and shadow. Chrome
# touching an extraction edge is excluded by the foreground masks below.
stat_icon_sources = {
 'health':[868,422,37,34], 'magicka':[951,416,40,41],
 'stamina':[1033,421,46,37], 'armor':[868,498,38,37],
 'damage':[951,497,43,39], 'carry':[1038,497,43,38],
 'fire':[890,571,37,39], 'frost':[1018,573,42,37],
 'shock':[890,644,36,38], 'poison':[1021,643,35,39],
 'regen_health':[858,722,33,27], 'regen_magicka':[858,745,32,31],
 'regen_stamina':[856,769,38,29], 'gold':[868,807,43,32]
}


def component_mask(mask, reject_edges=False, min_area=5):
    labels,count=ndimage.label(mask)
    area=np.bincount(labels.ravel())
    keep=np.flatnonzero(area>=min_area)
    keep=keep[keep!=0]
    if reject_edges:
        edge=np.unique(np.concatenate([labels[0,:],labels[-1,:],labels[:,0],labels[:,-1]]))
        keep=keep[~np.isin(keep,edge)]
    return np.isin(labels,keep)


def largest_component(mask):
    labels,count=ndimage.label(mask)
    if not count:return mask
    area=np.bincount(labels.ravel());area[0]=0
    return labels==int(np.argmax(area))


def stat_glyphs(kind,key,box,dilation):
    x,y,w,h=box
    region=source_pixels[y:y+h,x:x+w]
    r,g,b=region[:,:,0],region[:,:,1],region[:,:,2]
    maximum,minimum=region.max(axis=2),region.min(axis=2)
    chrome=component_mask((maximum>85)&((maximum-minimum)<maximum*.22))
    # Only neutral bright strokes connected to a source-window edge belong to
    # adjacent metalwork. White highlights enclosed by an icon remain intact.
    chrome &= ~component_mask(chrome,reject_edges=True)
    if kind=='label':
        foreground=component_mask((maximum>85)&((maximum-minimum)<maximum*.33),reject_edges=True)
        protected=component_mask(maximum>85)&~foreground
    elif key in ('health','regen_health'):
        foreground=component_mask((r>g*1.02)&(r>b*1.2)&(maximum>60),min_area=3)
        protected=chrome
    elif key in ('magicka','shock','regen_magicka'):
        blue=(b>r*1.22)&(b>g*.82)
        gold=(r>b*1.15)&(g>b*1.02)
        foreground=component_mask((blue|gold if key=='regen_magicka' else blue)&(maximum>60),min_area=3)
        protected=chrome
    elif key=='frost':
        foreground=component_mask((g>r*1.25)&(b>r*1.35)&(maximum>65),min_area=3)
        protected=chrome
    elif key=='fire':
        foreground=component_mask((r>g*1.12)&(g>b*1.22)&(maximum>65),min_area=3)
        protected=chrome
    elif key=='poison':
        foreground=component_mask((g>r*1.04)&(g>b*1.45)&(maximum>65),min_area=3)
        protected=chrome
    elif key in ('stamina','regen_stamina'):
        foreground=component_mask((r>b*1.15)&(g>b*1.05)&(maximum>65),min_area=3)
        protected=chrome
    else:
        foreground=component_mask(maximum>75,reject_edges=True)
        protected=component_mask(maximum>75)&~foreground
    if kind=='icon' and key!='gold':
        # Tiny warm fragments of nearby metal are not part of a stat icon.
        # Join one-pixel highlight gaps, then keep the actual central emblem.
        # The coin pile deliberately retains its separate overlapping coins.
        foreground=largest_component(ndimage.binary_closing(foreground))
    foreground=ndimage.binary_fill_holes(foreground)
    if dilation:foreground=ndimage.binary_dilation(foreground,iterations=dilation)
    foreground &= ~protected
    return contour_polygons(foreground,(x,y))


def glyph_target(source,anchor,scale,y_shift=0):
    sx,sy,sw,sh=source;ax,ay,aw,ah=anchor
    cx,cy=ax+aw/2,ay+ah/2
    return [round(cx+(sx-cx)*scale,5),round(cy+(sy-cy)*scale+y_shift,5),
            round(sw*scale,5),round(sh*scale,5)]


def visible_target(polys,source,target):
    sx,sy,sw,sh=source;dx,dy,dw,dh=target
    xs=[dx+(x-sx)*dw/sw for p in polys for x,y in p]
    ys=[dy+(y-sy)*dh/sh for p in polys for x,y in p]
    return [round(min(xs),5),round(min(ys),5),round(max(xs)-min(xs),5),round(max(ys)-min(ys),5)]


for kind,boxes in [('icon',icons),('label',{k[:-5]:r for k,r in source_fields.items() if k.endswith('Label')})]:
    for key,anchor in boxes.items():
        scale = ICON_SCALE if kind == 'icon' else LABEL_SCALE
        source = stat_icon_sources[key] if kind=='icon' else [anchor[0]-2,anchor[1]-2,anchor[2]+4,anchor[3]+4]
        shift = (-2 if key in ('health','magicka','stamina','armor','damage','carry') else -1 if key in ('fire','frost','shock','poison') else 0) if kind=='icon' else 0
        target = glyph_target(source,anchor,scale,shift)
        bands=[{'alpha':alpha,'keep':stat_glyphs(kind,key,source,dilation)} for dilation,alpha in [(2,64),(1,128),(0,255)]]
        keep = bands[0]['keep']
        holes = stat_glyphs(kind,key,source,3)
        if not keep:raise ValueError('Empty stat glyph '+kind+':'+key)
        visible = visible_target(keep,source,target)
        if kind=='icon':icon_dest[key]=visible
        else:fields[key+'Label']=visible
        stats_artwork.append({'key':kind+':'+key,'source':source,'target':target,
                              'visibleTarget':visible,'scale':scale,'keep':keep,'maskBands':bands})
        fixed_ground_wells.append(source)
        fixed_glyph_holes.extend(holes)
        stat_clear_masks[kind+':'+key]=holes
stats_artwork=[piece for piece in stats_artwork if piece['key']!='label:gold']
fields['goldLabel']=[913,811,85,26]
fields['goldValue']=[1000,811,76,26]

# A few original colored tips overlap a metal arch/row edge. Reuse the same
# unoccluded arch/edge from a neighbouring source cell beneath just those
# masked glyph pixels; this avoids a gap when the smaller icon moves inward.
stat_edge_repairs = [
 {'key':'magicka','source':[870,414,33,11],'target':[954.5,414,33,11]},
 {'key':'fire','source':[1021,572,33,9],'target':[892,572,33,9]},
 {'key':'shock','source':[1021,572,33,10],'target':[891.5,646,33,10]},
 {'key':'poison','source':[1021,572,35,10],'target':[1021,646,35,10]},
 {'key':'regen_stamina','source':[1002,770,35,5],'target':[858,770,35,5]}
]


def clip_rect(poly,box):
    x,y,w,h=box
    for axis,edge,lower in [(0,x,True),(0,x+w,False),(1,y,True),(1,y+h,False)]:
        result=[]
        if not poly:break
        for a,b in zip(poly,poly[1:]+poly[:1]):
            ain=a[axis]>=edge if lower else a[axis]<=edge
            bin=b[axis]>=edge if lower else b[axis]<=edge
            if ain:result.append(a)
            if ain!=bin:
                t=(edge-a[axis])/(b[axis]-a[axis])
                result.append([round(a[0]+t*(b[0]-a[0]),5),round(a[1]+t*(b[1]-a[1]),5)])
        poly=result
    return poly


for patch in stat_edge_repairs:
    sx,sy,sw,sh=patch['source'];dx,dy,dw,dh=patch['target']
    patch['keep']=[]
    for poly in stat_clear_masks['icon:'+patch['key']]:
        clipped=clip_rect(poly,patch['target'])
        if len(clipped)>=3:patch['keep'].append([[x+sx-dx,y+sy-dy] for x,y in clipped])
stat_cell_bounds = {
 'health':[844,415,84,80], 'magicka':[929,415,83,80], 'stamina':[1013,415,86,80],
 'armor':[844,496,84,77], 'damage':[929,496,83,77], 'carry':[1013,496,86,77],
 'fire':[844,574,128,73], 'frost':[973,574,126,73],
 'shock':[844,648,128,71], 'poison':[973,648,126,71]
}
stat_cells = {key:{'bounds':bounds,'icon':icon_dest[key],'label':fields[key+'Label'],'value':fields[key+'Value']}
              for key,bounds in stat_cell_bounds.items()}


def stat_interior(bounds):
    x,y,w,h=bounds
    left,right=x+8,x+w-7
    top=y+(6 if w<100 else 5)
    spring=y+(38 if w<100 else 34)
    bottom=y+h-6
    cx=(left+right)/2;rx=(right-left)/2;ry=spring-top
    points=[[left,bottom],[left,spring]]
    for index in range(25):
        a=math.pi+index*math.pi/24
        points.append([round(cx+rx*math.cos(a),4),round(spring+ry*math.sin(a),4)])
    points.extend([[right,bottom]])
    return points


# Continuous interior apertures replace every old example glyph/shadow. The
# original raised arches, columns, corners and rules remain outside these
# openings. One existing dark leather sample backs the complete ledger, so
# individual labels never leave a rectangular or jagged material patch.
stat_interiors=[stat_interior(bounds) for bounds in stat_cell_bounds.values()]
stat_interiors.extend([rect(853,334,72,34),rect(1017,334,76,34),rect(872,380,201,19),
                       rect(856,725,235,19),rect(856,750,235,19),rect(856,775,235,19),
                       rounded(863,813,224,21,6)])
# Text lives wholly inside the continuous cell/ledger apertures. Expanding a
# numerical glyph mask beyond its source box can mistake a nearby bevel for
# part of a digit, cutting the HEALTH/SHOCK rails or the XP trough. Only the
# colored icon tips that actually cross an arch/ledger rule need an additional
# cutout; their edge repairs above restore that specific occluded metalwork.
icon_glyph_holes=[poly for key,polys in stat_clear_masks.items()
                  if key.startswith('icon:') for poly in polys]
# The carved character nameplate remains its reference heading. Race, level,
# XP, numerical stats and percentages keep their actual data owners.
stats_live_fields = {k:r for k,r in fields.items() if k in ('portrait','race','level','xpText','xp') or k.endswith('Value')}
stats_holes = [rect(*fields[key]) for key in ('portrait','xp')] + stat_interiors + icon_glyph_holes
shell_holes = [rect(68,227,769,643),rect(182,89,636,146),rect(*stats_rect),
               rect(847,141,246,99),world,*socket_holes]

data = {
 'revision':'R64', 'scene':'02_Inventory', 'reference':[WIDTH,HEIGHT],
 'sourceSha256':hashlib.sha256((ROOT/'authoring/reference-concepts-v2/02_Inventory.png').read_bytes()).hexdigest(),
 'sourcePixelsUnmodified':True, 'referenceToNative':SCALE,
 'grid':{'logicalColumns':17,'logicalRows':14,'visibleRows':14,'startingCells':153,
         'rect':[92.875,234,718.25,591.5], 'cell':42.25,
         'reason':'All 238 cells fit in fourteen unchanged 42.25px square rows. The inventory never scrolls or resizes its cells.'},
 'outer':outer,'worldOpening':world,'sockets':socket_boxes,'navKeep':nav,'navHoles':nav_holes,
 'shell':{'keep':[outer,*nav],'holes':shell_holes},
 'underlay':{'keep':[rect(44,78,1584,848)],'holes':[world]},
 'party':{'keep':party_keep,'holes':party_holes,'cells':party},
 'stats':{'rect':stats_rect,'keep':[rect(*stats_rect)],'holes':stats_holes,
          'fields':fields,'sourceFields':source_fields,'liveFields':stats_live_fields,
          'icons':icons,'iconDest':icon_dest,'sourceName':'DOVAHKIIN',
          'sourceCaptionsRetained':True,'resizedArtwork':stats_artwork,
          'fixedGroundWells':fixed_ground_wells,'frameRepairPatches':stat_edge_repairs,'cells':stat_cells,
          'interiors':stat_interiors,'material':'black-leather-r62','glyphFeatherAlpha':[64,128,255],
          'contentScale':{'icons':ICON_SCALE,'labels':LABEL_SCALE,'values':VALUE_SCALE,'identity':IDENTITY_SCALE},
          'fontSizes':{'name':22,'race':16*IDENTITY_SCALE,'level':14.5*IDENTITY_SCALE,'xpText':17.5*IDENTITY_SCALE,
                       'primaryValue':20*VALUE_SCALE,'resistanceValue':19*VALUE_SCALE,
                       'regenValue':17*VALUE_SCALE,'goldValue':21*VALUE_SCALE},
          'frameSizeUnchanged':True,'sourceGlyphsReused':True},
 'gridFrame':{'source':[69,228,766,635],'target':[69,228,766,635],
              'caption':[102,829,222,34], 'captionLabel':[140,834,169,23],
              'sourceCaption':[102,829,222,34], 'sourceCaptionText':[140,834,169,23]},
 'nav':{'rect':[379,9,916,88], 'title':[742,39,191,35],
        'previous':[538,40,166,34],'next':[983,40,153,34],
        'previousGlyph':[485,42,41,28],'nextGlyph':[1141,42,45,28]},
 'footer':[185,884,1349,30], 'character':[1200,258,251,541],
 'storage':{'frame':[841,106,258,137],'tabs':[[847,106,133,27],[989,106,106,27]],
            'grid':[871,141,198,99],'columns':6,'visibleRows':3,'cell':33,
            'note':'Six square 33px cells are centered inside the unchanged 246px-wide concept tray. The 24px gutters preserve square item geometry.'},
 'adaptations':['The original frame, caption plaque and all sculpted corners keep their literal source bounds.','The inventory is 17 columns by 14 rows at the unchanged cell size; every row is visible without scrolling.'],
 'native':{'liveWorldAperture':True,'liveItemModels':True,'livePortraits':True}
}


def scan(poly, y):
    xs=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        if min(a[1],b[1])<=y<max(a[1],b[1]) and a[1]!=b[1]:
            xs.append(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]))
    xs.sort()
    return list(zip(xs[::2],xs[1::2]))


def union(intervals):
    result=[]
    for a,b in sorted(intervals):
        if not result or a>result[-1][1]+1e-6: result.append([a,b])
        else: result[-1][1]=max(result[-1][1],b)
    return result


def intervals(keep,holes,y):
    runs=union([r for p in keep for r in scan(p,y)])
    for c,d in union([r for p in holes for r in scan(p,y)]):
        next_runs=[]
        for a,b in runs:
            if d<=a or c>=b: next_runs.append([a,b])
            else:
                if c>a:next_runs.append([a,c])
                if d<b:next_runs.append([d,b])
        runs=next_runs
    return runs


def mesh(keep,holes):
    # Every scan break is a geometry vertex, never a source texture alteration.
    ys=sorted(set(y for p in keep+holes for _,y in p))
    quads=[]
    for ya,yb in zip(ys,ys[1:]):
        count=max(1,math.ceil((yb-ya)/6))
        for i in range(count):
            a=ya+(yb-ya)*i/count;b=ya+(yb-ya)*(i+1)/count
            top=intervals(keep,holes,a+1e-5);bot=intervals(keep,holes,b-1e-5)
            if len(top)!=len(bot):
                raise ValueError(f'Mask topology changed within band {a},{b}: {top} / {bot}')
            for (tl,tr),(bl,br) in zip(top,bot):
                quads.append([round(tl,4),round(tr,4),round(bl,4),round(br,4),round(a,4),round(b,4)])
    return quads


def f(value):
    return (str(int(value))+'.f') if float(value).is_integer() else (format(value,'.6f').rstrip('0')+'f')


from nordic_frame_r71 import FRAMES
# R73 retirement geometry includes measured corner polygons as well as bands.
shell_holes.extend(rect(*r) if len(r)==4 and isinstance(r[0],(int,float)) else r
                   for r in FRAMES['inventory']['holes'])
data['shell']['holes']=shell_holes
data['nordicFrame71']='inventory'

def main():
    if (ROOT/'authoring/approved-reference-chrome-r79.json').exists():
        from build_approved_reference_chrome_r79 import main as approved_reference
        approved_reference()
        return
    current = json.loads((ROOT/"authoring/concept-inventory-r62.json").read_text())
    if current.get("revision") == 77:
        raise RuntimeError("R77 uses checked-in live geometry. Run build_chrome_r77.py instead of the historical image-mask extractor.")
    output=ROOT/'authoring/concept-inventory-r62.json'
    output.write_text(json.dumps(data,indent=2)+'\n')
    code=['#pragma once','// Generated geometry only; approved source PNG pixels remain unchanged.',
          '#include "ui/OuroborosLayout.h"','#include <array>',
          'namespace FUI::OuroborosConceptInventoryData62 {',
          'struct Quad { float tl,tr,bl,br,top,bottom; };',
          'inline constexpr float SourceWidth=1672.f,SourceHeight=941.f,ToReference=1536.f/1672.f;',
          'inline constexpr float StatIconScale='+f(ICON_SCALE)+',StatLabelScale='+f(LABEL_SCALE)+',StatValueScale='+f(VALUE_SCALE)+',StatIdentityScale='+f(IDENTITY_SCALE)+';',
          'inline constexpr const char* Asset="concepts-v2/02_Inventory.png";',
          'inline constexpr const char* Material="concepts-v2/black-leather-r62.png";']
    for name in ('shell','underlay','party','stats'):
        quads=(glyph_mesh if name=='stats' else mesh)(data[name]['keep'],data[name]['holes'])
        code.append(f'inline constexpr std::array<Quad,{len(quads)}> {name.title()}{{{{')
        code.extend('    {'+','.join(f(v) for v in row)+'},' for row in quads)
        code.append('}};')
    code.append(f'inline constexpr std::array<OuroborosLayout::Rect,{len(stats_live_fields)}> LiveStatWells{{{{')
    code.extend('    {'+','.join(f(v) for v in r)+'},' for r in stats_live_fields.values())
    code.append('}};')
    code.append(f'inline constexpr std::array<OuroborosLayout::Rect,{len(fixed_ground_wells)}> FixedStatGroundWells{{{{')
    code.extend('    {'+','.join(f(v) for v in r)+'},' for r in fixed_ground_wells)
    code.append('}};')
    code.append('struct StatGlyphQuad { Quad source,target; unsigned char alpha; };')
    repaired_edges=[]
    for piece in stat_edge_repairs:
        sx,sy,sw,sh=piece['source'];dx,dy,dw,dh=piece['target']
        for q in glyph_mesh(piece['keep']):
            target=[v+dx-sx for v in q[:4]]+[v+dy-sy for v in q[4:]]
            repaired_edges.append((q,target))
    code.append(f'inline constexpr std::array<StatGlyphQuad,{len(repaired_edges)}> StatEdgeRepairs{{{{')
    code.extend('    {{'+','.join(f(v) for v in source)+'},{'+','.join(f(v) for v in target)+'},255},' for source,target in repaired_edges)
    code.append('}};')
    code.append('struct StatCellGeometry { OuroborosLayout::Rect bounds,icon,label,value; };')
    for group,keys in [('Pool',('health','magicka','stamina')),('Equipment',('armor','damage','carry')),('Resistance',('fire','frost','shock','poison'))]:
        code.append(f'inline constexpr std::array<StatCellGeometry,{len(keys)}> {group}StatCells{{{{')
        for key in keys:
            code.append('    {'+','.join('{'+','.join(f(v) for v in stat_cells[key][field])+'}' for field in ('bounds','icon','label','value'))+'},')
        code.append('}};')
    scaled_art=[]
    for piece in stats_artwork:
        sx,sy,sw,sh=piece['source'];dx,dy,dw,dh=piece['target']
        # Nested source-alpha bands composite exactly like the SVG mask and
        # need far less geometry than tessellating thousands of thin rings.
        for band in piece['maskBands']:
            for q in glyph_mesh(band['keep']):
                tl,tr,bl,br,top,bottom=q
                target=[dx+(v-sx)*dw/sw for v in (tl,tr,bl,br)]+[dy+(v-sy)*dh/sh for v in (top,bottom)]
                scaled_art.append((q,target,band['alpha']))
    code.append(f'inline constexpr std::array<StatGlyphQuad,{len(scaled_art)}> ScaledStatArtwork{{{{')
    code.extend('    {{'+','.join(f(v) for v in source)+'},{'+','.join(f(v) for v in target)+'},'+str(alpha)+'},' for source,target,alpha in scaled_art)
    code.append('}};')
    code.append('inline constexpr std::array<OuroborosLayout::Rect,10> Sockets{{')
    code.extend('    {'+','.join(f(v) for v in r)+'},' for r in socket_boxes)
    code.append('}};')
    code.append('}')
    path=ROOT/'native/GridInventory/src/ui/OuroborosConceptInventoryData62.h'
    path.write_text('\n'.join(code)+'\n')
    browser=ROOT/'PC-Preview/concept-inventory-r62.js'
    if browser.exists():
        import re
        script=browser.read_text()
        script=re.sub(r'/\* INVENTORY62_DATA_BEGIN \*/.*?/\* INVENTORY62_DATA_END \*/',
                      '/* INVENTORY62_DATA_BEGIN */'+json.dumps(data,separators=(',',':'))+'/* INVENTORY62_DATA_END */',script,flags=re.S)
        browser.write_text(script)
    print(json.dumps({'manifest':str(output),'header':str(path),
                     'meshQuads':{k:len((glyph_mesh if k=='stats' else mesh)(data[k]['keep'],data[k]['holes'])) for k in ('shell','underlay','party','stats')},
                     'scaledStatArtworkQuads':len(scaled_art),'statContentScale':data['stats']['contentScale']}))


if __name__=='__main__':main()
