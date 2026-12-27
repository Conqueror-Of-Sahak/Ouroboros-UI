"""Build intact wallpapers with R11 canopy lighting for loading.

The native MistMenu hook draws the background before the unchanged model pass.
Loading retains R11 canopy projection; main menus use matching R13 canopy/fog lighting and R14 illuminated relief buttons.
Source image pixels and uniform image fitting remain unchanged.
"""
from pathlib import Path
import hashlib,json,struct,re
import build_movies
from swf import Bits,Movie,rect,tags,tag,matrix,read_matrix
from mainmenu_art60 import STANDARD_WALLPAPER_BRIGHTNESS,wallpaper_color_transform
from main_buttons_r14 import animate_main,strip_animation
from loading_sunlight_r11 import animate_loading

ROOT=Path(__file__).resolve().parents[1]
ASSET='ouroboros_loading_main_nologo_r7.png'
ULTRA_ASSET='ouroboros_loading_main_ultra-silver_r7.png'
MAIN_MARKER=b'<ouroboros-main-r7 definitions="'

def with_wallpaper_presentation(data,*,authored_lighting=False):
    """Replace only the wallpaper placement's display colour transform."""
    flags=data[0];offset=3
    if flags&2:offset+=2
    if flags&4:offset+=read_matrix(data[offset:])[1]
    end=offset
    if flags&8:
        bits=Bits(data[offset:]);has_add=bits.u(1);has_mult=bits.u(1);width=bits.u(4)
        for _ in range(4*(has_add+has_mult)):bits.s(width)
        end+=bits.offset
    if authored_lighting:
        return bytes([flags&~8])+data[1:offset]+data[end:]
    return bytes([flags|8])+data[1:offset]+wallpaper_color_transform()+data[end:]

def build_ultra_main(source,path,material='ultraSilver'):
    """Replace only the existing wallpaper child; native navigation/mist stay."""
    from loading_frame52 import DEFINITIONS
    m=Movie.read(path);strip_animation(m);remove=set()
    for code,data in m.tags:
        if code==77 and data.startswith(MAIN_MARKER):
            remove.update(map(int,re.search(br'definitions="([0-9,]+)"',data)[1].split(b',')))
    original=[(code,data) for code,data in m.tags if not(code==77 and data.startswith(MAIN_MARKER))
              and not(code in DEFINITIONS and int.from_bytes(data[:2],'little') in remove)]
    a=build_movies.Art();a.next=max(int.from_bytes(data[:2],'little') for code,data in original if code in DEFINITIONS)
    picture=a.picture_contain((0,1280,0,720),str(source))
    if material!='ultraSilver':
        inner=picture;picture=a.id()
        a.defs.append(tag(39,struct.pack('<HH',picture,1)+tag(26,with_wallpaper_presentation(
            b'\x06'+struct.pack('<HH',1,inner)+matrix(),authored_lighting=False))+tag(1)+tag(0)))
    result=[];found=False
    for code,data in original:
        if code==39 and int.from_bytes(data[:2],'little')==800:
            children=list(tags(data[4:]));at=next(i for i,(c,d) in enumerate(children) if c==26 and d[0]&2)
            c,d=children[at]
            # Retain the original uniform stage mapping and both ambient mist
            # timelines. The new artwork contains its own approved darkness
            # and narrow sunlight, so remove the old display multiplier from
            # only this wallpaper child and present its authored lighting.
            replacement=d[:3]+struct.pack('<H',picture)+d[5:]
            children[at]=(c,with_wallpaper_presentation(replacement,authored_lighting=True))
            result.extend(tags(b''.join(a.defs)))
            data=data[:4]+b''.join(tag(c,d) for c,d in children);found=True
        if code==0:
            ids=[int.from_bytes(d[:2],'little') for c,d in tags(b''.join(a.defs)) if c in DEFINITIONS]
            result.append((77,MAIN_MARKER+','.join(map(str,ids)).encode()+b'"/>\0'))
        result.append((code,data))
    assert found,'Missing main wallpaper sprite800'
    m.tags=result
    gain=1 if material=='ultraSilver' else round(STANDARD_WALLPAPER_BRIGHTNESS*256)/256
    animation=animate_main(m,gain,material)
    m.write(path)
    return {'file':str(path.relative_to(ROOT)),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),
            'native_controls_unchanged':True,'original_mist_timelines_unchanged':True,
            'bitmap_pixels_modified':False,'fit':'contain',
            'presentation':'neutral Ultra texture plus separate canopy lighting',
            'rgb_multiplier':1,'alpha_multiplier':1,'frame_light_animation':animation}

