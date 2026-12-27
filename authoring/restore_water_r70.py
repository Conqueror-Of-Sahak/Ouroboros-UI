"""Reconnect the existing R60 water animation to current sculpted receivers.

No light frame, projection coordinate, clock, interpolation weight, or tint is
regenerated. Only material masks, relief receivers and the receiver URL adapter
change. Original artwork is sampled, never overwritten.
"""
from pathlib import Path
import argparse, hashlib, json, re, struct, tempfile, zlib
import numpy as np
from PIL import Image, ImageDraw
from swf import Movie, tags, read_rect
from build_fix51 import compile_movie
from build_light_materials_r39 import relief
import build_revision_r39 as receivers
from build_portal_r51 import lookup

ROOT=Path(__file__).resolve().parents[1]
INK=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
OUT=INK/'r70-water'
SRC=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2'
MAIN_OUTER=[[0,0],[76,0],[157,16],[248,58],[322,110],[373,174],[402,235],[408,282],[382,322],[350,378],[323,450],[306,524],[304,607],[316,691],[339,768],[370,829],[402,878],[451,913],[520,940],[466,936],[414,933],[357,926],[301,915],[254,904],[207,895],[170,890],[132,891],[101,896],[76,905],[58,914],[43,920],[31,922],[23,919],[16,911],[11,897],[0,894]]
MAIN_INNER=[[20,159],[36,127],[68,91],[116,67],[161,62],[218,83],[281,120],[329,164],[365,217],[387,267],[386,283],[354,332],[324,392],[300,461],[287,537],[289,619],[304,698],[326,766],[349,815],[342,848],[323,868],[287,879],[242,879],[179,862],[119,839],[71,810],[40,777],[22,737]]
BOUNDS={'level':[36,48,414,76],'location':[1143,47,489,69],'tip':[782,260,764,438]}

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def mask_image(image,keep,holes=()):
    mask=Image.new('L',image.size);draw=ImageDraw.Draw(mask)
    for polygon in keep:draw.polygon([tuple(p) for p in polygon],fill=255)
    for r in holes:
        if len(r)==4 and isinstance(r[0],(int,float)):
            x,y,w,h=r;draw.rectangle((x,y,x+w,y+h),fill=0)
        else:draw.polygon([tuple(p) for p in r],fill=0)
    result=image.convert('RGBA');result.putalpha(mask);return result
def save(image,name):image.save(OUT/name,optimize=True)

def artwork_masks(main_only=False):
    OUT.mkdir(parents=True,exist_ok=True)
    main=Image.open(SRC/'01_Main_Menu_Load.png').convert('RGBA')
    # Remove the whole interior for metal; text and action flourishes cannot
    # become a second luminous UI. The diffuse receiver retains only material.
    metal=relief(mask_image(main,[MAIN_OUTER],[MAIN_INNER])).resize((1280,720),Image.Resampling.LANCZOS)
    for kind in ('main','intro'):save(metal,kind+'.png')
    surface=mask_image(main,[MAIN_OUTER],[MAIN_INNER])
    a=np.asarray(surface).astype(float);lum=a[:,:,:3]@np.array([.2126,.7152,.0722])
    response=np.full(a.shape,255,np.uint8)
    response[:,:,3]=np.rint(np.clip((lum/100)**.85*1.5,0,1)*a[:,:,3]).astype(np.uint8)
    for kind in ('main','intro'):save(Image.fromarray(response).resize((1280,720),Image.Resampling.LANCZOS),kind+'-response.png')
    report={'sourceHashes':{'01_Main_Menu_Load.png':sha(SRC/'01_Main_Menu_Load.png')},'sourceArtChanged':False,'plaqueContour':MAIN_OUTER}
    if not main_only:
        # R73 loading plaques use the shared silver frame, with no lore receiver.
        from build_loading_receivers_r73 import artwork_masks as loading_masks
        report['loadingMasks']=loading_masks()
    return report

