"""Fit the existing Main artwork to the title gate without editing source pixels.

The obsolete blue book cover is replaced only on the intro. Native input,
audio, title-reveal clocks and menu transitions remain in OuroborosTitleScreen.
All composition is SWF shapes/crops of the already approved Main atlas.
"""
from pathlib import Path
import hashlib
import json
from build_movies import Art
from build_theme import movie
from swf import place
from ultra_sunlight_animation_r9 import _polygon_shape

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2'
DESTINATIONS = [ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros']
OUTER = [[0, 0], [76, 0], [157, 16], [248, 58], [322, 110], [373, 174], [402, 235], [408, 282], [382, 322], [350, 378], [323, 450], [306, 524], [304, 607], [316, 691], [339, 768], [370, 829], [402, 878], [451, 913], [520, 940], [466, 936], [414, 933], [357, 926], [301, 915], [254, 904], [207, 895], [170, 890], [132, 891], [101, 896], [76, 905], [58, 914], [43, 920], [31, 922], [23, 919], [16, 911], [11, 897], [0, 894]]
INNER = [[20,159],[36,127],[68,91],[116,67],[161,62],[218,83],[281,120],[329,164],[365,217],[387,267],[386,283],[354,332],[324,392],[300,461],[287,537],[289,619],[304,698],[326,766],[349,815],[342,848],[323,868],[287,879],[242,879],[179,862],[119,839],[71,810],[40,777],[22,737]]
TITLE = [67,154,296,86]
BRAND = [101,247,230,58]
# Clean interior leather, uniformly fitted to each title well. The samples
# stay strictly inside the plaque; no border fragments can enter the reveal.
SAMPLES = [[35,350,250,94*250/310], [35,470,240,58*240/267]]

def picture(a, target, source, name):
    x,y,w,h = target
    sx,sy,sw,sh = source
    return a.picture((x,x+w,y,y+h),str(ART/name),(sx,sx+sw,sy,sy+sh))

def clipped_patch(a,target,source):
    # Clip each material well to the existing inner silhouette so the static
    # rim survives even before the title starts to reveal.
    x,y,w,h=target;poly=INNER
    for axis,bound,sign in ((0,x,1),(0,x+w,-1),(1,y,1),(1,y+h,-1)):
        result=[]
        for start,end in zip(poly,poly[1:]+poly[:1]):
            a_in=(start[axis]-bound)*sign>=0;b_in=(end[axis]-bound)*sign>=0
            if a_in:result.append(start)
            if a_in!=b_in:
                t=(bound-start[axis])/(end[axis]-start[axis])
                result.append([start[k]+t*(end[k]-start[k]) for k in (0,1)])
        poly=result
    sx,sy,sw,sh=source;scale=w/sw
    assert abs(scale-h/sh)<1e-8
    bitmap,_,_=a.bitmap(str(ART/'main-plaque-clean-r62.png'));shape=a.id()
    a.defs.append(_polygon_shape(shape,poly,bitmap,(20*scale,0,0,20*scale,round((x-sx*scale)*20),round((y-sy*scale)*20))))
    return shape

def background():
    a = Art()
    world = a.picture((0,1672,0,941),str(ART/'main-world-r62.png'))
    bitmap,_,_ = a.bitmap(str(ART/'main-plaque-clean-r62.png'))
    plaque = a.id()
    a.defs.append(_polygon_shape(plaque,OUTER,bitmap,(20,0,0,20,0,0)))
    children = [place(world,1),place(plaque,2)]
    bitmap,_,_=a.bitmap(str(ART/'black-leather-r62.png'));material=a.id()
    a.defs.append(_polygon_shape(material,INNER,bitmap,(20,0,0,20,0,0)))
    children.append(place(material,3))
    # Retire every original glyph, including serifs outside the broad leather
    # interior, while preserving the neighboring sculpted silver edge.
    data=json.loads((ROOT/'authoring/title-alignment-r75.json').read_text())
    for poly in [p for part in data['parts'] for p in part['keep']]:
        glyph=a.id();a.defs.append(_polygon_shape(glyph,poly,bitmap,(20,0,0,20,0,0)))
        children.append(place(glyph,len(children)+1))
    return movie(a,1672,941,children)

def lettering(region):
    a=Art();x,y,w,h=region
    title=json.loads((ROOT/'authoring/title-alignment-r75.json').read_text())
    part=next(p for p in title['parts'] if p['source']==region)
    bitmap,_,_=a.bitmap(str(ART/'01_Main_Menu_Load.png'));children=[]
    for depth,poly in enumerate(part['keep'],1):
        shape=a.id();local=[[px-x,py-y] for px,py in poly]
        a.defs.append(_polygon_shape(shape,local,bitmap,(20,0,0,20,-x*20,-y*20)))
        children.append(place(shape,depth))
    return movie(a,w,h,children)

def build():
    assets = {'portal_intro_r49.swf':background(),
              'intro_title_r70.swf':lettering(TITLE),
              'intro_brand_r70.swf':lettering(BRAND)}
    written=[]
    for dest in DESTINATIONS:
        dest.mkdir(parents=True,exist_ok=True)
        for name,asset in assets.items():
            path=dest/name;asset.write(path)
            written.append({'path':str(path.relative_to(ROOT)),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
    provenance={'revision':'R75','issue':14,'surface':'intro/title gate (not BookMenu)',
        'sources':{n:hashlib.sha256((ART/n).read_bytes()).hexdigest() for n in
                   ['main-world-r62.png','main-plaque-clean-r62.png','black-leather-r62.png','01_Main_Menu_Load.png']},
        'composition':'New generated full-image background; original title/frame pixels with shared centered vector masks',
        'title':TITLE,'brand':BRAND,'source_samples':SAMPLES,'outputs':written}
    path=ROOT/'docs/qa-r71/intro-art.json';path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(provenance,indent=2)+'\n')
    return provenance

if __name__=='__main__':
    print(json.dumps(build(),indent=2))
