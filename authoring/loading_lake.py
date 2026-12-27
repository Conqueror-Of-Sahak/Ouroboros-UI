"""Still raised sword with readable mist and ripples at half size."""
import math,re,struct
from swf import Writer,nbits,tag,tags,matrix,place,read_rect
from mainmenu_art50 import alpha_transform
from loading_frame52 import DEFINITIONS
SPINNER_ID=1004
SECONDS=12
WATERLINE=32
HAND_BOUNDS=(-58,114,-204,54)
WATER_BOUNDS=(-72,128,-28,72)
MIST_ASSET='ouroboros_loading_water_v048.png'
MIST_LAYERS=(
    dict(side='left',travel=30,phase=0,opacity=.94),
    dict(side='right',travel=36,phase=.5,opacity=.88),
)
MIST_BRIGHTNESS=2.0
RIPPLE_OPACITY=.80
RIPPLE_BRIGHTNESS=1.55
RIPPLE_SCALE_MIN=.86
RIPPLE_ANCHOR=(28,42)
TRAIL_COUNT=3
TRAIL_TRAVEL=42
TRAIL_OPACITY=.95
MARKER=b'<ouroboros-lake57 definitions="'

def displacement(t):
    return 0  # The hand and sword never move, including the first frame.

def mist_state(layer,t):
    phase=(t*2+layer['phase'])%1
    enter=min(1,phase/.18)
    opacity=layer['opacity']*enter*enter*(3-2*enter)*(1-phase)**1.6
    # The painted plume rises from its source and fades before the loop resets.
    return -layer['travel']*phase,opacity

def ripple_state(index,t):
    phase=(t*2+index*.5)%1
    return RIPPLE_SCALE_MIN+(1-RIPPLE_SCALE_MIN)*phase,RIPPLE_OPACITY*math.sin(math.pi*phase)**2

def trail_state(index,t):
    phase=(t*2+index/TRAIL_COUNT)%1
    # Three overlapping copies of the painted foreground arcs emerge from
    # the water, travel down, and disappear before the next cycle begins.
    return 1+.10*phase,TRAIL_TRAVEL*phase,TRAIL_OPACITY*math.sin(math.pi*phase)*(1-phase)**1.1

def trail_patches():
    return patch_grid([(0,200,1)],[(65,69,.15),(69,74,.7),(74,79,1),(79,84,.55),(84,89,.12)])

def color_transform(opacity,brightness=1):
    values=(round(brightness*256),)*3+(round(opacity*256),)
    bits=Writer().u(0,1).u(1,1).u(nbits(*values),4)
    for value in values:bits.s(value,nbits(*values))
    return bits.data()

def patch_grid(xs,ys):
    return [dict(x=x0,y=y0,w=x1-x0,h=y1-y0,alpha=round(xa*ya,6))
            for x0,x1,xa in xs for y0,y1,ya in ys]

def water_patches():
    return patch_grid([(0,200,1)],[(44,46,.1),(46,48,.3),(48,50,.5),(50,52,.7),(52,54,.9),(54,100,1)])

def mist_patches(side):
    xs=[(0,88,1),(88,96,.8),(96,104,.5),(104,112,.2)] if side=='left' else [(88,96,.2),(96,104,.5),(104,112,.8),(112,200,1)]
    return patch_grid(xs,[(0,48,1),(48,52,.875),(52,56,.625),(56,60,.375),(60,64,.125)])

def ripple_patches():
    # Only the painted foreground rings. Feather both edges into the base;
    # the source image's own alpha retains the irregular water silhouette.
    return patch_grid([(0,200,1)],[(56,60,.2),(60,64,.7),(64,76,1),(76,82,.6),(82,86,.2)])

def textured_layer(art,patches):
    _,w,h=art.bitmap(MIST_ASSET);cid=art.id();body=[]
    for depth,p in enumerate(patches,1):
        x,y,pw,ph=p['x'],p['y'],p['w'],p['h']
        shape=art.picture((x-72,x+pw-72,y-28,y+ph-28),MIST_ASSET,
                          (x*w/200,(x+pw)*w/200,y*h/100,(y+ph)*h/100))
        body.append(tag(26,b'\x0e'+struct.pack('<HH',depth,shape)+matrix()+alpha_transform(p['alpha'])))
    art.defs.append(tag(39,struct.pack('<HH',cid,1)+b''.join(body)+tag(1)+tag(0)))
    return cid

def reuse_water_bitmap(items,art,water):
    definitions={int.from_bytes(d[:2],'little'):(c,d) for c,d in items if c in DEFINITIONS}
    if water not in definitions:return
    for c,d in tags(definitions[water][1][4:]):
        if c!=26 or not d[0]&2:continue
        child=definitions.get(int.from_bytes(d[3:5],'little'))
        if child is None or child[0]!=32:continue
        data=child[1];_,length=read_rect(data[2:]);offset=2+length
        if data[offset:offset+2]!=b'\x01\x41':continue
        bid=int.from_bytes(data[offset+2:offset+4],'little');bitmap=definitions.get(bid)
        if bitmap is None or bitmap[0]!=36:continue
        w,h=struct.unpack_from('<HH',bitmap[1],3)
        art.images[MIST_ASSET]=(bid,w,h);art.physical[MIST_ASSET]=(1,1)
        return

