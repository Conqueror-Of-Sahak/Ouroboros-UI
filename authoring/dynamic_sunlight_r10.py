"""Projected light, moving foliage occlusion and material response for Scaleform.

The texture remains stationary. Two bitmap-filled surfaces (metal and leather)
receive the same projected sunlight and wind; leather has a weaker diffuse
response and no specular glints. Native gradients avoid the R9 tiled highlights.
Only two static stencil masks are used; no frame-sized animated bitmaps, custom
engine shader hooks, alpha/erase blend modes, or new per-frame allocations.
"""
from pathlib import Path
import base64
import hashlib
import json
import math
import random
import struct

from swf import Bits, Writer, matrix, nbits, place, rect, shape, solid, tag, tags
import ultra_sunlight_animation_r9 as old

ROOT = Path(__file__).resolve().parents[1]
SPEC_PATH = ROOT / 'authoring/dynamic_sunlight_r10.json'
JS_PATH = ROOT / 'PC-Preview/dynamic-sunlight-spec-r10.js'
PREFIX = b'<ouroboros-dynamic-sunlight-r10>'
SUFFIX = b'</ouroboros-dynamic-sunlight-r10>\0'
DEFINITIONS = (2, 22, 32, 36, 39, 83)


def quantize_matrix(values):
    return [round(v * 65536) / 65536 for v in values[:4]] + [round(v * 20) / 20 for v in values[4:]]


def transform(cx, cy, rx=1, ry=1, angle=0):
    c, s = math.cos(angle), math.sin(angle)
    return quantize_matrix([rx*c, rx*s, -ry*s, ry*c, cx, cy])


def inverse_point(m, x, y):
    a,b,c,d,tx,ty=m; det=a*d-b*c; x-=tx; y-=ty
    return (d*x-c*y)/det, (-b*x+a*y)/det


def ramp(x, stops):
    if x <= stops[0][0]: return stops[0][1]
    for (lo,a),(hi,b) in zip(stops,stops[1:]):
        if x <= hi: return a+(b-a)*(x-lo)/(hi-lo)
    return stops[-1][1]


def sunlight(spec, state, x, y):
    u,_=inverse_point(state[:6],x,y)
    return ramp((u/spec['gradientWidth']+.5)*255,spec['sunStops'])


def leaf_alpha(material, surface, sun):
    response=material[surface]
    ambient,peak=response['ambient'],response['sun']
    illumination=ambient+(peak-ambient)*sun
    # Occlusion removes direct light; ambient light is retained.
    return round(255 * .88 * (illumination-ambient)/max(illumination,1e-6))


