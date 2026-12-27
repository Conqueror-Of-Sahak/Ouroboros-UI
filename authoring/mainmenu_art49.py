"""Book-border frieze, original Dragon_script contours and one drifting mist layer.

Generated metal is sampled at fixed density; opposing copies meet at the same
source edge. The lettering reuses unchanged font SHAPE records, not AI runes.
"""
from pathlib import Path
import base64,json,math,struct
from PIL import Image
import numpy as np
from swf import Bits,rect,tag,tags,place,matrix

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'authoring/approved-art-source'
INSCRIPTION=json.loads((SOURCE/'ouroboros_main_inscription_v049.json').read_text())
TOP=182.5
BOTTOM=306
FRIEZE_SCALE=.5
MIST_SECONDS=24

def glyph_bounds(raw):
    r=Bits(raw);fb,lb=r.u(4),r.u(4);x=y=0;points=[]
    while True:
        if not r.u(1):
            flags=r.u(5)
            if not flags:break
            if flags&1:
                n=r.u(5);x,y=r.s(n),r.s(n);points.append((x,y))
            if flags&2:r.u(fb)
            if flags&4:r.u(fb)
            if flags&8:r.u(lb)
            assert not flags&16
        else:
            straight,n=r.u(1),r.u(4)+2
            if straight:
                if r.u(1):x+=r.s(n);y+=r.s(n)
                elif r.u(1):y+=r.s(n)
                else:x+=r.s(n)
            else:
                x+=r.s(n);y+=r.s(n);points.append((x,y))
                x+=r.s(n);y+=r.s(n)
            points.append((x,y))
    return (min(x for x,y in points),max(x for x,y in points),min(y for x,y in points),max(y for x,y in points)) if points else (0,0,0,0)

def inscription(art, face_strength=1.0, light_strength=1.0):
    glyphs=INSCRIPTION['glyphs'];stream=INSCRIPTION['text']
    bounds={c:glyph_bounds(base64.b64decode(g['shape'])) for c,g in glyphs.items()}
    y0=min(b[2] for c,b in bounds.items() if c!=' ');y1=max(b[3] for c,b in bounds.items() if c!=' ')
    total=sum(glyphs[c]['advance'] for c in stream)
    # One uniform scale, constrained by both the lane height and safe width.
    unit=min(31/(y1-y0),1160/total)
    x=(1280-total*unit)/2;y=(TOP+BOTTOM)/2-(y0+y1)*unit/2
    # Match the installed side frame's highlights. The alpha/contours remain
    # exactly those of Dragon_script, including the combined AH/II characters.
    from build_movies import ART
    with Image.open(ART/'ouroboros_housing_side_v035.png') as im:p=np.array(im.convert('RGBA'))
    values=p[:,:,:3][p[:,:,3]>245];values=values[np.argsort(values.mean(axis=1))]
    light=tuple(int(v) for v in np.median(values[int(len(values)*.965):int(len(values)*.99)],axis=0))
    face=tuple(int(v) for v in np.median(values[int(len(values)*.86):int(len(values)*.92)],axis=0))
    light=tuple(round(v*light_strength) for v in light)
    face=tuple(round(v*face_strength) for v in face)
    definitions={};children=[];depth=1
    for colour,dx,dy in [((4,3,5,255),.65,.85),((*light,255),-.28,-.32),((*face,255),0,0)]:
        at=x
        for c in stream:
            g=glyphs[c]
            if c!=' ':
                key=(c,colour)
                if key not in definitions:
                    cid=art.id();raw=base64.b64decode(g['shape'])
                    art.defs.append(tag(32,struct.pack('<H',cid)+rect(bounds[c])+b'\x01\x00'+bytes(colour)+b'\x00'+raw));definitions[key]=cid
                children.append(place(definitions[key],depth,sx=unit*20,sy=unit*20,tx=(at+dx)*20,ty=(y+dy)*20));depth+=1
            at+=g['advance']*unit
    cid=art.id();art.defs.append(tag(39,struct.pack('<HH',cid,1)+b''.join(children)+tag(1)+tag(0)))
    return cid,{'glyph_stream':stream,'width':total*unit,'height':(y1-y0)*unit,'original_shape_records':True,'font':'Dragon_script','face_rgb':face,'light_rgb':light}

def frieze(art):
    from build_movies import ART
    material='silver' if 'material-crimson-silver' in ART.as_posix() else 'crimson'
    name=f'ouroboros_main_frieze_{material}_v049.png'
    _,width,height=art.bitmap(name)
    # Crop alpha margins in the display geometry; never rewrite the generated
    # image or squeeze its X/Y scales. Source height is 247 pixels at .5 scale.
    sy0=245;sy1=sy0+(BOTTOM-TOP)/FRIEZE_SCALE
    sw=640/FRIEZE_SCALE
    ids=[art.picture((0,640,TOP,BOTTOM),name,(width-sw,width,sy0,sy1)),
         art.picture((640,1280,TOP,BOTTOM),name,(width,width-sw,sy0,sy1))]
    text,report=inscription(art);ids.append(text)
    report.update(material=material,source=name,source_size=[width,height],source_y=[sy0,sy1],uniform_scale=FRIEZE_SCALE)
    return ids,report

def mist(art,fps=30):
    name='ouroboros_main_mist_v049.png';_,w,h=art.bitmap(name)
    # Same density in both axes, 38-pixel overscan on either side. The native
    # controls sit above this background sprite and keep their input handlers.
    width=1356;height=width*h/w
    shape=art.picture((-38,1318,310,310+height),name,tint=(255,255,255,38))
    frames=round(fps*MIST_SECONDS);body=[]
    for i in range(frames):
        t=i/frames;dx=18*math.sin(2*math.pi*t);dy=3*math.sin(4*math.pi*t)
        if i==0:body.append(place(shape,1,tx=dx*20,ty=dy*20))
        else:body.append(tag(26,b'\x05'+struct.pack('<H',1)+matrix(tx=round(dx*20),ty=round(dy*20))))
        body.append(tag(1))
    body.append(tag(0));cid=art.id();art.defs.append(tag(39,struct.pack('<HH',cid,frames)+b''.join(body)))
    return cid

def background(art):
    rail,report=frieze(art)
    return [art.rect((0,1280,0,720),(0,0,0,255)),mist(art),*rail,
            art.picture_contain((480,800,2,180),'ouroboros_main_title_v040.png')],report
