"""Check both the exact supplied grain and the runtime registrations after an R58 merge."""
from pathlib import Path
import hashlib
from PIL import Image,ImageOps,ImageChops

root=Path(__file__).resolve().parents[1]
master=root/'authoring/material-source/r58/leather.png'
assert hashlib.sha256(master.read_bytes()).hexdigest()=='e8ac240cf5555ea4107892fa9e4ec54dba0188d2d94c1477b6196b9f458e7260'
src=Image.open(master).convert('RGB')
plates=root/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r58'
def compare(source,name,percent):
    want=source.point([(n*percent+50)//100 for n in range(256)]*3)
    with Image.open(plates/name) as actual:
        assert actual.mode=='RGB' and actual.size==want.size
        assert ImageChops.difference(actual,want).getbbox() is None,name
compare(ImageOps.fit(src,(1080,1980),method=Image.Resampling.LANCZOS),'backpack.png',30)
compare(ImageOps.fit(src,(3840,2160),method=Image.Resampling.LANCZOS),'cover.png',20)
ids=['head','body','gaunt','boots','pauldron','weapon','shieldL','cape','necklace','ringR']
regions=[]
for i,k in enumerate(ids):
    row=i%5; x=485+(i//5)*275+row*12; y=160+row*123
    region=(x,y,x+96,y+119)
    assert all(min(region[2],r[2])<=max(x,r[0]) or min(region[3],r[3])<=max(y,r[1]) for r in regions)
    regions.append(region)
    compare(src.crop(region).resize((216,267),Image.Resampling.LANCZOS),'slot-'+k+'.png',30)
for n in ['hero','window']:
    im=Image.open(plates/(n+'.png'))
    assert im.getpixel((im.width//2,im.height//2))[3]==0
assert Image.open(plates/'window.png').size==(3790,2000)
css=(root/'PC-Preview/ultra-silver-r58.css').read_text()
assert all('slot-'+s+'.png' in css for s in ids)
print('Exact supplied master, all 12 brightness comparisons, disjoint slot crops, UHD geometry and open frame centres passed.')