def build(source,output,*,authored_lighting=False):
    a=build_movies.Art()
    picture=a.picture_contain((0,1280,0,720),str(source))
    # Standard editions copy the accepted main-menu presentation. The new
    # Ultra artwork keeps its authored lighting with an identity placement.
    # Neither policy rewrites source pixels or changes the native model pass.
    placement=tag(26,with_wallpaper_presentation(
        b'\x06'+struct.pack('<HH',1,picture)+matrix(),authored_lighting=authored_lighting))
    movie=Movie(8,rect([0,25600,0,14400])+struct.pack('<HH',30*256,1),
          list(tags(b''.join(a.defs)+placement+tag(1)+tag(0))))
    material='ultraSilver' if authored_lighting else ('crimson' if 'crimson' in source.name else 'silver')
    animation=animate_loading(movie,1 if authored_lighting else round(STANDARD_WALLPAPER_BRIGHTNESS*256)/256,material)
    movie.write(output)
    from PIL import Image
    with Image.open(source) as image: dimensions=image.size
    return {'asset':source.name,'bitmap_dimensions':dimensions,
            'asset_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),
            'swf_sha256':hashlib.sha256(output.read_bytes()).hexdigest(),
            'fit':'contain','bitmap_pixels_modified':False,
            'presentation':'neutral Ultra texture plus separate canopy lighting' if authored_lighting else 'existing standard main menu',
            'rgb_multiplier':1 if authored_lighting else round(STANDARD_WALLPAPER_BRIGHTNESS*256)/256,
            'alpha_multiplier':1,'native_4k':dimensions==(3840,2160),
            'render_order':'wallpaper, frame light, existing MistMenu model, LoadingMenu foreground UI',
            'frame_light_animation':animation}

def main():
    reports={}
    for material,base,asset in [('Crimson',ROOT/'runtime/30-Loading-Menu','ouroboros_loading_main_crimson_r7.png'),
                          ('Silver',ROOT/'installer/options/material-crimson-silver',ASSET),
                          ('Ultra Silver',ROOT/'installer/options/material-ultra-silver',ULTRA_ASSET)]:
        if material=='Ultra Silver' and not base.exists():continue
        source=ROOT/'authoring/approved-art-source'/asset
        output=base/'Interface/Ouroboros/loading_backdrop_r7.swf';output.parent.mkdir(parents=True,exist_ok=True)
        reports[material]=build(source,output,authored_lighting=material=='Ultra Silver')
        if material=='Ultra Silver':reports[material]['main']=build_ultra_main(source,base/'Interface/startmenu.swf')
        else:
            main_path=(ROOT/'runtime/20-Main-Menu/Interface/startmenu.swf' if material=='Crimson' else base/'Interface/startmenu.swf')
            movie=Movie.read(main_path)
            reports[material]['main_frame_light_animation']=animate_main(movie,round(STANDARD_WALLPAPER_BRIGHTNESS*256)/256,'crimson' if material=='Crimson' else 'silver')
            movie.write(main_path)
    folder=ROOT/'docs/qa-r7-loading';folder.mkdir(parents=True,exist_ok=True)
    (folder/'backdrop-build.json').write_text(json.dumps(reports,indent=2)+'\n')
    print(json.dumps(reports,indent=2))

if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
