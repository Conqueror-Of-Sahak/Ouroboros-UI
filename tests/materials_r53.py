"""Check art identity, the compiled game movies, the cleanup boundaries and browser captures."""
import argparse
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import zlib

import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from swf import Movie,read_rect,tags
from apply_cleanup_r53 import prune
from audit_assets_r53 import audit
from shared_pause_r54 import verify as verify_shared_pause

PLUG='runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
THEMES=['runtime/15-Ouroboros-Menu-Theme','installer/options/material-crimson-silver','installer/options/material-ultra-silver']
def digest(p):
    with p.open('rb') as stream:return hashlib.file_digest(stream,'sha256').hexdigest()

def scope(old):
    manifest=json.loads((ROOT/'build-tools/RetiredAssets-R53.json').read_text())
    expected,_=audit(old)
    assert manifest==expected
    assert all(not (ROOT/n).exists() for n in manifest['assets'])
    old_hash=json.loads((old/'SOURCE-FILES-SHA256.json').read_text());locked=0
    # R55 changes only these native surfaces and removes two retired fog strips.
    native55=set("""GridInventory/CMakeLists.txt GridInventory/src/game/OuroborosParty.cpp GridInventory/src/game/OuroborosParty.h
GridInventory/src/ui/Grid.cpp GridInventory/src/ui/OuroborosBookCover.h GridInventory/src/ui/OuroborosFogMorph.cpp GridInventory/src/ui/OuroborosFogMorph.h
GridInventory/src/ui/OuroborosFogMorphMath.h GridInventory/src/ui/OuroborosFogMorphShader.h GridInventory/src/ui/OuroborosMenuController.cpp
GridInventory/src/ui/OuroborosPages.cpp GridInventory/src/ui/OuroborosRaster.cpp GridInventory/src/ui/OuroborosStatsPanel.cpp
GridInventory/src/ui/OuroborosStatsPanel.h GridInventory/src/ui/OuroborosTextureMetrics.h GridInventory/src/ui/UIRoot.cpp
GridInventory/tests/OuroborosFogMorphTests.cpp""".split())
    retired55=json.loads((ROOT/'build-tools/RetiredAssets-R55.json').read_text())['assets']
    for n,checksum in old_hash.items():
        if n in retired55:
            assert not (ROOT/n).exists() and retired55[n]['sha256']==checksum
            continue
        if n.removeprefix('native/') in native55:continue
        if n.startswith('native/') or n.startswith(PLUG+'/r52/') or (
            n.startswith(PLUG+'/r50/') and 'original-character' not in n
        ) or n.endswith('startmenu.swf') or n.endswith('loadingmenu.swf') or (
            n.startswith(PLUG+'/') and Path(n).name.startswith(('ouroboros_grid','ouroboros_lock','ouroboros_tab_'))
        ):
            assert digest(ROOT/n)==checksum,n
            locked+=1
    for side in ('top','bottom','left','right'):
        n=Path(PLUG)/('ouroboros_hero_'+side+'_r45.png')
        a=np.array(Image.open(old/n));b=np.array(Image.open(ROOT/n))
        assert a.shape==b.shape and np.array_equal(a[:,:,3],b[:,:,3]),side
        assert np.sum(np.max(abs(a[:,:,:3].astype(int)-b[:,:,:3]),axis=2)>5)>a.shape[0]*a.shape[1]*.03,side
    n=Path(PLUG)/'ouroboros_magic_schools_r46.png';a=np.array(Image.open(old/n));b=np.array(Image.open(ROOT/n))
    assert a.shape==b.shape and np.array_equal(a[a[:,:,3]==255],b[a[:,:,3]==255])
    for i in range(9):
        x=i%3*256;y=i//3*256;before=a[y:y+256,x:x+256];after=b[y:y+256,x:x+256]
        assert np.count_nonzero((before[:,:,3]==0)&(after[:,:,3]>80))>2000,i
    with tempfile.TemporaryDirectory() as tmp:
        test=Path(tmp);names=list(manifest['assets'])[:3]
        m={**manifest,'assets':{n:manifest['assets'][n] for n in names}}
        for n in names:(test/n).parent.mkdir(parents=True,exist_ok=True)
        (test/names[0]).write_bytes((old/names[0]).read_bytes())
        (test/names[1]).write_bytes(b'custom artwork')
        safe=test/'keep';safe.write_bytes((old/names[2]).read_bytes());(test/names[2]).symlink_to(safe)
        gone,absent,kept=prune(test,m);assert gone==names[:1] and kept==names[1:] and not absent and safe.is_file()
        assert prune(test,m)==([],names[:1],names[1:])
    print('R52 asset audit verified;',locked,'protected native, grid, art-choice and menu resources byte-identical.')