def make_spec():
    duration,fps=40,30
    rng=random.Random(10062)
    leaves=[]
    # Foliage is a projected shadow, never a visible tree drawing.
    for y in (16,180,360,540,704):
        for x in (75,275,480,700,915,1160):
            leaves.append(dict(x=x+rng.uniform(-28,28),y=y+rng.uniform(-18,18),
                rx=rng.uniform(29,62),ry=rng.uniform(10,22),angle=rng.uniform(-1.1,1.1),
                phase=rng.random()*math.tau,wind=rng.uniform(8,19)))
    glints=[]
    for y in (20,700):
        for x in (110,280,470,670,870,1070,1210):
            glints.append(dict(centre=[x,y],radii=[3.6,1.1]))
    for x in (20,1260):
        for y in (135,350,575):glints.append(dict(centre=[x,y],radii=[1.1,3.6]))
    materials={
        'silver':{'metal':{'ambient':.43,'sun':1,'baseRGB':1},'leather':{'ambient':.62,'sun':1,'baseRGB':1},'glint':.28},
        'crimson':{'metal':{'ambient':.43,'sun':1,'baseRGB':1},'leather':{'ambient':.62,'sun':1,'baseRGB':1},'glint':.24},
        'ultraSilver':{'metal':{'ambient':.25,'sun':1,'baseRGB':1},'leather':{'ambient':.62,'sun':1,'baseRGB':1},'glint':.32},
    }
    spec=dict(revision='Fix62 R10 projected sunlight',stage=[1280,720],fps=fps,durationSeconds=duration,
        frameCount=duration*fps,frameBand=40,gradientWidth=512,
        sunStops=[[0,0],[90,0],[112,.32],[127,1],[143,.32],[165,0],[255,0]],
        shadowStops=[[0,1],[135,.92],[205,.34],[255,0]],
        materials=materials,leaves=leaves,glints=glints,
        neutralUltra='review-art/loading-main-ultra-silver-r7.png',
        centreSpill=True,metalOnlyGlints=True,staticMaskCount=2,
        native4kTexture=False,texturePixelsPreserved=True)
    states=[]
    for frame in range(spec['frameCount']):
        t=frame/spec['frameCount'];w=math.tau*t
        angle=math.radians(-18)+math.radians(3)*math.sin(w)
        offset=535*math.sin(w-.65)
        m=transform(640+offset*math.cos(angle),360+offset*math.sin(angle),angle=angle)
        row=list(m)
        for leaf in leaves:
            wind=math.sin(3*w+leaf['phase'])+.35*math.sin(5*w+leaf['phase']*.7)
            x=leaf['x']+leaf['wind']*wind
            y=leaf['y']+leaf['wind']*.37*math.cos(3*w+leaf['phase'])
            a=leaf['angle']+.16*math.sin(3*w+leaf['phase'])
            row.extend(transform(x,y,leaf['rx']/100,leaf['ry']/100,a))
            row.append(round(sunlight(spec,row,x,y)*65535)/65535)
        states.append(row)
    # A glint is coupled to the maximum unoccluded sunlight at its location.
    for glint in glints:
        x,y=glint['centre'];visibility=[]
        for row in states:
            lit=sunlight(spec,row,x,y)
            for i in range(len(leaves)):
                start=6+i*7;lx,ly=inverse_point(row[start:start+6],x,y)
                distance=math.hypot(lx,ly)/100
                if distance<1:lit*=1-.88*ramp(distance*255,spec['shadowStops'])
            visibility.append(lit)
        peak=max(range(len(states)),key=visibility.__getitem__)
        glint['peakFrame']=peak
        for f,row in enumerate(states):
            distance=abs((f-peak+len(states)/2)%len(states)-len(states)/2)/fps
            pulse=math.cos(math.pi*distance/.95)**4 if distance<.475 else 0
            row.append(round(255*visibility[f]**2*pulse))
    spec['stride']=len(states[0]);spec['leafStride']=7;spec['glintOffset']=6+7*len(leaves)
    packed=struct.pack('<'+'f'*(len(states)*spec['stride']),*(v for row in states for v in row))
    spec['statesFloat32LE']=base64.b64encode(packed).decode('ascii')
    spec['statesSha256']=hashlib.sha256(packed).hexdigest()
    return spec


def write_spec():
    spec=make_spec();serialized=json.dumps(spec,separators=(',',':'))
    SPEC_PATH.write_text(serialized+'\n')
    JS_PATH.write_text('/* Shared quantized native/browser sunlight state. */\nwindow.OuroborosSunlightSpecR10='+serialized+';\n')
    return spec


def load_spec():return json.loads(SPEC_PATH.read_text())


