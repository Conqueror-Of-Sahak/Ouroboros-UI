"""Bake a UHD menu material and split the approved portal into runtime layers."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageFilter, ImageOps

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'authoring/material-source/r49'
INK=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
COVER='ouroboros_norse_book_cover_r49.png'
PLATE='ouroboros_portal_r49.png'
WORD='ouroboros_portal_word_r49.png'
KICKER='ouroboros_portal_kicker_r49.png'
TITLE='ouroboros_portal_title_r49.png'
GEM='ouroboros_portal_focus_r49.png'
INTRO='ouroboros_portal_intro_r49.png'
WORD_BOX=(207,119,572,199)
KICKER_BOX=(202,88,590,120)
TITLE_BOX=(202,88,590,199)


def cover():
    master=Image.open(SOURCE/'leather-master.png').convert('RGB')
    enlarged=np.asarray(ImageOps.fit(master,(2560,1440),Image.Resampling.LANCZOS),dtype=np.float32)
    # The binding design spans the whole cover. Separately sample the actual fine
    # hide pores at 1:1, so an enlarged design does not enlarge individual pores.
    grain=master.convert('L').crop((696,110,974,822))
    high=np.asarray(grain,dtype=np.float32)-np.asarray(grain.filter(ImageFilter.GaussianBlur(1.25)),dtype=np.float32)
    repeat=np.concatenate((high,high[:,::-1]),axis=1);repeat=np.concatenate((repeat,repeat[::-1]),axis=0)
    tile=np.tile(repeat,(3,7))[:1440,:2560]
    rgb=(enlarged*.39+np.mean(enlarged,axis=2,keepdims=True)*.043+tile[:,:,None]*.23+1.5).clip(0,255).astype('uint8')
    Image.fromarray(rgb).save(INK/COVER)


def portal():
    clean=Image.open(SOURCE/'portal-clean.png').convert('RGB')
    assert clean.size==(1672,941)
    clean.save(INK/PLATE)
    # Transfer only the generated exposure to the original plate. Keeping the
    # original high-frequency carving and silhouette gives both endpoints the
    # exact same rivets and cut lines, independent of image-generation drift.
    light=Image.open(SOURCE/'intro-moonlight.png').convert('RGB')
    assert light.size==clean.size
    base=np.asarray(clean,dtype=np.float32)
    low=np.asarray(clean.filter(ImageFilter.GaussianBlur(6)),dtype=np.float32)
    alt=np.asarray(light.filter(ImageFilter.GaussianBlur(6)),dtype=np.float32)
    gain=np.clip((alt+5)/(low+5),.48,1.85)
    registered=np.clip(base*gain,0,255).astype('uint8')
    Image.fromarray(registered).save(INK/INTRO)
    portal_sprites()


def portal_sprites():
    """Export high-density art at the original portal's logical coordinates."""
    source = ROOT / 'authoring/material-source/r60/portal-clarity'
    density = 3
    width = (TITLE_BOX[2] - TITLE_BOX[0]) * density
    height = (TITLE_BOX[3] - TITLE_BOX[1]) * density
    with Image.open(source / 'title-master.png') as master:
        # Align both text baselines using a single proportional crop.
        sheet = ImageOps.fit(master.convert('RGBA'), (width, height),
                             Image.Resampling.LANCZOS, centering=(.5, .42))

    title = Image.new('RGBA', sheet.size)
    for name, box in ((WORD, WORD_BOX), (KICKER, KICKER_BOX)):
        local = tuple((v - TITLE_BOX[i % 2]) * density for i, v in enumerate(box))
        part = sheet.crop(local)
        y, x = np.indices((part.height, part.width))
        edge = np.minimum(np.minimum(x, part.width-1-x), np.minimum(y, part.height-1-y))
        feather = np.clip((edge + .5) / (4 * density), 0, 1)
        part.putalpha(ImageChops.multiply(part.getchannel('A'),
                                          Image.fromarray(np.rint(feather * 255).astype('uint8'))))
        part.save(INK / name)
        title.alpha_composite(part, local[:2])
    # The settled frame and animated two-part title share the same pixels.
    title.save(INK / TITLE)
    with Image.open(source / 'focus-master.png') as master:
        assert master.width == master.height and master.width >= 87 * density
        master.convert('RGBA').resize((87 * density, 87 * density), Image.Resampling.LANCZOS).save(INK / GEM)


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
