"""Extract the approved Journal trim and pack nine painted school emblems.

The three Pause movies keep their stable loader names and original tile/clip
program. Replacing the one lossless bitmap makes this pass safe to rerun on
either R45 or R46. The browser consumes the same master and sampling regions.
"""
from pathlib import Path
import argparse
import hashlib
import json
import struct
import zlib
import numpy as np
from PIL import Image
from swf import Movie
from pause_selection_loader_r46 import install

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'authoring/material-source/r46'
INK=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
THEMES=(ROOT/'runtime/15-Ouroboros-Menu-Theme', ROOT/'installer/options/material-crimson-silver',
        ROOT/'installer/options/material-ultra-silver')
IDS=('destruction','alteration','conjuration','illusion','restoration','shouts','powers','effects','all')
MASTER='ouroboros_pause_inlay_r46.png'
ATLAS='ouroboros_magic_schools_r46.png'
MOVIES=('journal_frame_r43.swf','journal_well_r43.swf','journal_footer_r43.swf')
L,T,R,B=24,35,1230,1218
CORNER,EDGE=370,100

def silver(name):
    rgb=np.array(Image.open(SOURCE/('journal-'+name+'-source.png')).convert('RGB'),dtype=float)
    light=rgb@np.array([.2126,.7152,.0722])
    alpha=np.clip((light-19)/45,0,1)
    if name=='corner':
        # The neighbouring quest-tab border starts in the bottom right of the crop.
        y,x=np.ogrid[:light.shape[0],:light.shape[1]]
        alpha[(x>47)&(y>33)]=0
    # Recover unassociated steel colour from the dark reference backdrop.
    rgb=np.clip((rgb-13*(1-alpha[:,:,None]))/np.maximum(alpha[:,:,None],.001),0,255)
    rgba=np.dstack((rgb,alpha*255)).round().astype('uint8')
    return Image.fromarray(rgba)

def pause_master():
    out=Image.new('RGBA',(1254,1254))
    corner=silver('corner').resize((CORNER,CORNER),Image.Resampling.LANCZOS)
    flip=Image.Transpose
    for x,y,im in [(L,T,corner),(R-CORNER,T,corner.transpose(flip.FLIP_LEFT_RIGHT)),
                   (L,B-CORNER,corner.transpose(flip.FLIP_TOP_BOTTOM)),(R-CORNER,B-CORNER,corner.transpose(flip.ROTATE_180))]:
        out.alpha_composite(im,(x,y))
    # T/B sample 466x100, L/R sample a short repeat within the longer vertical run.
    # Use one uniform scale on the two original source strips, crop only the tails.
    scale=CORNER/81
    horizontal=silver('horizontal').resize((round(102*scale),round(22*scale)),Image.Resampling.LANCZOS).crop((0,0,466,100))
    vertical=silver('vertical').resize((round(22*scale),round(90*scale)),Image.Resampling.LANCZOS).crop((0,0,100,round(90*scale)))
    out.alpha_composite(horizontal,(L+CORNER,T));out.alpha_composite(horizontal.transpose(flip.FLIP_TOP_BOTTOM),(L+CORNER,B-EDGE))
    # The left and right movie swatches are anchored at master y=400, five
    # pixels before the corner ends. Fill that seam with the same upright.
    for y in range(400,B-CORNER,vertical.height):
        chunk=vertical.crop((0,0,100,min(vertical.height,B-CORNER-y)))
        out.paste(chunk,(L,y));out.paste(chunk.transpose(flip.FLIP_LEFT_RIGHT),(R-EDGE,y))
    return out

