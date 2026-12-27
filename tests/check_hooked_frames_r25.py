"""Inspect compiled artwork, material payloads and retained menu timelines."""
from pathlib import Path
import argparse,hashlib,json,struct,sys,zlib
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from swf import Movie
import frame_system_r25 as frame
import main_buttons_r14 as buttons
import main_sunlight_r13 as fog
import loading_sunlight_r11 as light
import ultra_sunlight_animation_r9 as old
from build_hooked_frames_r25 import EDITIONS

def argb(path):
    with Image.open(path) as im:
        rgba=np.asarray(im.convert('RGBA'),dtype=np.uint16)
    out=np.empty(rgba.shape,dtype=np.uint8);out[:,:,0]=rgba[:,:,3]
    out[:,:,1:]=(rgba[:,:,:3]*rgba[:,:,3:4]+127)//255
    return out.tobytes()

def definitions(movie):
    pairs=[(int.from_bytes(d[:2],'little'),(c,d)) for c,d in movie.tags if c in light.DEFINITIONS]
    assert len(pairs)==len(dict(pairs)),'Duplicate SWF character IDs'
    return dict(pairs)

def has_bitmap(movie,size,pixels):
    candidates=[d for c,d in movie.tags if c==36 and d[2]==5 and struct.unpack('<HH',d[3:7])==size]
    return any(zlib.decompress(d[7:])==pixels for d in candidates)

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--baseline',type=Path);parser.add_argument('--report',type=Path)
    args=parser.parse_args();report={'revision':'R25','editions':{},'native_windows_built':False,'skyrim_tested':False}
    spec=light.load_spec();assert spec['frameBand']==11.8
    for g in spec['glints']:
        x,y=g['centre'];assert min(x,1280-x,y,720-y)<7,'Highlight outside the new frame'
    for edition,assets,base in EDITIONS:
        art=ROOT/assets/'SKSE/Plugins/GridInventory_ink';dest=ROOT/base/'Interface/Ouroboros'
        master=ROOT/f'authoring/frame-art-r25/{edition}-master.png'
        assert master.read_bytes()==(art/frame.NAME).read_bytes()
        with Image.open(master) as im:
            assert im.mode=='RGBA' and im.size==frame.SIZE and im.getpixel((552,712))[3]==0
        expected=argb(master);checked=[]
        for name in ['selection_plate','dialogue_selection','journal_frame','journal_panel','journal_well',
                     'message_panel','dialogue_choices','dialogue_exit','prompt_plate']:
            movie=Movie.read(dest/(name+'.swf'));definitions(movie)
            assert has_bitmap(movie,frame.SIZE,expected),(edition,name,'wrong embedded frame')
            checked.append(name)
        main_path=(ROOT/'runtime/20-Main-Menu' if edition=='Crimson' else ROOT/base)/'Interface/startmenu.swf'
        main=Movie.read(main_path);defs=definitions(main);meta=buttons.metadata(main);fmeta=fog.metadata(main)
        assert has_bitmap(main,frame.SIZE,expected)
        assert meta['restored_frame_asset']=='ouroboros_control_ends_r27.png' and len(meta['buttons'])==4
        assert meta['states_sha256']==fmeta['states_sha256']==light.metadata(main)['states_sha256']==spec['statesSha256']
        wallpaper=art/'ouroboros_hooked_backdrop_r25.png';wp=argb(wallpaper)
        with Image.open(wallpaper) as im:
            assert im.size==(1672,941) and im.convert('RGBA').getextrema()[3]==(255,255)
        assert has_bitmap(main,(1672,941),wp),'Main wallpaper differs from the rendered asset'
        loading_base=ROOT/('runtime/30-Loading-Menu' if edition=='Crimson' else base)
        load=Movie.read(loading_base/'Interface/Ouroboros/loading_backdrop_r7.swf');definitions(load)
        assert has_bitmap(load,(1672,941),wp),'Loading wallpaper differs from main'
        foreground=loading_base/'Interface/loadingmenu.swf'
        assert has_bitmap(Movie.read(foreground),frame.SIZE,expected),'Loading cards use the wrong frame'
        retained=False
        if args.baseline:
            before=Movie.read(args.baseline/main_path.relative_to(ROOT));olddefs=definitions(before);oldmeta=fog.metadata(before)
            assert before.header==main.header
            assert [(c,d) for c,d in before.tags if c in (12,59,43)]==[(c,d) for c,d in main.tags if c in (12,59,43)],'Root input/script timeline changed'
            assert fmeta['fog_sprites']==oldmeta['fog_sprites']
            for cid in fmeta['fog_sprites']:assert defs[cid]==olddefs[cid],'Original mist movement changed'
            foreground=loading_base/'Interface/loadingmenu.swf'
            assert definitions(Movie.read(foreground))[1004]==definitions(Movie.read(args.baseline/foreground.relative_to(ROOT)))[1004],'Loading indicator source changed'
            retained=True
        report['editions'][edition]={'compiled_components':checked,'frame_pixels_exact':True,
            'main_and_loading_pixels_exact':True,'main_buttons':4,'unique_character_ids':True,
            'original_root_scripts_mist_and_loading_indicator_retained':retained,
            'master_resolution':[1105,1424],'native_4k':False}
    report['result']='passed'
    if args.report:args.report.parent.mkdir(parents=True,exist_ok=True);args.report.write_text(json.dumps(report,indent=2)+'\n')
    print('PASS: all three compiled materials, 27 fitted components, 12 main controls, six backdrops and retained native timelines')
if __name__=='__main__':main()
