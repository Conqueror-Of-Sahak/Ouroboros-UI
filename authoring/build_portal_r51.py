"""Theme only the Load timeline, portal material, contact receiver and active-node paint."""
import argparse,re,struct,tempfile,zlib
import numpy as np
from PIL import Image
from pathlib import Path
from swf import Movie,tags,tag,place,read_rect,rect,matrix
from startmenu_layout import placement,style_edittext
from build_movies import Art
from build_fix51 import compile_movie
from build_portal_r49 import THEMES,lookup,atomic_write,image_movie
from build_material_r51 import INK,PANEL
ROOT=Path(__file__).resolve().parents[1]
CLASSES={'OuroborosMainMenu','OuroborosEngravedLabels'}
STARTS=[(ROOT/'runtime/20-Main-Menu' if t==THEMES[0] else t)/'Interface/startmenu.swf' for t in THEMES]
X,Y,S=545,164,.78
# All state and move keyframes for the live SaveLoad instance and its global delete hint.
def transforms(parent):
    if parent==590:
        return {99:(X-1280,Y-720,S,S),4:(X+738*S-1280,Y+343*S-720,.88*S,.88*S),16:(X+738*S-1280,Y+343*S-720,.88*S,.88*S)}
    if parent==531:
        return {4:(24,81,1,1),60:(676,77,1,1),64:(341,92,.885,.885),
                66:(484,343,.88,.88),77:(65,343,.9,.9),81:(256,343,.9,.9),
                85:(65,343,.9,.9),87:(256,343,.9,.9),
                91:(25,14,1,1),92:(345,119,1,1),93:(164,57,.66,.61),
                94:(30,21,1,1),95:(54,264,1,1),96:(30,21,1,1)}
    if parent==502:return {**{3+i*5:(0,i*30,1,1) for i in range(7)},53:(283,-10,1,1.14)}
    if parent==499:return {1:(0,0,.864,1),2:(0,0,1,1),3:(51,1,1,1),4:(17,1,1,1)}
    if parent==504:return {1:(496,178.5,1,1)}
    if parent==509:
        t={1:(0,0,1,1),4:(108,34,.52,.61)}
        for depth,y in [(5,43),(6,77),(2,111),(3,145),(7,179)]:t[depth]=(89,y,1,1)
        for j in range(5):t[20+j]=(0,43+34*j,1,1)
        return t
    return {}
def set_text(data,size,width,height,color):
    data=style_edittext(data,size,'$StartMenuFont')
    _,n=read_rect(data[2:]);b=rect((0,width*20,0,height*20));data=data[:2]+b+data[2+n:]
    i=2+len(b);flags=int.from_bytes(data[i:i+2],'big');i+=2
    if flags&0x100:i+=2
    if flags&0x80:i=data.index(0,i)+1
    if flags&0x100:i+=2
    if flags&0x400:data=data[:i]+bytes.fromhex(color)+data[i+3:]
    return re.sub(rb'color="#[0-9a-fA-F]{6}"',('color="#'+color+'"').encode(),data)
TEXT={}
for ids,size,width,height,color in [
    ([495,497],21,241,29,'E5E2D5'),([496,498],17,33,27,'B4C4C6'),([651,652],31,305,41,'ECE3CF'),
    ([506],24,219,31,'EEEADA'),([639,640,507],18,129,30,'E4E8E7'),([508,641],17,129,49,'E4E8E7'),
    (list(range(643,648)),16,86,28,'B8AD93')]:
    for n in ids:TEXT[n]=(size,width,height,color)