def state_rows(spec):
    raw=base64.b64decode(spec['statesFloat32LE'])
    assert hashlib.sha256(raw).hexdigest()==spec['statesSha256']
    values=struct.unpack('<'+'f'*(len(raw)//4),raw)
    return [values[i:i+spec['stride']] for i in range(0,len(values),spec['stride'])]


def definition(art,raw):
    art.defs.append(raw)
    code,data=next(tags(raw));return int.from_bytes(data[:2],'little')


def gradient(art,radial,stops,bounds,width):
    cid=art.id(); scale=width*20/(16384 if radial else 32768)
    fill=bytes([0x12 if radial else 0x10])+matrix(scale,scale)+bytes([len(stops)])
    fill+=b''.join(bytes([ratio,*rgba]) for ratio,rgba in stops)
    return definition(art,shape(cid,[round(v*20) for v in bounds],fill))


def colour(rgb=1,alpha=255):
    vals=[round(rgb*256)]*3+[round(alpha*256/255)];n=nbits(*vals)
    out=Writer().u(0,1).u(1,1).u(n,4)
    for v in vals:out.s(v,n)
    return out.data()


def placement(cid,depth,m=None,rgb=1,alpha=255,blend=None,clip=None,first=True):
    m=m or [1,0,0,1,0,0];a,b,c,d,x,y=m
    flags=(2 if first else 1)|4|8|(64 if clip is not None else 0)
    extra=2 if blend is not None else 0
    data=bytes([flags,extra])+struct.pack('<H',depth)
    if first:data+=struct.pack('<H',cid)
    data+=matrix(a,d,x*20,y*20,b,c)+colour(rgb,alpha)
    if clip is not None:data+=struct.pack('<H',clip)
    if blend is not None:data+=bytes([blend])
    return tag(70,data)


def sprite(art,body,frames=1):
    cid=art.id();definition(art,tag(39,struct.pack('<HH',cid,frames)+body+tag(0)));return cid


def surface_sprite(art,wallpaper,spec,rows,material,surface):
    width,height=spec['stage'];band=spec['frameBand'];response=material[surface]
    if surface=='metal':
        bands=[(0,width,0,band),(0,width,height-band,height),(0,band,band,height-band),(width-band,width,band,height-band)]
    else:bands=[(band,width-band,band,height-band)]
    mask_parts=[]
    for bounds in bands:
        cid=art.id();definition(art,solid(cid,[v*20 for v in bounds],(255,255,255,255)));mask_parts.append(cid)
    mask=sprite(art,b''.join(place(cid,i+1) for i,cid in enumerate(mask_parts))+tag(1))
    texture=art.id();definition(art,tag(32,struct.pack('<H',texture)+wallpaper[2:]))
    # Grayscale illumination keeps the approved material's hue intact.
    sun_stops=[]
    for ratio,v in spec['sunStops']:
        g=round(255*(response['ambient']+(response['sun']-response['ambient'])*v))
        sun_stops.append((ratio,[g,g,g,255]))
    shade=gradient(art,False,sun_stops,(-1600,1600,-1200,1200),spec['gradientWidth'])
    shadow=gradient(art,True,[(ratio,[0,0,0,round(v*255)]) for ratio,v in spec['shadowStops']],(-100,100,-100,100),100)
    glint_shapes=[]
    if surface=='metal':
        bid,mapping=old._bitmap_fill(wallpaper)
        for glint in spec['glints']:
            x,y=glint['centre'];rx,ry=glint['radii'];cid=art.id()
            points=[(x+rx*math.cos(i*math.tau/24),y+ry*math.sin(i*math.tau/24)) for i in range(24)]
            definition(art,old._polygon_shape(cid,points,bid,mapping));glint_shapes.append(cid)
    body=[];last_depth=3+len(spec['leaves'])+len(glint_shapes)
    body.append(placement(mask,1,clip=last_depth))
    body.append(placement(texture,2,rgb=response['baseRGB']))
    for f,row in enumerate(rows):
        first=f==0
        body.append(placement(shade,3,row[:6],blend=3 if first else None,first=first))
        for i in range(len(spec['leaves'])):
            start=6+i*7
            body.append(placement(shadow,4+i,row[start:start+6],alpha=leaf_alpha(material,surface,row[start+6]),blend=3 if first else None,first=first))
        for i,cid in enumerate(glint_shapes):
            alpha=round(row[spec['glintOffset']+i]*material['glint'])
            body.append(placement(cid,4+len(spec['leaves'])+i,alpha=alpha,blend=8 if first else None,first=first))
        body.append(tag(1))
    return sprite(art,b''.join(body),len(rows))


def build_sprite(art,wallpaper,material_name):
    spec=load_spec();rows=state_rows(spec);material=spec['materials'][material_name]
    centre=surface_sprite(art,wallpaper,spec,rows,material,'leather')
    metal=surface_sprite(art,wallpaper,spec,rows,material,'metal')
    return sprite(art,place(centre,1)+place(metal,2)+tag(1))


def metadata(movie):
    found=[json.loads(data[len(PREFIX):-len(SUFFIX)]) for code,data in movie.tags if code==77 and data.startswith(PREFIX)]
    assert len(found)<=1
    return found[0] if found else None


def strip_animation(movie):
    meta=metadata(movie)
    if meta:
        ids=set(meta['definitions']);out=[]
        for code,data in movie.tags:
            if code==77 and data.startswith(PREFIX):continue
            if code in DEFINITIONS and int.from_bytes(data[:2],'little') in ids:continue
            if meta['role']=='loading':
                if code==12 and data==old.marker_action():continue
                if code==26 and data[0]&2 and int.from_bytes(data[3:5],'little')==meta['animation_sprite']:continue
            elif code==39 and int.from_bytes(data[:2],'little')==800:
                children=[]
                for kind,child in tags(data[4:]):
                    if kind==26 and child[0]&2 and int.from_bytes(child[1:3],'little')==1:
                        assert int.from_bytes(child[3:5],'little')==meta['main_wrapper']
                        child=child[:3]+struct.pack('<H',meta['original_character'])+child[5:]
                    children.append(tag(kind,child))
                data=data[:4]+b''.join(children)
            out.append((code,data))
        movie.tags=out
    old.strip_animation(movie)
    return meta


def animate(movie,base_rgb,role,material_name):
    strip_animation(movie)
    if role=='main':
        host=next(data for kind,data in movie.tags if kind==39 and int.from_bytes(data[:2],'little')==800)
        child=next(data for kind,data in tags(host[4:]) if kind==26 and data[0]&2 and int.from_bytes(data[1:3],'little')==1)
        original=int.from_bytes(child[3:5],'little');wallpaper=old._wallpaper_shape(movie,original)
    else:
        shapes=[data for kind,data in movie.tags if kind==32];assert len(shapes)==1;wallpaper=shapes[0]
    art=old._new_art(movie);animation=build_sprite(art,wallpaper,material_name)
    spec=load_spec();meta=dict(role=role,animation_sprite=animation,material=material_name,states_sha256=spec['statesSha256'],
        fps=spec['fps'],frame_count=spec['frameCount'],duration_seconds=spec['durationSeconds'],base_rgb=base_rgb,
        centre_spill=True,light_and_shadows_move=True,texture_stationary=True,static_masks=2)
    if role=='main':
        wrapper=sprite(art,place(original,1)+place(animation,2)+tag(1))
        meta.update(main_wrapper=wrapper,original_character=original)
    meta['definitions']=[int.from_bytes(data[:2],'little') for kind,data in tags(b''.join(art.defs))]
    out=[];inserted=False
    for code,data in movie.tags:
        if role=='main' and code==39 and int.from_bytes(data[:2],'little')==800:
            out.extend(tags(b''.join(art.defs)));children=[];inserted=True
            for kind,child in tags(data[4:]):
                if kind==26 and child[0]&2 and int.from_bytes(child[1:3],'little')==1:child=child[:3]+struct.pack('<H',wrapper)+child[5:]
                children.append(tag(kind,child))
            data=data[:4]+b''.join(children)
        if role=='loading':
            if not inserted and code in (26,1):out.extend(tags(b''.join(art.defs)));inserted=True
            if code==1:
                out.append((26,b'\x26'+struct.pack('<HH',2,animation)+matrix()+b'__OuroborosSunlightR10\0'))
                out.append((12,old.marker_action()))
        if code==0:out.append((77,PREFIX+json.dumps(meta,separators=(',',':')).encode()+SUFFIX))
        out.append((code,data))
    assert inserted
    movie.tags=out
    return meta


def animate_main(movie,base_rgb,material_name='silver'):return animate(movie,base_rgb,'main',material_name)
def animate_loading(movie,base_rgb,material_name='silver'):return animate(movie,base_rgb,'loading',material_name)


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
