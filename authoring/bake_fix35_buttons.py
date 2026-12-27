"""Bake the existing Ouroboros engraved face into shared housing controls.

This is the mod's deterministic texture authoring step. Original native label
objects still own input; their separate visible lettering is suppressed.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageChops,ImageFilter
from build_fix35_housing import ROOT,ART,SILVER
import json

def save_image(image,path):
    import io
    buffer=io.BytesIO();image.save(buffer,format='PNG')
    temporary=path.with_suffix('.png.writing')
    temporary.write_bytes(buffer.getvalue())
    with Image.open(temporary) as check:check.load()
    temporary.replace(path)

LABELS={'inventory':'INVENTORY','magic':'MAGIC','backpack':'BACKPACK','spells':'SPELLS','powers':'POWERS','shouts':'SHOUTS','skills':'SKILLS','effects':'EFFECTS','skill_tree':'PERK TREE','map':'MAP',
        'continue':'CONTINUE','new_game':'NEW GAME','load':'LOAD','quit':'QUIT',
        'journal':'JOURNAL','general_stats':'GENERAL STATS','system':'SYSTEM'}

def fit_piece(im,size):
    return im.resize(tuple(max(1,round(v)) for v in size),Image.Resampling.LANCZOS)

def plate(root):
    w,h=800,200;out=Image.new('RGBA',(w,h));cap=46
    # Fix47: the live renderer paints the shared surface below this transparent
    # foreground. Background opacity must never fade the frame or engraving.
    top=Image.open(root/'ouroboros_housing_cap_top_v035.png').convert('RGBA')
    bottom=Image.open(root/'ouroboros_housing_cap_bottom_v035.png').convert('RGBA')
    side=Image.open(root/'ouroboros_housing_side_v035.png').convert('RGBA')
    rail=Image.open(root/'ouroboros_housing_rail_v035.png').convert('RGBA')
    th=round(cap*top.height/top.width);bh=round(cap*bottom.height/bottom.width)
    for right in (False,True):
        x=w-cap if right else 0
        a=fit_piece(top,(cap,th));b=fit_piece(bottom,(cap,bh))
        if right:a=ImageOps.mirror(a);b=ImageOps.mirror(b)
        out.alpha_composite(a,(x,0));out.alpha_composite(b,(x,h-bh))
        strip=fit_piece(side,(cap,cap*side.height/side.width))
        if right:strip=ImageOps.mirror(strip)
        for y in range(th,h-bh,strip.height):out.alpha_composite(strip.crop((0,0,cap,min(strip.height,h-bh-y))),(x,y))
    strip=fit_piece(rail,(rail.width*12/rail.height,12))
    for y in (1,h-13):
        for x in range(38,w-38,strip.width):out.alpha_composite(strip.crop((0,0,min(strip.width,w-38-x),12)),(x,y))
    return out

def main():
    for root in (ART,SILVER):
        theme='silver' if root==SILVER else 'crimson';base=plate(root)
        save_image(base,root/'ouroboros_tab_plate_v024.png')
        for key,label in LABELS.items():
            size=90
            while True:
                font=ImageFont.truetype(str(ROOT/'authoring/fonts/OuroborosCrimson-Engraved-v0.2.ttf'),size)
                box=font.getbbox(label)
                if box[2]-box[0]<660:break
                size-=1
            # Fix50: enlarge visible lettering by 40%, measured from the
            # previous face's ink height, without stretching the glyphs.
            target_height=(box[3]-box[1])*1.4
            size=max(1,round(size*1.4))
            source=ROOT/'authoring/fonts/Ouroboros-Ironbound-Regular.ttf'
            font=ImageFont.truetype(str(source),size);box=font.getbbox(label)
            size=max(1,round(size*target_height/max(1,box[3]-box[1])))
            font=ImageFont.truetype(str(source),size);box=font.getbbox(label)
            if box[2]-box[0]>680:
                raise ValueError('Enlarged engraved label exceeds its reserved width: '+key)
            mask=Image.new('L',base.size);d=ImageDraw.Draw(mask)
            d.text(((800-box[2]+box[0])/2-box[0],(200-box[3]+box[1])/2-box[1]),label,font=font,fill=255)
            # Letter faces sit below the surface. Shadow and lower cut lips
            # are inside the glyph mask, so this does not look like printed text.
            black=Image.new('RGBA',base.size,(3,2,5,255));black.putalpha(mask.filter(ImageFilter.MaxFilter(5)))
            face=Image.new('RGBA',base.size,(121,91,87,255) if theme=='crimson' else (135,130,131,255));face.putalpha(mask)
            rim=Image.new('RGBA',base.size,(225,182,169,255) if theme=='crimson' else (225,220,218,255))
            rim.putalpha(ImageChops.subtract(mask,ImageChops.offset(mask,0,-3)))
            idle=base.copy();idle.alpha_composite(black);idle.alpha_composite(face);idle.alpha_composite(rim)
            save_image(idle,root/f'ouroboros_label_{key}_v035.png')
            hover=base.copy()
            well=Image.new('RGBA',base.size)
            wd=ImageDraw.Draw(well);wd.rounded_rectangle((55,18,745,182),radius=16,fill=(0,0,0,75))
            hover.alpha_composite(well)
            lettering=Image.new('RGBA',base.size);lettering.alpha_composite(black);lettering.alpha_composite(face);lettering.alpha_composite(rim)
            hover.alpha_composite(lettering,(0,4))
            save_image(hover,root/f'ouroboros_label_{key}_hover_v035.png')

            glow=Image.new('RGBA',base.size,(246,119,99,255) if theme=='crimson' else (222,233,249,255));glow.putalpha(mask)
            save_image(glow,root/f'ouroboros_label_{key}_glow_v035.png')
            # Main-menu symbol loaders already have distinct asset names.
            if key in ('continue','new_game','load','quit'):
                save_image(idle,root/f'ouroboros_main_button_{key}_pc.png')
    p=ROOT/'authoring/material-source/texture-metrics.json';metrics=json.loads(p.read_text())
    for p in ART.glob('ouroboros_label_*_v035.png'):metrics[p.name]=[800,200]
    for key in ('continue','new_game','load','quit'):metrics[f'ouroboros_main_button_{key}_pc.png']=[800,200]
    metrics['ouroboros_tab_plate_v024.png']=[800,200]
    (ROOT/'authoring/material-source/texture-metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
    print(f'Baked {len(LABELS)} distinct labels and aligned letter-only glow masks in both materials.')

if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