def films(old):
    grain=np.array(Image.open(ROOT/PLUG/'caustics-r40/loading-response.png').getchannel('A'))
    for folder in THEMES:
        folder=Path(folder)/'Interface/Ouroboros'
        a=Movie.read(old/folder/'water_caustics_r37.swf');b=Movie.read(ROOT/folder/'water_caustics_r37.swf')
        assert a.header==b.header and len(a.tags)==len(b.tags)
        registry={(t,int.from_bytes(d[:2],'little')):d for t,d in a.tags if t in (32,39)}
        loading,=[d for t,d in a.tags if t==26 and d.endswith(b'MaterialLoading\0')]
        sprite=registry[39,int.from_bytes(loading[3:5],'little')]
        drawing,=[d for t,d in tags(sprite[4:]) if t==26 and d[0]&2]
        shape=registry[32,int.from_bytes(drawing[3:5],'little')]
        _,length=read_rect(shape[2:]);offset=2+length
        assert shape[offset:offset+2]==b'\x01\x41';expected_id=shape[offset+2:offset+4]
        edits=[(x,y) for x,y in zip(a.tags,b.tags) if x!=y]
        assert len(edits)==1;previous,(tag,data)=edits[0]
        assert previous[0]==tag==36 and data[:2]==expected_id
        argb=np.frombuffer(zlib.decompress(data[7:]),np.uint8).reshape(720,1280,4)
        assert np.all(argb[:,:,0]==255) and all(np.array_equal(argb[:,:,i],grain) for i in [1,2,3])
    verify_shared_pause()
    print('All three loading movies retain their R52 action, timeline and waveform tags.')

def pixels(folder):
    result={}
    for skin in ('Ultra_Silver','Silver','Crimson'):
        def read(n):return np.array(Image.open(folder/n).convert('RGB'),dtype=np.int16)
        def diff(a,b):return np.max(np.abs(a-b),axis=2)
        counts={}
        for role in ('grid','sheet'):
            d=diff(read(skin+'-r52-'+role+'.png'),read(skin+'-r53-'+role+'.png'))
            counts[role]=int(np.count_nonzero(d>2))
            if role=='sheet':
                assert np.all(d==0),(skin,role,counts)
            else:
                # Subpixel/animation fringes on independently rendered items can
                # differ slightly; a change to a grid line, tile or mark must fail.
                assert counts[role]<d.size*.001 and d.mean()<.02,(skin,role,counts)
        for colour in ('black','white'):
            d=diff(read(skin+'-'+colour+'-mist.png'),read(skin+'-'+colour+'-no-mist.png'))
            counts[colour+'_fog']=int(np.count_nonzero(d>12));assert counts[colour+'_fog']>2000,counts
        d=diff(read(skin+'-water-2100.png'),read(skin+'-water-9300.png'))
        counts['moving_water']=int(np.count_nonzero(d>7));assert counts['moving_water']>1000,counts
        result[skin]=counts
    print(json.dumps(result,indent=2))

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('r52_project',type=Path);parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args();scope(args.r52_project);films(args.r52_project)
    if args.screenshots:pixels(args.screenshots)
