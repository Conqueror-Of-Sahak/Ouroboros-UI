"""Render a UI composition from the unchanged leather and hooked frame masters."""
from pathlib import Path
import json,subprocess,tempfile,os
from PIL import Image
import build_movies
from build_preview import as_svg
from build_loading_backdrop_r7 import build as loading,build_ultra_main
from frame_system_r25 import ROOT,frame

NAME='ouroboros_hooked_backdrop_r25.png'
SOURCES={'Crimson':'ouroboros_loading_main_crimson_r7.png',
         'Silver':'ouroboros_loading_main_nologo_r7.png',
         'Ultra_Silver':'ouroboros_loading_main_ultra-silver_r7.png'}
def build(edition,artdir,base):
    source=ROOT/'authoring/approved-art-source'/SOURCES[edition]
    with Image.open(source) as im:w,h=im.size
    # Exclude the old 40-stage-pixel perimeter. Cover-fitting only the leather
    # retains its aspect, grain and material; the new frame is sampled uniformly.
    inset=44*w/1280;sw,sh=w-2*inset,h-2*inset
    scale=max(w/sw,h/sh);cw,ch=w/scale,h/scale
    crop=((w-cw)/2,(w+cw)/2,(h-ch)/2,(h+ch)/2)
    a=build_movies.Art();ids=[a.picture((0,w,0,h),str(source),crop)]
    ids+=frame(a,(0,w,0,h),cap=64.8*w/1280)
    svg=ROOT/f'authoring/frame-art-r25/{edition}-backdrop.svg'
    drawing=as_svg(a,w,h,ids)
    drawing=drawing.replace('xmlns="http://www.w3.org/2000/svg"','xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"',1).replace(' href=',' xlink:href=')
    svg.write_text(drawing)
    output=artdir/NAME
    with tempfile.TemporaryDirectory() as temp:
        rendered_path=Path(temp)/'backdrop.png'
        subprocess.run(['inkscape',str(svg),'--export-type=png','--export-filename='+str(rendered_path),
                        '--export-width='+str(w),'--export-height='+str(h)],check=True,capture_output=True)
        with Image.open(rendered_path) as rendered:
            assert rendered.size==(w,h) and rendered.convert('RGBA').getextrema()[3]==(255,255),'Wallpaper render is incomplete'
        import shutil
        pending=output.with_suffix('.png.writing');shutil.copyfile(rendered_path,pending);os.replace(pending,output)
    main=(ROOT/'runtime/20-Main-Menu' if edition=='Crimson' else ROOT/base)/'Interface/startmenu.swf'
    load=(ROOT/'runtime/30-Loading-Menu' if edition=='Crimson' else ROOT/base)/'Interface/Ouroboros/loading_backdrop_r7.swf'
    material={'Crimson':'crimson','Silver':'silver','Ultra_Silver':'ultraSilver'}[edition]
    # The loading builder uses the filename to select a standard material.
    from swf import Movie
    from loading_sunlight_r11 import animate_loading
    from mainmenu_art60 import STANDARD_WALLPAPER_BRIGHTNESS
    loading(output,load,authored_lighting=edition=='Ultra_Silver')
    if edition=='Crimson':
        movie=Movie.read(load);animate_loading(movie,round(STANDARD_WALLPAPER_BRIGHTNESS*256)/256,material);movie.write(load)
    build_ultra_main(output,main,material)
    return output,[main,load]
