"""Compile the supplied housing into reusable game sprite pieces.

The original is copied intact into authoring. Crops are texture-atlas regions;
they are never enlarged to claim additional detail. Long rails tile at their
native proportions, and corner ornaments keep one uniform scale.
"""
from pathlib import Path
from PIL import Image,ImageOps,ImageDraw,ImageFilter,ImageChops
import json,shutil
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
ART=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
SILVER=ROOT/'installer/options/material-crimson-silver/SKSE/Plugins/GridInventory_ink'
SOURCE=ROOT/'authoring/approved-art-source/ouroboros_housing_approved_v035.png'

def silver(im):
    # Same geometry and alpha; palette is the existing Ouroboros Silver material.
    a=np.array(im.convert('RGBA'));rgb=a[:,:,:3].astype(float)
    lum=rgb[:,:,0]*.40+rgb[:,:,1]*.42+rgb[:,:,2]*.18
    for i,gain in enumerate((.96,1.0,1.06)):a[:,:,i]=np.clip(lum*gain,0,255)
    return Image.fromarray(a)

def tiled_strip(im,size):
    w,h=size;s=h/im.height;piece=im.resize((max(1,round(im.width*s)),h),Image.Resampling.LANCZOS)
    out=Image.new('RGBA',size)
    for x in range(0,w,piece.width):out.alpha_composite(piece,(x,0))
    return out

def main():
    source=Image.open(SOURCE).convert('RGBA')
    crops={
      'ouroboros_housing_cap_top_v035.png':(8,26,134,178),
      'ouroboros_housing_cap_bottom_v035.png':(8,529,134,649),
      'ouroboros_housing_side_v035.png':(8,178,134,529),
      'ouroboros_housing_rail_v035.png':(134,35,948,87),
      'ouroboros_housing_surface_v035.png':(155,250,327,534),
      'ouroboros_housing_finial_v035.png':(231,72,274,125),
    }
    assets={name:source.crop(box) for name,box in crops.items()}
    # Existing loaders already consume these paths; source material changes
    # propagate through inventory, loading, messages and native menu skins.
    assets['ouroboros_vine_rail.png']=assets['ouroboros_housing_rail_v035.png']
    assets['ouroboros_worn_metal_face.png']=source.crop((139,39,938,79))
    # Fine vanilla linework needs polished metal faces at UI size. This is
    # the same surface detail, colour-graded rather than a different outline.
    grain=np.array(assets['ouroboros_worn_metal_face.png'])
    value=np.asarray(ImageOps.grayscale(assets['ouroboros_worn_metal_face.png']),dtype=float)
    value=(value-value.min())/max(1,value.max()-value.min())
    for channel,(low,high) in enumerate(((155,235),(88,167),(84,146))):
        grain[:,:,channel]=(low+(high-low)*value).astype('uint8')
    grain[:,:,3]=255
    assets['ouroboros_quest_metal_v035.png']=Image.fromarray(grain)
    # The existing native lock-X silhouette, now filled by the actual housing
    # metal. Bake relief once so 60% opacity is applied to ONE composited sprite.
    size=192;mask=Image.new('L',(size,size));draw=ImageDraw.Draw(mask)
    outline=[(-.25,-.24),(-.16,-.29),(0,-.105),(.16,-.29),(.25,-.24),(.105,0),(.25,.24),(.16,.29),(0,.105),(-.16,.29),(-.25,.24),(-.105,0)]
    draw.polygon([((x+.5)*size,(y+.5)*size) for x,y in outline],fill=255)
    metal=ImageOps.fit(assets['ouroboros_worn_metal_face.png'],(size,size),method=Image.Resampling.LANCZOS)
    metal.putalpha(mask)
    shifted=ImageChops.offset(mask,2,2)
    lit=ImageChops.subtract(mask,shifted)
    dark=ImageChops.subtract(mask,ImageChops.offset(mask,-2,-2))
    highlight=Image.new('RGBA',(size,size),(211,157,146,255));highlight.putalpha(lit)
    recess=Image.new('RGBA',(size,size),(22,3,8,255));recess.putalpha(dark)
    metal.alpha_composite(highlight);metal.alpha_composite(recess)
    assets['ouroboros_lock_x_v035.png']=metal

    surface=assets['ouroboros_housing_surface_v035.png'].copy()
    assets['ouroboros_menu_carved_v030.png']=surface
    assets['ouroboros_carved_brown.png']=surface
    assets['ouroboros_equipment_rune_brown.png']=surface
    for target,transform in [(ART,lambda im:im),(SILVER,silver)]:
      target.mkdir(parents=True,exist_ok=True)
      for name,im in assets.items():transform(im).save(target/name)
    metrics_path=ROOT/'authoring/material-source/texture-metrics.json'
    metrics=json.loads(metrics_path.read_text())
    for name,im in assets.items():metrics[name]=list(im.size)
    metrics_path.write_text(json.dumps(metrics,indent=2)+'\n')
    meta={'source':str(SOURCE.relative_to(ROOT)),'source_size':list(source.size),'regions':crops,'opacity':{'locked_x':.6,'selection_frame':.6,'panel_surface':.4},'source_art_unchanged':True}
    (ROOT/'authoring/FIX35-HOUSING-SLICES.json').write_text(json.dumps(meta,indent=2)+'\n')
    for target,material in [(ROOT/'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets',ART),(ROOT/'installer/options/material-crimson-silver/PrismaUI/views/OuroborosDialogue/assets',SILVER)]:
      target.mkdir(parents=True,exist_ok=True)
      for name in assets:shutil.copyfile(material/name,target/name)
    print('Compiled',len(assets),'housing texture regions in Crimson and Silver.')

if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
