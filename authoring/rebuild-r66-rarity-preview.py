from pathlib import Path
from PIL import Image, ImageEnhance,ImageFilter
root=Path(__file__).resolve().parents[1]
srcdir=root/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/concepts-r63/tooltips'
out=root/'PC-Preview/preview-assets/r66/perks';out.mkdir(parents=True,exist_ok=True)
# The 9-slice samples only original border metal and an original region of
# unlettered black leather. Original rarity plates stay byte-identical.
SW,SH=1000,720
for tier in ('common','uncommon','rare','exquisite'):
    src=Image.open(srcdir/f'{tier}.png').convert('RGBA')
    interior=src.crop((848,662,1195,784)).resize((SW,SH),Image.Resampling.BICUBIC)
    interior=ImageEnhance.Brightness(interior).enhance(.62)
    card=Image.new('RGBA',(SW,SH),(13,14,16,255));card.alpha_composite(interior)
    # Fade the interior toward the original dark leather under the lettering.
    veil=Image.new('RGBA',(SW,SH),(0,0,0,85));card=Image.alpha_composite(card,veil)
    def paste(box,dest):
        img=src.crop(box).resize((dest[2]-dest[0],dest[3]-dest[1]),Image.Resampling.LANCZOS)
        card.alpha_composite(img,(dest[0],dest[1]))
    # The central edge strips are original clean strips without title or item.
    paste((220,125,1187,160),(47,0,SW-47,15))
    paste((220,948,1187,978),(47,SH-17,SW-47,SH))
    paste((78,255,110,843),(0,47,14,SH-47))
    paste((1295,255,1330,843),(SW-14,47,SW,SH-47))
    # The four original Nordic knot corners, clipped to avoid the item lettering.
    paste((78,119,185,231),(0,0,59,58))
    paste((1223,119,1330,231),(SW-59,0,SW,58))
    paste((78,849,185,980),(0,SH-58,59,SH))
    paste((1223,849,1330,980),(SW-59,SH-58,SW,SH))
    # Thin silver joins prevent breaks where the source rail tapers.
    card.save(out/f'rarity-{tier}-r66.png',optimize=True)
    print(tier,(out/f'rarity-{tier}-r66.png').stat().st_size)