def patch_water(path,code=None):
    m=Movie.read(path);before=list(m.tags);sprites={int.from_bytes(d[:2],'little'):d for c,d in m.tags if c==39}
    shapes={int.from_bytes(d[:2],'little'):d for c,d in m.tags if c==32};bitmaps={}
    for name in ('Main','Intro'):
        node,=[d for c,d in m.tags if c==26 and d.endswith(('Material'+name).encode()+b'\0')]
        sprite=sprites[int.from_bytes(node[3:5],'little')]
        child,=[d for c,d in tags(sprite[4:]) if c==26 and d[0]&2]
        shape=shapes[int.from_bytes(child[3:5],'little')];_,length=read_rect(shape[2:]);offset=2+length
        assert shape[offset:offset+2]==b'\x01\x41'
        bitmap=int.from_bytes(shape[offset+2:offset+4],'little')
        grain=np.array(Image.open(OUT/(name.lower()+'-response.png')).getchannel('A'))
        pixels=np.full((720,1280,4),255,np.uint8);pixels[:,:,1:]=grain[:,:,None]
        bitmaps[bitmap]=struct.pack('<HBHH',bitmap,5,1280,720)+zlib.compress(pixels.tobytes(),9)
    names=lookup(m);changed=[];result=[]
    for c,d in before:
        ident=int.from_bytes(d[:2],'little')
        if c==36 and ident in bitmaps:d=bitmaps[ident];changed.append(['materialBitmap',ident])
        if code is not None and c==59 and names.get(ident)=='OuroborosCausticsMovie37':d=d[:2]+code;changed.append(['receiverAdapter',ident])
        result.append((c,d))
    # The only permitted differences are those two static receivers and the
    # tiny URL adapter. All 96-frame sprites and original per-frame fields stay.
    assert len(changed)==(2 if code is None else 3),changed
    assert len(result)==len(before)
    assert all(a==b or (a[0]==36 and int.from_bytes(a[1][:2],'little') in bitmaps) or (code is not None and a[0]==59 and names.get(int.from_bytes(a[1][:2],'little'))=='OuroborosCausticsMovie37') for a,b in zip(before,result))
    m.tags=result;m.write(path)
    return {'path':str(path.relative_to(ROOT)),'changed':changed,'allOtherSwfTagsByteIdentical':True,'sha256':sha(path)}

def main():
    p=argparse.ArgumentParser();p.add_argument('--mtasc',type=Path,required=True);p.add_argument('--std',type=Path,required=True);p.add_argument('--main-only',action='store_true',help='Rebuild only Main/Intro receivers; preserve loading art and the receiver class');args=p.parse_args()
    report=artwork_masks(args.main_only);report.update(revision='R73',mainOnly=args.main_only,loopSeconds=20,frames=96,receiverGeometryAdapted=True,historicalR60ArchiveComparison=False,skyrimTested=False)
    destinations=[ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros']
    destinations += [p.parent for p in (ROOT/'installer/options').glob('*/Interface/Ouroboros/water_caustics_r37.swf')]
    report['receivers']=[];report['waterMovies']=[]
    with tempfile.TemporaryDirectory(prefix='ouroboros-water-r70-') as tmp:
        temp=Path(tmp);oldgen=receivers.GEN;receivers.GEN=temp
        try:
            for kind in (('main','intro') if args.main_only else ('main','intro','level','location')):
                (temp/(kind+'.png')).write_bytes((OUT/(kind+'.png')).read_bytes())
                output,count=receivers.specular(kind,args.mtasc.resolve(),args.std.resolve())
                # R72 shared receivers inherit from the base. Water movies
                # remain edition-specific; identical light SWFs do not.
                (destinations[0]/('light_'+kind+'_r70.swf')).write_bytes(output.read_bytes())
                report['receivers'].append({'kind':kind,'tiles':count,'size':list(Image.open(OUT/(kind+'.png')).size),'sha256':sha(output)})
            code=None
            if not args.main_only:
                compiled=temp/'waterclass.swf';compile_movie(args.mtasc.resolve(),args.std.resolve(),compiled,'OuroborosCausticsMovie37.as',True)
                m=Movie.read(compiled);names=lookup(m)
                code,=[d[2:] for c,d in m.tags if c==59 and names.get(int.from_bytes(d[:2],'little'))=='OuroborosCausticsMovie37']
            for dest in destinations:report['waterMovies'].append(patch_water(dest/'water_caustics_r37.swf',code))
        finally:receivers.GEN=oldgen
    target=ROOT/('docs/qa-r73' if args.main_only else 'docs/qa-r70-water');target.mkdir(parents=True,exist_ok=True)
    (target/('main-caustic-build.json' if args.main_only else 'report.json')).write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))
if __name__=='__main__':main()
