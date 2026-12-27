"""Verify shipped R7 SWF bytes, image pixels, safe insets and preserved models."""
from pathlib import Path
import argparse,hashlib,json,sys,zlib
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from swf import Movie,tags,read_rect,read_matrix
from startmenu_layout import placement
from validate_loading_lake import check as check_foreground
from check_loading_presentation_r9 import (assert_presentation_parity,without_colour_transform,
    without_frame_animation,assert_same_movie_content)

def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def definitions(movie):return {int.from_bytes(d[:2],'little'):(c,d) for c,d in movie.tags if c in (2,22,32,36,37,39,83)}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--baseline',type=Path)
    p.add_argument('--report',type=Path);args=p.parse_args()
    reports={}
    for material,base,asset in [('Crimson',ROOT/'runtime/30-Loading-Menu','ouroboros_loading_main_crimson_r7.png'),
        ('Silver',ROOT/'installer/options/material-crimson-silver','ouroboros_loading_main_nologo_r7.png'),
        ('Ultra Silver',ROOT/'installer/options/material-ultra-silver','ouroboros_loading_main_ultra-silver_sunlight_r9.png')]:
        source=ROOT/'authoring/approved-art-source'/asset
        background=Movie.read(base/'Interface/Ouroboros/loading_backdrop_r7.swf')
        original_background,_=without_frame_animation(background)
        bitmaps=[d for c,d in original_background.tags if c==36];assert len(bitmaps)==1
        data=bitmaps[0];assert data[2]==5
        w,h=int.from_bytes(data[3:5],'little'),int.from_bytes(data[5:7],'little')
        with Image.open(source) as image:
            assert image.size==(w,h)
            rgba=np.array(image.convert('RGBA'),dtype=np.uint16)
        expected=np.empty_like(rgba,dtype=np.uint8);expected[:,:,0]=rgba[:,:,3]
        expected[:,:,1:]=(rgba[:,:,:3]*rgba[:,:,3:4]+127)//255
        assert zlib.decompress(data[7:])==expected.tobytes(),(material,'Image was altered during embedding')
        shapes=[d for c,d in original_background.tags if c==32];assert len(shapes)==1
        bounds,n=read_rect(shapes[0][2:]);offset=2+n
        assert shapes[0][offset:offset+2]==b'\x01\x41'
        transform,_=read_matrix(shapes[0][offset+4:]);assert transform[0]==transform[3] and transform[1]==transform[2]==0
        assert 0<=bounds[0]<bounds[1]<=25600 and 0<=bounds[2]<bounds[3]<=14400
        placements=[d for c,d in original_background.tags if c==26]
        assert len(placements)==1 and placements[0][0] in (6,14),'Unexpected loading placement/filter'
        main_path=(ROOT/'runtime/20-Main-Menu/Interface/startmenu.swf' if material=='Crimson'
                   else base/'Interface/startmenu.swf')
        presentation=assert_presentation_parity(Movie.read(main_path),background,material)
        foreground=base/'Interface/loadingmenu.swf';native=Movie.read(foreground);defs=definitions(native)
        assert not any(c in (4,26,70) for c,d in tags(defs[1001][1][4:])),'Stitched full-screen frame remains'
        for panel in (165,162,1217,1219,1221):assert any(c==26 for c,d in tags(defs[panel][1][4:])),('Removed panel',panel)
        def at(depth):return next(placement(c,d)[3] for c,d in tags(defs[179][1][4:]) if placement(c,d) and placement(c,d)[0]==depth and placement(c,d)[1] is not None)
        assert at(11)==[1,0,0,1,16400,5520]
        assert at(15)[4:]==[27200,7600] and abs(at(15)[0]-.54)<1/65536 and at(15)[0]==at(15)[3]
        assert at(16)==[.5,0,0,.5,23160,12560]
        foreground_report=check_foreground(foreground)
        reports[material]={'native_bitmap_dimensions':[w,h],'bitmap_pixels_equal_to_source':True,
            'one_uniformly_contained_bitmap':True,'bitmap_pixels_modified':False,
            'presentation_matches_main_menu':presentation['presentation_matches_main_menu'],
            'display_rgba_multipliers':presentation['rgba_multipliers'],
            'old_full_screen_slice_frame_removed':True,'other_loading_frames_retained':5,
            'tip_and_text_shift_left':28,'indicator_shift_inward':36,
            'indicator_scale':.5,'native_actions_preserved':foreground_report['native_actions_preserved']}
    if args.baseline:
        unchanged=['runtime/20-Main-Menu/Interface/startmenu.swf',
                   'installer/options/material-crimson-silver/Interface/startmenu.swf',
                   'native/GridInventory/src/game/OuroborosLoadingScale.h']
        for name in unchanged:
            if name.endswith('.swf'):
                original,_=without_frame_animation(Movie.read(ROOT/name))
                assert_same_movie_content(Movie.read(args.baseline/name),original,('Unexpected original main content change',name))
            else:assert digest(ROOT/name)==digest(args.baseline/name),('Unexpected change',name)
        reports['baseline']={'original_standard_main_content_and_model_transform_source_preserved':unchanged}
    ultra,_=without_frame_animation(Movie.read(ROOT/'installer/options/material-ultra-silver/Interface/startmenu.swf'))
    silver,_=without_frame_animation(Movie.read(ROOT/'installer/options/material-crimson-silver/Interface/startmenu.swf'))
    u,s=definitions(ultra),definitions(silver)
    uc,sc=list(tags(u[800][1][4:])),list(tags(s[800][1][4:]))
    assert len(uc)==len(sc)
    changed=[i for i,(a,b) in enumerate(zip(uc,sc)) if a!=b];assert len(changed)==1
    pos=changed[0];a,b=without_colour_transform(uc[pos][1]),without_colour_transform(sc[pos][1])
    assert a[:3]==b[:3] and a[5:]==b[5:],'Ultra changed more than wallpaper child'
    reports['Ultra Silver']['main_wallpaper_geometry_and_mist_match_standard']=True
    reports['windows_dll_built']=False;reports['skyrim_render_tested']=False
    if args.report:
        args.report.parent.mkdir(parents=True,exist_ok=True)
        args.report.write_text(json.dumps(reports,indent=2)+'\n')
    print(json.dumps(reports,indent=2))
if __name__=='__main__':main()
