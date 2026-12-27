"""Check compiled release assets against R50. Supply the optional baseline ZIP."""
from pathlib import Path
import sys,struct,zlib,hashlib,tempfile,zipfile,argparse
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'authoring'))
from build_portal_r51 import INK,THEMES,STARTS,CLASSES,X,Y,S,transforms,TEXT,lookup
from startmenu_layout import placement
from swf import Movie,tags
def ident(d):return int.from_bytes(d[:2],'little')
def sprites(m):return {ident(d):d for c,d in m.tags if c==39}
def bitmap(d):
    w,h=struct.unpack_from('<HH',d,3);return np.frombuffer(zlib.decompress(d[7:]),np.uint8).reshape(h,w,4)
def alpha(path):
    with Image.open(path) as f:return np.array(f.getchannel('A'))
def material():
    for asset in ('portal-book','intro-book'):
        with Image.open(INK/('r51/'+asset+'.png')) as f:assert f.size==(3840,2160);pixels=np.array(f.convert('L').resize((1280,720)))
        right=pixels[:,760:];assert 6<np.median(right)<43 and np.std(right)>4
    for k in ('main','intro'):
        for folder,suffix in [('caustics-r39','relief'),('caustics-r40','response')]:
            a=alpha(INK/folder/(k+'-'+suffix+'.png'));assert a.shape==(720,1280)
            right=a[:,760:];assert (right>10).mean()>.95 and right.std()>2
    a=alpha(INK/'r51/load-well.png');assert a[a.shape[0]//2,a.shape[1]//2]==0
    print('Both UHD surfaces and all four full-stage receivers validated, including the right half and transparent save well.')
def verify_start(p):
    m=Movie.read(p);sp=sprites(m);fields={ident(d) for c,d in m.tags if c==37}
    def named(cid,name):
        return next((d,placement(k,d)) for k,d in tags(sp[cid][4:]) if k in (26,70) and name.encode()+b'\0' in d and (d[0]&2))
    def ref(d):return int.from_bytes(d[3:5],'little')
    d,(_,_,_,mx)=named(590,'SaveLoadPanel_mc');assert ref(d)==531 and abs(mx[0]-S)<.001 and abs(mx[4]/20-(X-1280))<.01 and abs(mx[5]/20-(Y-720))<.01
    assert ref(named(531,'PanelFrame_mc')[0])!=ref(named(720,'PanelFrame_mc')[0])
    for name,idn in [('List_mc',502),('ScreenshotHolder',510),('PlayerInfoText',509),('ScreenShotRect_mc',504),('CharacterSelectionHint_mc',521),('SelectGamepadButton',526),('BackMouseButton',530)]:
        assert ref(named(531,name)[0])==idn
    for i in range(7):assert ref(named(502,'Entry'+str(i))[0])==499
    assert len(list(set(TEXT)-fields))==0
    return m
def baseline(archive):
    with zipfile.ZipFile(archive) as z,tempfile.TemporaryDirectory() as tmp:
        def old(f):
            t=Path(tmp)/'old.swf';t.write_bytes(z.read(ROOT.name+'/'+f.relative_to(ROOT).as_posix()));return Movie.read(t)
        for folder,path in zip(THEMES,STARTS):
            now=verify_start(path);before=old(path);bs=sprites(before);ns=sprites(now)
            for k in set(bs)&set(ns):
                if bs[k]==ns[k]:continue
                assert k in (590,531,509,504,502,499,662)
                # AVM actions, frame labels, removals and nonplacement tags survive.
                assert [(t,d) for t,d in tags(bs[k][4:]) if t not in (26,70)]==[(t,d) for t,d in tags(ns[k][4:]) if t not in (26,70)],k
                # Preserve event handlers attached to live PlaceObjects.
                for (t1,orig),(t2,cur) in zip(tags(bs[k][4:]),tags(ns[k][4:])):
                    assert t1==t2
                    if t1 not in (26,70) or orig==cur:continue
                    ao=placement(t1,orig);an=placement(t2,cur);assert ao[0]==an[0]
                    if ao[1] is not None:assert orig[ao[1]+ao[2]:]==cur[an[1]+an[2]:]
            assert [(t,d) for t,d in before.tags if t in (12,59,56,71)]==[(t,d) for t,d in now.tags if t in (12,59,56,71)]
            folder=folder/'Interface/Ouroboros';water=folder/'water_caustics_r37.swf'
            base=old(water);rev=Movie.read(water)
            def definitions(m,kind):return {ident(d):d for c,d in m.tags if c==kind}
            bmp=definitions(base,36);updated=definitions(rev,36)
            frames=[i for i,d in bmp.items() if struct.unpack_from('<HH',d,3)==(512,288)]
            assert len(frames)==96 and all(updated[i]==bmp[i] for i in frames)
            assert all(definitions(rev,39)[i]==v for i,v in definitions(base,39).items())
            changed=[bitmap(updated[i]) for i,d in bmp.items() if d!=updated[i]]
            assert len(changed)==2
            for k,a in zip(('main','intro'),changed):assert np.array_equal(a[:,:,1],alpha(INK/'caustics-r40'/(k+'-response.png')))
            extra=updated.keys()-bmp.keys();assert len(extra)==1
            weight=bitmap(updated[extra.pop()])[:,:,1];assert np.array_equal(weight,alpha(INK/'r51/upper-response.png'))
            assert weight[:,0:410].max()==0 and weight[100,1000]>145
            placements=[d for c,d in rev.tags if c==26];wrapper,=[v for v in placements if v.endswith(b'BookLight51\0')]
            obj=definitions(rev,39)[int.from_bytes(wrapper[3:5],'little')]
            receiver,=[d for c,d in tags(obj[4:]) if c==26 and d.endswith(b'Weight\0')]
            assert int.from_bytes(receiver[3:5],'little') in definitions(rev,39), 'The multiply receiver must be a live MovieClip.'
            for key in ('A','B'):
                move,=[d for c,d in tags(obj[4:]) if c==26 and d.endswith(key.encode()+b'\0')]
                assert placement(26,move)[3][3]==-1 and placement(26,move)[3][5]==14400
            assert {lookup(rev)[i] for i,d in definitions(base,59).items() if definitions(rev,59)[i]!=d}=={'OuroborosCausticsMovie37'}
            for k in ('main','intro'):
                rel=Movie.read(folder/('light_'+k+'_r39.swf'));im,=[bitmap(d) for c,d in rel.tags if c==36]
                assert np.array_equal(im[:,:,0],alpha(INK/'caustics-r39'/(k+'-relief.png')))
            target=folder/'ouroboros_theme.swf';o=old(target);n=Movie.read(target);mapping=lookup(o);changes=set()
            for (t,d),(u,e) in zip(o.tags,n.tags):
                assert t==u
                if d!=e:assert t==59;changes.add(mapping[ident(d)])
            assert changes==CLASSES
    print('All three native materials keep save bindings, input actions, unrelated settings, all 96 waves and their timeline. Both receivers and the masked upper reflection use the original reel and clock.')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--r50',type=Path);a=p.parse_args();material()
 for f in STARTS:verify_start(f)
 if a.r50:baseline(a.r50)