def focus_master():
    out=Image.new('RGBA',(2172,724))
    x,y,r,b=28,180,2144,564
    corner=silver('corner').resize((224,224),Image.Resampling.LANCZOS).crop((0,0,224,160))
    flip=Image.Transpose
    for xx,yy,im in [(x,y,corner),(r-224,y,corner.transpose(flip.FLIP_LEFT_RIGHT)),
                     (x,b-160,corner.transpose(flip.FLIP_TOP_BOTTOM)),(r-224,b-160,corner.transpose(flip.ROTATE_180))]:
        out.alpha_composite(im,(xx,yy))
    rail=silver('horizontal').resize((282,61),Image.Resampling.LANCZOS)
    for xx in range(x+224,r-224,rail.width):
        im=rail.crop((0,0,min(rail.width,r-224-xx),rail.height))
        out.alpha_composite(im,(xx,y));out.alpha_composite(im.transpose(flip.FLIP_TOP_BOTTOM),(xx,b-im.height))
    side=silver('vertical').resize((61,249),Image.Resampling.LANCZOS).crop((0,0,61,b-y-320))
    out.alpha_composite(side,(x,y+160));out.alpha_composite(side.transpose(flip.FLIP_LEFT_RIGHT),(r-side.width,y+160))
    # At the original R43 control UVs the sample touches the lower corner.
    stub=side.crop((0,0,side.width,12))
    out.paste(stub,(x,398));out.paste(stub.transpose(flip.FLIP_LEFT_RIGHT),(r-side.width,398))
    return out

def save_png(im,target):
    candidate=target.with_suffix('.tmp')
    im.save(candidate,format='PNG',compress_level=9)
    candidate.replace(target)

def packed_image(im):
    rgba=np.array(im,dtype=np.uint32)
    a=rgba[:,:,3:4];packed=np.concatenate((a,(rgba[:,:,:3]*a+127)//255),axis=2).astype('uint8')
    return zlib.compress(packed.tobytes(),9)

def patch_movies(im,focus):
    body=packed_image(im);control=packed_image(focus)
    for theme in THEMES:
        for name in MOVIES:
            p=theme/'Interface/Ouroboros'/name;m=Movie.read(p)
            images=[d for c,d in m.tags if c==36]
            if len(images)!=1 or struct.unpack_from('<HBHH',images[0])!=(30001,5,*im.size):
                raise ValueError('Unexpected embedded artwork in '+str(p))
            m.tags=[(c,d[:7]+body if c==36 else d) for c,d in m.tags]
            tmp=p.with_suffix('.tmp');m.write(tmp);tmp.replace(p)

        folder=theme/'Interface/Ouroboros'
        m=Movie.read(folder/'selection_plate_r43.swf')
        bitmaps=[d for c,d in m.tags if c==36]
        if len(bitmaps)!=1 or struct.unpack_from('<HBHH',bitmaps[0])!=(30001,5,*focus.size):
            raise ValueError('Unexpected selector template')
        m.tags=[(c,d[:7]+control if c==36 else d) for c,d in m.tags]
        p=folder/'pause_selection_r46.swf';tmp=p.with_suffix('.tmp');m.write(tmp);tmp.replace(p)
        p=folder/'ouroboros_theme.swf';m=Movie.read(p);install(m)
        tmp=p.with_suffix('.tmp');m.write(tmp);tmp.replace(p)

def magic_atlas():
    atlas=Image.new('RGBA',(768,768))
    for i,key in enumerate(IDS):
        if i<5:
            p=SOURCE/'schools'/(key+'-original.png')
        elif key=='all':
            p=SOURCE/'all-schools-original.png'
        else:
            p=ROOT/'authoring/approved-art-source'/('ouroboros_magic_'+key+'_v061.png')
        with Image.open(p) as original:
            im=original.convert('RGBA')
        # Ignore isolated near-transparent pixels when finding the fit, but
        # retain the original fractional alpha everywhere inside the crop.
        box=im.getchannel('A').point(lambda x:255 if x>=8 else 0).getbbox()
        if not box:raise ValueError('Empty emblem '+key)
        im=im.crop(box);im.thumbnail((228,228),Image.Resampling.LANCZOS)
        atlas.alpha_composite(im,((i%3)*256+(256-im.width)//2,(i//3)*256+(256-im.height)//2))
    return atlas

def main():
    arg=argparse.ArgumentParser();arg.add_argument('--pause-only',action='store_true')
    options=arg.parse_args()
    im=pause_master();focus=focus_master();save_png(im,INK/MASTER);save_png(focus,INK/'ouroboros_pause_focus_r46.png');patch_movies(im,focus)
    if not options.pause_only:save_png(magic_atlas(),INK/ATLAS)

if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
