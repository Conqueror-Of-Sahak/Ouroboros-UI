#!/usr/bin/env python3
"""Loading metal receivers sampled from the exact shared R73 frame atlas.

Only alpha is used: illumination never redraws old reference-art borders or
fills the open knot holes. Main/intro retain their separate plaque receivers.
Loading lore is frameless and deliberately has no receiver.
"""
from pathlib import Path
import argparse
import hashlib
import json
import math
import struct
import tempfile

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

import build_movies
import build_revision_r39 as receivers
from nordic_frame_r71 import FRAMES
from swf import Movie, read_rect

ROOT=Path(__file__).resolve().parents[1]
INK=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
OUT=INK/'r70-water'
THEME=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'
ATLAS=INK/'r73/weathered-silver-frame.png'
CONTRACT=ROOT/'authoring/weathered-silver-frame-r73.json'
KINDS={'level':'loadingLevel','location':'loadingLocation'}
SUPERSAMPLE=4


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def pieces(width,height,corner,regions):
    """Same crop, join, clamps and texture density as all three renderers."""
    c=min(corner,width*.22,height*.48)
    t=min(8,c*.16)
    join=c*.82
    result=[]
    def rail(kind,x,y,length):
        span=32*t
        offset=0
        while offset<length:
            remaining=min(span,length-offset)
            source=list(regions[kind]['sourceRect'])
            source[2 if kind=='H' else 3]=remaining/t*32
            dest=[x+offset,y,remaining,t] if kind=='H' else [x,y+offset,t,remaining]
            result.append({'tile':kind,'sourceRect':source,'rect':dest})
            offset+=span
    rail('H',join,0,width-2*join)
    rail('H',join,height-t,width-2*join)
    rail('V',0,join,height-2*join)
    rail('V',width-t,join,height-2*join)
    for key,x,y in [('TL',0,0),('TR',width-c,0),('BL',0,height-c),('BR',width-c,height-c)]:
        result.append({'tile':key,'sourceRect':regions[key]['sourceRect'],'rect':[x,y,c,c]})
    return result,{'corner':c,'thickness':t,'join':join,'railSpan':32*t}


def compose_alpha(atlas,piece_list,width,height):
    """Bilinear texture samples with area coverage at fractional destinations."""
    scale=SUPERSAMPLE
    yy,xx=np.mgrid[:height*scale,:width*scale]
    x=(xx+.5)/scale
    y=(yy+.5)/scale
    result=np.zeros(x.shape,dtype=np.float64)
    for part in piece_list:
        sx,sy,sw,sh=part['sourceRect']
        dx,dy,dw,dh=part['rect']
        inside=(x>=dx)&(x<dx+dw)&(y>=dy)&(y<dy+dh)
        at_x=sx+(x-dx)/dw*sw-.5
        at_y=sy+(y-dy)/dh*sh-.5
        alpha=map_coordinates(atlas,[at_y,at_x],order=1,mode='constant',cval=0,prefilter=False)
        alpha=np.where(inside,alpha/255,0)
        result=alpha+result*(1-alpha)
    # Box averaging is coverage integration, not silhouette dilation or glow.
    result=result.reshape(height,scale,width,scale).mean(axis=(1,3))
    return np.rint(result*255).astype(np.uint8)


def artwork_masks():
    OUT.mkdir(parents=True,exist_ok=True)
    contract=json.loads(CONTRACT.read_text())
    assert sha(ATLAS)==contract['pngSha256'],'Rebuild material metadata before receivers'
    atlas=np.asarray(Image.open(ATLAS).convert('RGBA'))[...,3].astype(float)
    report={'revision':73,'sourceAtlas':ATLAS.relative_to(ROOT).as_posix(),
            'sourceAtlasSha256':sha(ATLAS),'alphaOnly':True,
            'loreReceiver':False,'receiverGeometry':'R73 shared pieces; c=min(corner,w*.22,h*.48), t=min(8,c*.16), join=.82*c',
            'receivers':[]}
    retired=[OUT/'tip.png',THEME/'light_tip_r70.swf']
    retired += list((ROOT/'installer/options').glob('*/Interface/Ouroboros/light_tip_r70.swf'))
    report['retiredAssetPaths']=[path.relative_to(ROOT).as_posix() for path in retired]
    for path in retired:
        path.unlink(missing_ok=True)
    for kind,key in KINDS.items():
        spec=FRAMES[key]
        _,_,width,height=spec['rect']
        part_list,geometry=pieces(width,height,spec['corner'],contract['regions'])
        alpha=compose_alpha(atlas,part_list,width,height)
        rgba=np.full((height,width,4),255,np.uint8)
        rgba[...,3]=alpha
        target=OUT/(kind+'.png')
        Image.fromarray(rgba,'RGBA').save(target,optimize=True)
        assert max(width,height)<=2048
        # Receivers are only the metal perimeter; no leather/card/text surface.
        inset=math.ceil(geometry['corner'])
        assert not alpha[inset:height-inset,inset:width-inset].any()
        ys,xs=np.where(alpha>0)
        report['receivers'].append({'kind':kind,'frameKey':key,'frameRect':spec['rect'],
            'size':[width,height],'geometry':geometry,'pieces':part_list,
            'png':target.relative_to(ROOT).as_posix(),'pngSha256':sha(target),
            'nonzeroAlphaPixels':int(np.count_nonzero(alpha)),
            'transparentFraction':float(np.mean(alpha==0)),
            'alphaBounds':[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)]})
    return report


def build(mtasc,std):
    protected=[ATLAS,THEME/'r73/weathered-silver-frame.png',THEME/'r73/weathered-silver-frame.swf']
    before={str(path):sha(path) for path in protected}
    report=artwork_masks()
    destinations=[THEME]
    destinations += [path.parent for path in (ROOT/'installer/options').glob('*/Interface/Ouroboros/light_level_r70.swf')]
    with tempfile.TemporaryDirectory(prefix='ouroboros-loading-light-r73-') as temporary:
        temp=Path(temporary)
        previous_gen,previous_art=receivers.GEN,build_movies.ART
        receivers.GEN=temp
        try:
            for record in report['receivers']:
                kind=record['kind']
                (temp/(kind+'.png')).write_bytes((OUT/(kind+'.png')).read_bytes())
                output,count=receivers.specular(kind,mtasc,std)
                movie=Movie.read(output)
                assert read_rect(movie.header)[0]==[0,record['size'][0]*20,0,record['size'][1]*20]
                bitmaps=[list(struct.unpack('<HH',data[3:7])) for code,data in movie.tags if code==36]
                assert bitmaps==[record['size']],bitmaps
                for destination in destinations:
                    target=destination/('light_'+kind+'_r70.swf')
                    target.write_bytes(output.read_bytes())
                record.update(swf=(THEME/('light_'+kind+'_r70.swf')).relative_to(ROOT).as_posix(),
                              swfSha256=sha(output),tiles=count,embeddedBitmaps=bitmaps)
        finally:
            receivers.GEN,build_movies.ART=previous_gen,previous_art
    assert before=={str(path):sha(path) for path in protected},'Frozen silver atlas changed'
    target=ROOT/'docs/qa-r73/loading-receivers.json'
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))
    return report


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--mtasc',type=Path,required=True)
    parser.add_argument('--std',type=Path,required=True)
    args=parser.parse_args()
    build(args.mtasc.resolve(),args.std.resolve())