def patched_start(movie):
    meta=next(d for c,d in movie.tags if c==77 and b'<ouroboros-main-r7 ' in d)
    bitmap,shape,*_=map(int,re.search(rb'definitions="([0-9,]+)"',meta)[1].split(b','))
    material=Art();material.next=bitmap-1
    assert material.picture_cover((0,1280,0,720),'r51/portal-book.png')==shape
    replacement={int.from_bytes(v[:2],'little'):(k,v) for k,v in tags(b''.join(material.defs))}
    # IDs in this private range are reserved for the three additional materials.
    first=57500;art=Art();art.next=first
    frame=art.picture((0,PANEL[0],0,PANEL[1]),'r51/load-cover.png');rim=art.picture((-159,159,-90.5,90.5),'r51/load-well.png')
    selection=art.picture((0,296,0,26),'r51/load-selection.png')
    def still(shape):
        ident=art.id();art.defs.append(tag(39,struct.pack('<HH',ident,1)+place(shape)+tag(1)+tag(0)));return ident
    panelSprite=still(frame);rimSprite=still(rim)
    newdefs=list(tags(b''.join(art.defs)));fixed={int.from_bytes(d[:2],'little') for c,d in newdefs}
    def change(parent,k,v):
        if k not in (26,70):return v
        depth,i,n,m=placement(k,v);o=3 if k==26 else 4
        if v[0]&2:
            old=int.from_bytes(v[o:o+2],'little')
            if parent==531 and depth==1:
                assert old in (505,panelSprite);v=v[:o]+struct.pack('<H',panelSprite)+v[o+2:]
            if parent==504 and depth==1:
                assert old in (668,rimSprite);v=v[:o]+struct.pack('<H',rimSprite)+v[o+2:]
            if parent==662 and depth==1:v=v[:o]+struct.pack('<H',selection)+v[o+2:]
        spec=transforms(parent).get(depth)
        if spec and m:
            x,y,sx,sy=spec;v=v[:i]+matrix(sx,sy,round(x*20),round(y*20),m[1],m[2])+v[i+n:]
        return v
    out=[];added=False
    for c,d in movie.tags:
        ident=int.from_bytes(d[:2],'little')
        if c in (36,32,39) and ident in fixed:continue   # idempotent rebuild of our exact reserved symbols
        if c in (36,32) and ident in replacement:c,d=replacement[ident]
        elif c==37 and ident in TEXT:d=set_text(d,*TEXT[ident])
        elif c==39 and (ident in (662,504,499,502,509,531,590)):
            if not added:out.extend(newdefs);added=True
            d=d[:4]+b''.join(tag(k,change(ident,k,v)) for k,v in tags(d[4:]))
        out.append((c,d))
    assert added;movie.tags=out
def update_water(m,compiled_controller):
    # The movie owns the 96 light frames. Replace only the material textures
    # reached from the actual named main and intro receiver instances.
    sprites={int.from_bytes(d[:2],'little'):d for c,d in m.tags if c==39}
    shapes={int.from_bytes(d[:2],'little'):d for c,d in m.tags if c==32}
    replacements={}
    for name in ('Main','Intro'):
        node,= [d for c,d in m.tags if c==26 and d.endswith(('Material'+name).encode()+b'\0')]
        sprite=sprites[int.from_bytes(node[3:5],'little')]
        child,=[d for c,d in tags(sprite[4:]) if c==26 and d[0]&2]
        sh=shapes[int.from_bytes(child[3:5],'little')];_,length=read_rect(sh[2:]);offset=2+length
        assert sh[offset:offset+2]==b'\x01\x41'
        bitmap=int.from_bytes(sh[offset+2:offset+4],'little')
        grain=np.array(Image.open(INK/('caustics-r40/'+name.lower()+'-response.png')).getchannel('A'))
        pixels=np.full((720,1280,4),255,np.uint8);pixels[:,:,1:]=grain[:,:,None]
        replacements[bitmap]=struct.pack('<HBHH',bitmap,5,1280,720)+zlib.compress(pixels.tobytes(),9)
    assert len(replacements)==2
    # One extra instance of the existing 96-frame reel, reflected vertically.
    # Its graded multiply mask leaves the left portal and the lower cover alone.
    private=58000;art=Art();art.next=private
    weight=art.picture((0,1280,0,720),'r51/upper-weight.png')
    # Blend modes belong to MovieClips in AVM1, so name a sprite, not a shape.
    weight_sprite=art.id()
    art.defs.append(tag(39,struct.pack('<HH',weight_sprite,1)+place(weight)+tag(1)+tag(0)))
    base,=[d for c,d in m.tags if c==26 and d.endswith(b'Black\0')]
    reel,=[d for c,d in m.tags if c==26 and d.endswith(b'LayerA\0')]
    floor=int.from_bytes(base[3:5],'little');wave=int.from_bytes(reel[3:5],'little')
    def named(id,depth,name,transform):
        return tag(26,b'\x26'+struct.pack('<HH',depth,id)+transform+name.encode()+b'\0')
    wrapper=art.id();pieces=place(floor,1)
    for dep,name in [(2,'A'),(3,'B')]:pieces+=named(wave,dep,name,matrix(1,-1,0,720*20))
    pieces+=named(weight_sprite,4,'Weight',matrix())
    art.defs.append(tag(39,struct.pack('<HH',wrapper,1)+pieces+tag(1)+tag(0)))
    defs=list(tags(b''.join(art.defs)));newids={int.from_bytes(d[:2],'little') for c,d in defs}
    # The waveform definitions precede all top-level instances. Restore the
    # same reserved depths on repeat builds, including the runtime masks at 10 and 11.
    labels={b'MaterialMain\0':4,b'MaterialIntro\0':5,b'MaterialLoading\0':6}
    mapnames=lookup(m);out=[];inserted=False;seen=False
    for c,d in m.tags:
        ident=int.from_bytes(d[:2],'little')
        if c in (36,32,39) and ident in newids:continue
        if c==26 and d.endswith(b'BookLight51\0'):continue
        if c==36 and ident in replacements:d=replacements[ident]
        if c==59 and mapnames.get(ident)=='OuroborosCausticsMovie37':d=d[:2]+compiled_controller;seen=True
        if c==26 and d.endswith(b'Black\0') and not inserted:out.extend(defs);inserted=True
        if c==26:
            for key,depth in labels.items():
                if d.endswith(key):d=d[:1]+struct.pack('<H',depth)+d[3:]
            if d.endswith(b'MaterialMain\0'):out.extend(tags(named(wrapper,3,'BookLight51',matrix())))
        out.append((c,d))
    assert inserted and seen;m.tags=out