def install(items,art,fps=30):
    # Reuse the installed hand/water symbols, avoiding duplicate large textures.
    removed=set();source_water=None
    for c,d in items:
        if c==77 and d.startswith(MARKER):
            removed.update(map(int,re.search(br'definitions="([0-9,]+)"',d)[1].split(b',')))
            match=re.search(br'water_source="([0-9]+)"',d)
            if match:source_water=int(match[1])
    items=[(c,d) for c,d in items if not(c==77 and d.startswith(MARKER)) and not(c in DEFINITIONS and int.from_bytes(d[:2],'little') in removed)]
    defined={int.from_bytes(d[:2],'little') for c,d in items if c in DEFINITIONS}
    art.next=max(art.next,max(defined));old=next(d for c,d in items if c==39 and int.from_bytes(d[:2],'little')==SPINNER_ID)
    refs={int.from_bytes(d[1:3],'little'):int.from_bytes(d[3:5],'little') for c,d in tags(old[4:]) if c==26 and d[0]&2}
    hand=refs.get(2);water=source_water or refs.get(3)
    if hand not in defined:
        hand=art.id();shape=art.picture(HAND_BOUNDS,'ouroboros_loading_hand_v048.png');art.defs.append(art.sprite(hand,[shape]))
    if water not in defined:
        water=art.id();shape=art.picture(WATER_BOUNDS,'ouroboros_loading_water_v048.png');art.defs.append(art.sprite(water,[shape]))
    reuse_water_bitmap(items,art,water)
    retained=len(art.defs)
    mask=art.rect((-80,140,-220,WATERLINE),(255,255,255,255))
    surface=textured_layer(art,water_patches());ripple=textured_layer(art,ripple_patches())
    trail=textured_layer(art,trail_patches())
    mist=[textured_layer(art,mist_patches(l['side'])) for l in MIST_LAYERS]
    frames=round(fps*SECONDS);body=[]
    body.append(tag(26,b'\x46'+struct.pack('<HH',1,mask)+matrix()+struct.pack('<H',2)))
    body.extend((place(hand,2),place(surface,3)))
    for i in range(frames):
        t=i/frames
        for j in range(TRAIL_COUNT):
            scale,dy,opacity=trail_state(j,t)
            payload=bytes([0x0e if i==0 else 0x0d])+struct.pack('<H',10+j)
            if i==0:payload+=struct.pack('<H',trail)
            payload+=matrix(scale,scale,round(RIPPLE_ANCHOR[0]*(1-scale)*20),round((RIPPLE_ANCHOR[1]*(1-scale)+dy)*20))+color_transform(opacity,RIPPLE_BRIGHTNESS)
            body.append(tag(26,payload))
        for j in range(2):
            scale,opacity=ripple_state(j,t)
            payload=bytes([0x0e if i==0 else 0x0d])+struct.pack('<H',4+j)
            if i==0:payload+=struct.pack('<H',ripple)
            payload+=matrix(scale,scale,round(RIPPLE_ANCHOR[0]*(1-scale)*20),round(RIPPLE_ANCHOR[1]*(1-scale)*20))+color_transform(opacity,RIPPLE_BRIGHTNESS)
            body.append(tag(26,payload))
        for j,l in enumerate(MIST_LAYERS):
            dy,opacity=mist_state(l,t)
            payload=bytes([0x0e if i==0 else 0x0d])+struct.pack('<H',7+j)
            if i==0:payload+=struct.pack('<H',mist[j])
            payload+=matrix(ty=round(dy*20))+color_transform(opacity,MIST_BRIGHTNESS)
            body.append(tag(26,payload))
        body.append(tag(1))
    body.append(tag(0));replacement=(39,struct.pack('<HH',SPINNER_ID,frames)+b''.join(body))
    definitions=list(tags(b''.join(art.defs)));added=[int.from_bytes(d[:2],'little') for c,d in tags(b''.join(art.defs[retained:])) if c in DEFINITIONS]
    output=[]
    for code,data in items:
        if code==39 and int.from_bytes(data[:2],'little')==SPINNER_ID:output.extend(definitions);output.append(replacement)
        elif code==0:output.append((77,MARKER+','.join(map(str,added)).encode()+f'" water_source="{water}"/>\0'.encode()));output.append((code,data))
        else:output.append((code,data))
    return output

def preview_config():
    return dict(seconds=SECONDS,scale=.5,inset=16,width=220,height=336,hand_motion=False,
                mist_motion='rise-and-fade',mist_cycle_seconds=6,
                mist_asset=MIST_ASSET,mist_layers=[dict(**l,patches=mist_patches(l['side'])) for l in MIST_LAYERS],
                mist_brightness=MIST_BRIGHTNESS,water_patches=water_patches(),ripple_count=2,
                ripple_opacity=RIPPLE_OPACITY,ripple_brightness=RIPPLE_BRIGHTNESS,
                ripple_scale_min=RIPPLE_SCALE_MIN,ripple_anchor=list(RIPPLE_ANCHOR),
                ripple_patches=ripple_patches(),painted_texture_motion=True,
                trail_count=TRAIL_COUNT,trail_travel=TRAIL_TRAVEL,trail_opacity=TRAIL_OPACITY,trail_patches=trail_patches())
