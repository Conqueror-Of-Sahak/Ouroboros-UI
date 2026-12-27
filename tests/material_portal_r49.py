"""Verify production texture bytes, bitmap movies, and optional R48 scope/animation parity."""
import argparse,hashlib,struct,sys,tempfile,zipfile,zlib
from pathlib import Path
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'authoring'))
from build_material_r49 import INK,COVER,PLATE,WORD,KICKER,TITLE,GEM,INTRO
from build_portal_r49 import THEMES,CLASSES,lookup
from swf import Movie


def bitmaps(movie):
    return [d for c,d in movie.tags if c==36]


def check_art(movie,asset):
    data,=bitmaps(movie);_,kind,w,h=struct.unpack_from('<HBHH',data)
    assert kind==5
    with Image.open(INK/asset) as img:
        assert img.size==(w,h)
        rgba=np.asarray(img.convert('RGBA'),dtype=np.uint16)
    pixels=np.frombuffer(zlib.decompress(data[7:]),dtype=np.uint8).reshape(h,w,4)
    assert np.array_equal(pixels[:,:,0],rgba[:,:,3])
    assert np.array_equal(pixels[:,:,1:],(rgba[:,:,:3]*rgba[:,:,3:4]+127)//255)


if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--baseline',type=Path);args=ap.parse_args()
    common=THEMES[0]/'Interface/Ouroboros'
    with Image.open(INK/COVER) as im:
        lum=np.asarray(im.convert('L'));assert im.size==(3840,2160)
        assert np.percentile(lum,50)<23 and 29<np.percentile(lum,95)<52
        print('4K leather luma median / 95th percentile',int(np.median(lum)),int(np.percentile(lum,95)))
    a=np.asarray(Image.open(INK/PLATE));b=np.asarray(Image.open(INK/INTRO))
    assert a.shape==b.shape and not np.array_equal(a,b) and np.all(b[a==0]==0)
    assert np.max(b[:,900:])<=np.ceil(np.max(a[:,900:])*1.85)
    # The same springs and cutouts exist in both states, including the black field.
    assert np.all(np.abs(a.astype(float)-b.astype(float)) <= a.astype(float)*.85+1)
    for suffix,asset in [('plate',PLATE),('intro',('r51/intro-book.png' if (INK/'r51/intro-book.png').is_file() else INTRO)),('word',WORD),('kicker',KICKER),('title',TITLE),('focus',GEM)]:
        check_art(Movie.read(common/('portal_'+suffix+'_r49.swf')),asset)
    for theme in THEMES:
        d=theme/'Interface/Ouroboros'
        check_art(Movie.read(d/'journal_panel.swf'),COVER)
        m=Movie.read(d/'ouroboros_theme.swf');classes=lookup(m);a={classes.get(int.from_bytes(data[:2],'little')):data for c,data in m.tags if c==59}
        assert all(x in a['OuroborosTitleScreen'] for x in [b'portal_intro_r49',b'portal_word_r49',b'portal_kicker_r49',b'portal_title_r49',b'light_intro_r39'])
        assert all(x not in a['OuroborosTitleScreen'] for x in [b'title_main_logo',b'title_reference_logo_r35'])
        assert b'portal_focus_r49' in a['OuroborosMainMenu'] and b'portalRow' in a['OuroborosEngravedLabels']
    if args.baseline:
        with zipfile.ZipFile(args.baseline) as z,tempfile.TemporaryDirectory() as tmp:
            def old(p):
                path=Path(tmp)/'baseline.swf';path.write_bytes(z.read(ROOT.name+'/'+p.relative_to(ROOT).as_posix()));return Movie.read(path)
            for folder in THEMES:
                d=folder/'Interface/Ouroboros'
                p=d/'ouroboros_theme.swf';before=old(p);after=Movie.read(p);assert len(before.tags)==len(after.tags)
                classes=lookup(before);changed=set()
                for (c,d1),(t,d2) in zip(before.tags,after.tags):
                    assert c==t
                    if d1!=d2:assert c==59 and d1[:2]==d2[:2];changed.add(classes[int.from_bytes(d1[:2],'little')])
                assert changed==CLASSES
                p=(ROOT/'runtime/20-Main-Menu' if folder==THEMES[0] else folder)/'Interface/startmenu.swf'
                before=old(p);after=Movie.read(p);assert len(before.tags)==len(after.tags)
                for (c,d1),(t,d2) in zip(before.tags,after.tags):
                    assert c==t
                    if d1!=d2:assert c in (36,32,39) and d1[:2]==d2[:2]
                # The original engine list, other artwork, all 96 caustic frames, music
                # and loading art are separately transformable from the portal.
                for name in ['water_caustics_r37.swf','light_loading_r39.swf']:
                    p=folder/'Interface/Ouroboros'/name
                    assert p.read_bytes()==z.read(ROOT.name+'/'+p.relative_to(ROOT).as_posix())
            print('R48 class, game timeline and caustic animation parity passed in three materials.')
    print('Menu bitmap readback, all Journal covers, portal classes and six artwork layers passed.')
