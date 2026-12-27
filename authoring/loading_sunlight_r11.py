"""Wind-driven canopy light and foliage occlusion for the loading screen.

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
import zlib

from swf import Bits, Writer, matrix, nbits, place, rect, shape, solid, tag, tags
import ultra_sunlight_animation_r9 as old
import dynamic_sunlight_r10 as r10

ROOT = Path(__file__).resolve().parents[1]
SPEC_PATH = ROOT / 'authoring/loading_sunlight_r11.json'
JS_PATH = ROOT / 'PC-Preview/loading-sunlight-spec-r11.js'
PREFIX = b'<ouroboros-loading-sunlight-r11>'
SUFFIX = b'</ouroboros-loading-sunlight-r11>\0'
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


def sample_field(field,matrix,x,y):
    u,v=inverse_point(matrix,x,y)
    px=(u+1024)/4-.5;py=(v+704)/4-.5
    ix=max(0,min(field['width']-2,math.floor(px)));iy=max(0,min(field['height']-2,math.floor(py)))
    fx=max(0,min(1,px-ix));fy=max(0,min(1,py-iy))
    pixels=field.get('_pixels')
    if pixels is None: pixels=field['_pixels']=base64.b64decode(field['gray8'])
    w=field['width'];a=pixels[iy*w+ix]*(1-fx)+pixels[iy*w+ix+1]*fx
    b=pixels[(iy+1)*w+ix]*(1-fx)+pixels[(iy+1)*w+ix+1]*fx
    return (a*(1-fy)+b*fy)/255


def sunlight(spec,state,x,y):
    return sample_field(spec['canopyFields'][0],state[:6],x,y)*sample_field(spec['canopyFields'][1],state[6:12],x,y)


def canopy_field(seed):
    import numpy as np
    yy,xx=np.mgrid[:352,:512]
    x=(xx-256)/31;y=(yy-176)/43
    # Domain-warped canopy openings, stretched in the sun's projection direction.
    # Overlapping branch planes and independent leaf shadows break up every edge.
    def noise(x,y,k):
        ix=np.floor(x).astype(np.int64);iy=np.floor(y).astype(np.int64)
        fx=x-ix;fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
        def cell(a,b):
            n=(a*374761393+b*668265263+k*1442695041)&0xffffffff
            n=((n^(n>>13))*1274126177)&0xffffffff
            return ((n^(n>>16))&0xffffffff)/4294967295
        return ((1-fx)*cell(ix,iy)+fx*cell(ix+1,iy))*(1-fy)+((1-fx)*cell(ix,iy+1)+fx*cell(ix+1,iy+1))*fy
    u=.94*x-.34*y;v=.34*x+.94*y
    u=u+1.4*(noise(u*.57,v*.57,seed+1)-.5)
    v=v+1.2*(noise(u*.63,v*.63,seed+2)-.5)
    f=.45*noise(u*.65,v*.65,seed)+.25*noise(u*1.8,v*1.8,seed+3)+.20*noise(u*4.2,v*4.2,seed+4)+.10*noise(u*8.4,v*8.4,seed+5)
    t=np.clip((f-.40)/.15,0,1);t=t*t*(3-2*t)
    raw=np.rint(t*255).astype('uint8').tobytes()
    return {'width':512,'height':352,'worldWidth':2048,'worldHeight':1408,'gray8':base64.b64encode(raw).decode(),'sha256':hashlib.sha256(raw).hexdigest()}


def leaf_alpha(material, surface, sun):
    response=material[surface]
    ambient,peak=response['ambient'],response['sun']
    illumination=ambient+(peak-ambient)*sun
    # Occlusion removes direct light; ambient light is retained.
    return round(255 * .88 * (illumination-ambient)/max(illumination,1e-6))


def visible_sun(spec,row,x,y):
    value=sunlight(spec,row,x,y)
    for i in range(len(spec['leaves'])):
        start=spec['leafOffset']+i*7;u,v=inverse_point(row[start:start+6],x,y)
        distance=math.hypot(u,v)/100
        if distance<1:value*=1-.88*ramp(distance*255,spec['shadowStops'])
    return value


def foreground_gains(spec,row,frame):
    import loading_lake as lake
    phase=frame/spec['frameCount']
    gains=[]
    for depth in spec['indicatorDepths']:
        if depth==2:x,y,base,ambient,direct=1172,570,1,.70,.60
        elif depth in (7,8):
            j=depth-7;dy,_=lake.mist_state(lake.MIST_LAYERS[j],phase)
            x,y,base,ambient,direct=(1147 if j==0 else 1192),625+dy*.5,2,.65,1.15
        elif depth==3:x,y,base,ambient,direct=1172,650,1,.65,1.15
        else:x,y,base,ambient,direct=1172,650,1.55,.65,1.10
        gains.append(round(base*(ambient+direct*visible_sun(spec,row,x,y))*256)/256)
    return gains


def make_spec():
    # Irregular openings in two overlapping canopy planes; no straight shafts.
    spec=r10.load_spec()
    spec.update(revision='Fix62 R25 thin-frame natural canopy sunlight',durationSeconds=12,frameCount=360,frameBand=25.92,
        canopyLayerCount=2,leafOffset=12,canopyFields=[canopy_field(117),canopy_field(239)],
        indicatorDepths=[2,3,4,5,7,8,10,11,12],indicatorAnchor=[1158,628],indicatorScale=.5,
        synchronizedForeground=True,mainMenuUnchanged=True,fogScatterStrength=.65,fogScatterBrightness=2.2)
    for name,m in spec['materials'].items():m['glint']={'silver':1.,'crimson':.85,'ultraSilver':1.}[name]
    rng=random.Random(11062)
    glints=[]
    for y in (5.9,714.1):
        for x in range(65,1240,58):
            glints.append(dict(centre=[x+rng.uniform(-12,12),y+rng.uniform(-1,1)],radii=[rng.uniform(8,12),rng.uniform(1.8,2.6)],phase=rng.random()*math.tau))
    for x in (5.9,1274.1):
        for y in range(84,670,68):
            glints.append(dict(centre=[x+rng.uniform(-1,1),y+rng.uniform(-12,12)],radii=[rng.uniform(1.8,2.6),rng.uniform(8,12)],phase=rng.random()*math.tau))
    import loading_lake as lake
    spec['indicatorArt']={'config':lake.preview_config(),'handBounds':list(lake.HAND_BOUNDS),'waterBounds':list(lake.WATER_BOUNDS),'handMask':[-80,140,-220,32]}
    spec['glints']=glints
    spec['glintStops']=[[0,1],[32,.95],[100,.26],[190,.045],[255,0]]
    states=[]
    for frame in range(spec['frameCount']):
        w=math.tau*frame/spec['frameCount']
        row=list(transform(760+140*math.sin(w)+25*math.sin(3*w),280+60*math.cos(w),angle=math.radians(2.5)*math.sin(w+.3)))
        row.extend(transform(520+105*math.sin(w+.8)+20*math.sin(3*w+1),360+50*math.cos(2*w+.4),angle=math.radians(2.0)*math.sin(w+1.2)))
        for leaf in spec['leaves']:
            wind=math.sin(3*w+leaf['phase'])+.35*math.sin(5*w+leaf['phase']*.7)
            x=leaf['x']+leaf['wind']*wind;y=leaf['y']+leaf['wind']*.37*math.cos(3*w+leaf['phase'])
            row.extend(transform(x,y,leaf['rx']/100,leaf['ry']/100,leaf['angle']+.16*math.sin(3*w+leaf['phase'])))
            row.append(round(sunlight(spec,row,x,y)*65535)/65535)
        for g in glints:
            light=visible_sun(spec,row,*g['centre'])
            pulse=max(0,math.cos(4*w+g['phase']))**10
            row.append(round(255*max(0,(light-.20)/.80)**.65*pulse))
        row.extend(foreground_gains(spec,row,frame));states.append(row)
    spec['glintOffset']=spec['leafOffset']+7*len(spec['leaves'])
    spec['indicatorOffset']=spec['glintOffset']+len(glints)
    spec['stride']=len(states[0])
    packed=struct.pack('<'+'f'*(len(states)*spec['stride']),*(v for row in states for v in row))
    spec['statesFloat32LE']=base64.b64encode(packed).decode('ascii');spec['statesSha256']=hashlib.sha256(packed).hexdigest()
    for field in spec['canopyFields']:field.pop('_pixels',None)
    spec.pop('sunStops',None);spec.pop('gradientWidth',None)
    return spec


def write_spec():
    spec=make_spec();serialized=json.dumps(spec,separators=(',',':'))
    SPEC_PATH.write_text(serialized+'\n')
    JS_PATH.write_text('/* Shared quantized native/browser sunlight state. */\nwindow.OuroborosLoadingSunlightSpecR11='+serialized+';\n')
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
    canopy=[]
    ambient=math.sqrt(response['ambient'])
    for field in spec['canopyFields']:
        raw=base64.b64decode(field['gray8']);rgba=bytearray()
        for value in raw:
            g=round(255*(ambient+(1-ambient)*value/255));rgba.extend((255,g,g,g))
        bid=art.id();definition(art,tag(36,struct.pack('<HBHH',bid,5,field['width'],field['height'])+zlib.compress(bytes(rgba),9)))
        cid=art.id();definition(art,shape(cid,[-20480,20480,-14080,14080],b'\x41'+struct.pack('<H',bid)+matrix(80,80,-20480,-14080)))
        canopy.append(cid)
    shadow=gradient(art,True,[(ratio,[0,0,0,round(v*255)]) for ratio,v in spec['shadowStops']],(-100,100,-100,100),100)
    glint_shapes=[]
    if surface=='metal':
        for glint in spec['glints']:
            rx,ry=glint['radii']
            cid=gradient(art,True,[(ratio,[242,247,255,round(v*255)]) for ratio,v in spec['glintStops']],(-100,100,-100,100),100)
            glint_shapes.append(cid)
    body=[];last_depth=4+len(spec['leaves'])+len(glint_shapes)
    body.append(placement(mask,1,clip=last_depth))
    body.append(placement(texture,2,rgb=response['baseRGB']))
    for f,row in enumerate(rows):
        first=f==0
        for i,cid in enumerate(canopy):body.append(placement(cid,3+i,row[i*6:i*6+6],blend=3 if first else None,first=first))
        for i in range(len(spec['leaves'])):
            start=spec['leafOffset']+i*7
            body.append(placement(shadow,5+i,row[start:start+6],alpha=leaf_alpha(material,surface,row[start+6]),blend=3 if first else None,first=first))
        for i,cid in enumerate(glint_shapes):
            alpha=round(row[spec['glintOffset']+i]*material['glint'])
            g=spec['glints'][i];x,y=g['centre'];rx,ry=g['radii']
            body.append(placement(cid,5+len(spec['leaves'])+i,transform(x,y,rx/100,ry/100),alpha=alpha,blend=8 if first else None,first=first))
        body.append(tag(1))
    return sprite(art,b''.join(body),len(rows))


def named_place(cid,depth,name):
    return tag(26,b'\x26'+struct.pack('<HH',depth,cid)+matrix()+name.encode()+b'\0')


def bool_marker(name):
    payload=b'\0'+name.encode()+b'\0'+b'\x05\x01'
    return b'\x96'+struct.pack('<H',len(payload))+payload+b'\x1d\x00'


def sync_marker():return bool_marker('_root.__OuroborosSynchronizedLightR11')


def build_sprite(art,wallpaper,material_name):
    spec=load_spec();rows=state_rows(spec);material=spec['materials'][material_name]
    centre=surface_sprite(art,wallpaper,spec,rows,material,'leather')
    metal=surface_sprite(art,wallpaper,spec,rows,material,'metal')
    return sprite(art,named_place(centre,1,'leather')+named_place(metal,2,'metal')+tag(1))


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
    r10.strip_animation(movie)
    movie.tags=[(c,d) for c,d in movie.tags if not(c==12 and d==sync_marker())]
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
                out.append((26,b'\x26'+struct.pack('<HH',2,animation)+matrix()+b'__OuroborosSunlightR11\0'))
                out.append((12,old.marker_action()))
                out.append((12,sync_marker()))
        if code==0:out.append((77,PREFIX+json.dumps(meta,separators=(',',':')).encode()+SUFFIX))
        out.append((code,data))
    assert inserted
    movie.tags=out
    return meta


def animate_main(movie,base_rgb,material_name='silver'):return animate(movie,base_rgb,'main',material_name)
def animate_loading(movie,base_rgb,material_name='silver'):return animate(movie,base_rgb,'loading',material_name)


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