def build(mtasc,std):
    from build_revision_r39 import specular
    import build_revision_r39 as lights
    import build_movies
    with tempfile.TemporaryDirectory() as tmp:
        temp=Path(tmp);compiled=temp/'theme.swf';compile_movie(mtasc,std,compiled,'OuroborosTheme.as',True)
        src=Movie.read(compiled);mapping=lookup(src)
        blocks={mapping.get(int.from_bytes(d[:2],'little')):d[2:] for c,d in src.tags if c==59}
        oldgen,oldart=lights.GEN,build_movies.ART
        try:
            lights.GEN=temp
            receivers={}
            source=np.array(Image.open(INK/'ouroboros_portal_r49.png').convert('L').resize((1280,720),Image.Resampling.LANCZOS))
            boundary=699-np.argmax((source[:,:700]>7)[:,::-1],axis=1)
            # Keep the original fine facet sampling on stone. Use fewer draw
            # objects for broad leather reflections; diffuse detail stays per pixel.
            paper=np.arange(1280)[None,:]>boundary[:,None]+5
            for kind in ('main','intro'):
                (temp/(kind+'.png')).write_bytes((INK/('caustics-r39/'+kind+'-relief.png')).read_bytes())
                p,count=specular(kind,mtasc,std,paper=paper);receivers[kind]=p.read_bytes();print(kind,count,'light tiles')
        finally:lights.GEN=oldgen;build_movies.ART=oldart
        waterclass=temp/'waterclass.swf'
        compile_movie(mtasc,std,waterclass,'OuroborosCausticsMovie37.as',True)
        wm=Movie.read(waterclass);waternames=lookup(wm)
        watercode,=[d[2:] for c,d in wm.tags if c==59 and waternames.get(int.from_bytes(d[:2],'little'))=='OuroborosCausticsMovie37']
        intro=image_movie('r51/intro-book.png',1672,941)
        for theme,p in zip(THEMES,STARTS):
            dest=theme/'Interface/Ouroboros'
            m=Movie.read(p);patched_start(m);atomic_write(m,p)
            water=Movie.read(dest/'water_caustics_r37.swf');update_water(water,watercode);atomic_write(water,dest/'water_caustics_r37.swf')
            movie=Movie.read(dest/'ouroboros_theme.swf');old=lookup(movie);out=[];seen=set()
            for c,d in movie.tags:
                name=old.get(int.from_bytes(d[:2],'little')) if c==59 else None
                if name in CLASSES:seen.add(name);d=d[:2]+blocks[name]
                out.append((c,d))
            assert seen==CLASSES;movie.tags=out;atomic_write(movie,dest/'ouroboros_theme.swf')
            for k,blob in receivers.items():(dest/('light_'+k+'_r39.swf')).write_bytes(blob)
            if theme==THEMES[0]:atomic_write(intro,dest/'portal_intro_r49.swf')
if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
