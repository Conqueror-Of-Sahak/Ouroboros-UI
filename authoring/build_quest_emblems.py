"""Eleven subdued native quest insignia, centred on the live title.

The decorative SWF keeps a 550 x 100 logical-pixel attachment box, with its
origin and artwork centre both at (0, 0). A thin pointed arch replaces the
bright circular vine medallion and long side rails. No input is authored here.
"""
from pathlib import Path
import json, re, struct
from build_movies import Art
from quest_vector_paths import journal_fill_path as path_data
from swf import Writer, Movie, nbits, place, read_rect, rect, tag, tags

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'authoring/upstream/quest_emblems_source.swf'
OUT=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'
VARIANT='crimson'
WIDTH,HEIGHT=550,100
FACE_ALPHA=64  # 25% opacity: the native title remains the foreground.
EDGE_ALPHA=58
ARCH_ALPHA=46
NAMES={'Main':'Main quest','MagesGuild':'College of Winterhold',
       'ThievesGuild':'Thieves Guild','DarkBrotherhood':'Dark Brotherhood',
       'Companion':'Companions','Favor':'Favors','Daedric':'Daedric quests',
       'Misc':'Miscellaneous','CivilWar':'Civil War','DLC01':'Dawnguard','DLC02':'Dragonborn'}

def rgba(colour,alpha):return bytes.fromhex(colour.lstrip('#'))+bytes([alpha])

def records(data):
    bounds,size=read_rect(data[2:]);start=size+2
    assert data[start:start+2]==b'\x01\x00' and data[start+5]==0
    return bounds,data[start+6:]

def centred_insignia(raw):
    # Preserve every original native contour, including asymmetric left/right
    # strokes and small category-specific details. Centre the complete silhouette;
    # never discard a half and invent a generic replacement emblem.
    paths=[];points=[]
    for contour in re.findall(r'M[^M]*',path_data(raw)):
        values=[int(v) for v in re.findall(r'-?\d+',contour)]
        if not values or len(values)%2:continue
        paths.append(contour);points.extend(zip(values[::2],values[1::2]))
    assert paths and points,'Missing positive-side native category artwork'
    x0=min(x for x,y in points);x1=max(x for x,y in points)
    y0=min(y for x,y in points);y1=max(y for x,y in points)
    scale=min(880/max(1,x1-x0),760/max(1,y1-y0));commands=[]
    for kind,values in re.findall(r'([MLQ])([^MLQ]+)',' '.join(paths)):
        src=[int(v) for v in re.findall(r'-?\d+',values)];dst=[]
        for i in range(0,len(src),2):
            dst.extend((round((src[i]-(x0+x1)/2)*scale),round((src[i+1]-(y0+y1)/2)*scale)))
        commands.append((kind,dst))
    return [-440,440,-380,380],encode_commands(commands),svg_commands(commands)

def encode_commands(commands):
    writer=Writer().u(1,4).u(0,4);current=(0,0)
    for kind,v in commands:
        if kind=='M':
            n=nbits(*v);writer.u(0,1).u(5,5).u(n,5).s(v[0],n).s(v[1],n).u(1,1)
            current=tuple(v)
        elif kind=='L':
            dx,dy=v[0]-current[0],v[1]-current[1]
            if dx==dy==0:continue
            n=max(2,nbits(dx,dy));writer.u(1,1).u(1,1).u(n-2,4)
            if dx and dy:writer.u(1,1).s(dx,n).s(dy,n)
            else:writer.u(0,1).u(dx==0,1).s(dy if dx==0 else dx,n)
            current=tuple(v)
        else:
            delta=(v[0]-current[0],v[1]-current[1],v[2]-v[0],v[3]-v[1])
            n=max(2,nbits(*delta));writer.u(1,1).u(0,1).u(n-2,4)
            for d in delta:writer.s(d,n)
            current=tuple(v[2:])
    writer.u(0,6)
    return writer.data()

def svg_commands(commands):
    return ' '.join(k+' '.join(map(str,v)) for k,v in commands)

