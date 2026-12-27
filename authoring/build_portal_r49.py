"""Build the portal artwork movies and replace only its three compiled AS2 classes.

Run after build_material_r49.py. Requires MTASC 1.14 with its std and std8.
Native startmenu retains the original list, event handlers and effect timelines.
"""
import argparse
import re
import struct
import tempfile
from pathlib import Path
from build_fix51 import compile_movie
from build_material_r49 import ROOT,INK,PLATE,COVER,WORD,KICKER,TITLE,GEM,INTRO
from build_movies import Art
from build_theme import movie
from swf import Movie,tag,tags,place,matrix

THEMES=[ROOT/'runtime/15-Ouroboros-Menu-Theme',ROOT/'installer/options/material-crimson-silver',ROOT/'installer/options/material-ultra-silver']
CLASSES={'OuroborosMainMenu','OuroborosTitleScreen','OuroborosEngravedLabels'}


def atomic_write(m,p):
    tmp=p.with_suffix('.tmp');m.write(tmp);tmp.replace(p)


def image_movie(name,w,h,display=None):
    a=Art();source=display or (w,h)
    from PIL import Image
    with Image.open(INK/name) as im:iw,ih=im.size
    ratio=source[0]/source[1]
    if iw/ih>ratio:
        span=ih*ratio;crop=((iw-span)*.5,(iw+span)*.5,0,ih)
    else:
        span=iw/ratio;crop=(0,iw,(ih-span)*.5,(ih+span)*.5)
    shape=a.picture((0,w,0,h),name,crop);return movie(a,w,h,[place(shape,1)])


def lookup(m):
    return {int.from_bytes(d[2:4],'little'):d[4:-1].decode().split('.')[-1] for c,d in m.tags
            if c==56 and d[:2]==b'\x01\x00' and d[4:].startswith(b'__Packages.')}


def controller(current,compiled):
    old=lookup(current);new=lookup(compiled)
    blocks={new.get(int.from_bytes(d[:2],'little')):d[2:] for c,d in compiled.tags if c==59}
    found=set();out=[]
    for c,d in current.tags:
        name=old.get(int.from_bytes(d[:2],'little')) if c==59 else None
        if name in CLASSES:found.add(name);d=d[:2]+blocks[name]
        out.append((c,d))
    assert found==CLASSES
    current.tags=out


def background(m):
    metadata=next(d for c,d in m.tags if c==77 and b'<ouroboros-main-r7 ' in d)
    ids=list(map(int,re.search(rb'definitions="([0-9,]+)"',metadata)[1].split(b',')))
    assert len(ids) in (2,3)
    bitmap,shape=ids[:2];sprite=ids[2] if len(ids)==3 else None
    a=Art();a.next=bitmap-1
    pic=a.picture_cover((0,1280,0,720),PLATE)
    assert pic==shape
    definitions={int.from_bytes(d[:2],'little'):(c,d) for c,d in tags(b''.join(a.defs))}
    out=[]
    for c,d in m.tags:
        ident=int.from_bytes(d[:2],'little')
        if c in (36,32) and ident in definitions:c,d=definitions[ident]
        elif c==39 and ident==sprite:
            pieces=[]
            for kind,sub in tags(d[4:]):
                if kind==26:
                    assert int.from_bytes(sub[3:5],'little')==shape
                    sub=b'\x06'+sub[1:5]+matrix()
                pieces.append(tag(kind,sub))
            d=d[:4]+b''.join(pieces)
        out.append((c,d))
    m.tags=out


def portal_receivers(temp,mtasc,std):
    import numpy as np
    from PIL import Image,ImageFilter
    import build_revision_r39 as light
    # Only the light receivers change. Use the very same projector, timing
    # code, animated noise frames and edition colour that shipped in R48.
    canvas=Image.open(INK/PLATE).convert('RGBA')
    with Image.open(INK/TITLE) as title:
        canvas.alpha_composite(title.resize((388,111),Image.Resampling.LANCZOS),(202,88))
    luma=canvas.convert('L').resize((1280,720),Image.Resampling.LANCZOS)
    values=np.asarray(luma,dtype=np.float32)
    dx,dy=np.gradient(values)
    facet=np.clip((np.abs(dx)+np.abs(dy))*.94 + np.maximum(values-65,0)*.20,0,105)
    response=np.clip(values*.50,0,85)
    images={}
    old_art,old_gen=light.build_movies.ART,light.GEN
    try:
        light.GEN=temp
        for kind in ('main','intro'):
            for folder,suffix,alpha in [('caustics-r39','relief',facet),('caustics-r40','response',response)]:
                mask=Image.new('RGBA',(1280,720),'white')
                mask.putalpha(Image.fromarray(alpha.astype('uint8')))
                mask.save(INK/folder/(kind+'-'+suffix+'.png'))
                if suffix=='relief':mask.save(temp/(kind+'.png'))
            path,_=light.specular(kind,mtasc,std);images[kind]=path.read_bytes()
    finally:
        light.build_movies.ART=old_art;light.GEN=old_gen
    return images


def main():
    ap=argparse.ArgumentParser();ap.add_argument('--mtasc',type=Path,required=True);ap.add_argument('--std',type=Path,required=True)
    args=ap.parse_args()
    with tempfile.TemporaryDirectory() as temporary:
        path=Path(temporary)/'compiled.swf'
        compile_movie(args.mtasc.resolve(),args.std.resolve(),path,'OuroborosTheme.as',True)
        compiled=Movie.read(path)
        assets={name:image_movie(source,w,h) for name,source,w,h in [
            ('portal_plate_r49',PLATE,1672,941),('portal_intro_r49',INTRO,1672,941),('portal_word_r49',WORD,365,80),
            ('portal_kicker_r49',KICKER,388,32),('portal_title_r49',TITLE,388,111),('portal_focus_r49',GEM,87,87)]}
        # Journal stretches its holder from 664 to 652 logical pixels. Sample
        # the 4K sheet for that final aperture before the movie applies its fit.
        assets['journal_panel']=image_movie(COVER,1232,664,(1232,652))
        receivers=portal_receivers(Path(temporary),args.mtasc.resolve(),args.std.resolve())
        for folder in THEMES:
            dest=folder/'Interface/Ouroboros'
            for key,data in receivers.items():
                target=dest/('light_'+key+'_r39.swf')
                tmp=target.with_suffix('.tmp');tmp.write_bytes(data);tmp.replace(target)
            for key,m in assets.items():
                if folder==THEMES[0] or key=='journal_panel':atomic_write(m,dest/(key+'.swf'))
            p=dest/'ouroboros_theme.swf';m=Movie.read(p);controller(m,compiled);atomic_write(m,p)
            p=(ROOT/'runtime/20-Main-Menu' if folder==THEMES[0] else folder)/'Interface/startmenu.swf'
            m=Movie.read(p);background(m);atomic_write(m,p)
            print(folder.name)
if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