def arch_commands():
    # The housing's narrow pointed arch, without its broad material fill.
    # The inset runs backwards, leaving a thin etched rim with even-odd fill.
    return [('M',[-620,700]),('L',[-620,-20]),
            ('Q',[-620,-365,0,-700]),('Q',[620,-365,620,-20]),
            ('L',[620,700]),('L',[-620,700]),
            ('M',[-578,658]),('L',[578,658]),('L',[578,-20]),
            ('Q',[578,-336,0,-650]),('Q',[-578,-336,-578,-20]),
            ('L',[-578,658])]

def make_shape(cid,bounds,raw,colour,alpha):
    return tag(32,struct.pack('<H',cid)+rect(bounds)+b'\x01\x00'+rgba(colour,alpha)+b'\x00'+raw)

def main(write_gallery=True):
    source=Movie.read(SOURCE)
    shapes={int.from_bytes(d[:2],'little'):d for c,d in source.tags if c==2}
    timeline=next(d for c,d in source.tags if c==39);frames=[];label=None
    for c,d in tags(timeline[4:]):
        if c==43:label=d.rstrip(b'\0').decode()
        if c==26:frames.append((label,int.from_bytes(d[3:5],'little')))
    assert [f[0] for f in frames]==list(NAMES)
    art=Art()
    ids=[art.rect((-WIDTH/2,WIDTH/2,-HEIGHT/2,HEIGHT/2),(0,0,0,0))]
    arch=arch_commands();arch_id=art.id();ids.append(arch_id)
    face='#6a3f4b' if VARIANT=='crimson' else '#5f6168'
    edge='#130b10' if VARIANT=='crimson' else '#131318'
    arch_colour='#724651' if VARIANT=='crimson' else '#676a70'
    art.defs.append(make_shape(arch_id,[-620,620,-700,700],encode_commands(arch),arch_colour,ARCH_ALPHA))
    definitions=list(art.defs);frame_tags=[place(cid,i+20) for i,cid in enumerate(ids)]
    gallery=[]
    for i,(label,original_id) in enumerate(frames):
        _,raw=records(shapes[original_id]);bounds,centred,path=centred_insignia(raw)
        edge_id,face_id=1+i*2,2+i*2
        definitions += [make_shape(edge_id,bounds,centred,edge,EDGE_ALPHA),make_shape(face_id,bounds,centred,face,FACE_ALPHA)]
        frame_tags.append(tag(43,label.encode()+b'\0'))
        if i:frame_tags += [tag(28,struct.pack('<H',d)) for d in (1,2)]
        frame_tags += [place(edge_id,1,tx=8,ty=10),place(face_id,2),tag(12,b'\x07\x00'),tag(1)]
        svg=('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5500 -1000 11000 2000">'
             +f'<path d="{svg_commands(arch)}" fill="{arch_colour}" fill-opacity="{ARCH_ALPHA/255:.6f}" fill-rule="evenodd"/>'
             +f'<path d="{path}" fill="{edge}" fill-opacity="{EDGE_ALPHA/255:.6f}" fill-rule="evenodd" transform="translate(8 10)"/>'
             +f'<path d="{path}" fill="{face}" fill-opacity="{FACE_ALPHA/255:.6f}" fill-rule="evenodd"/></svg>')
        gallery.append({'label':label,'name':NAMES[label],'svg':svg,'source_shape':original_id,
                        'bounds_twips':bounds,'authored_size':[WIDTH,HEIGHT],'title_centre':[0,0],
                        'style':'pointed-arch-watermark','face_opacity':FACE_ALPHA/255})
    body=b''.join(definitions+frame_tags+[tag(0)])
    movie=Movie(8,rect([-5500,5500,-1000,1000])+struct.pack('<HH',30*256,11),list(tags(body)))
    OUT.mkdir(parents=True,exist_ok=True);movie.write(OUT/'quest_emblems.swf')
    if write_gallery:(ROOT/'authoring/quest_emblems.json').write_text(json.dumps(gallery,indent=2)+'\n')
    print('Built eleven complete, centred native quest-category artworks with subdued metal tones.')

# Compatibility entry point: never regenerate the rejected centred arch.
def main(write_gallery=True):
    import restore_quest_knotwork
    restore_quest_knotwork.OUT=OUT
    restore_quest_knotwork.VARIANT='crimson' if VARIANT=='crimson' else 'silver'
    return restore_quest_knotwork.main(write_gallery)

if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")

