"""Decode native R11 movies, including all indicator RGB/alpha frames."""
from pathlib import Path
import argparse,json,sys,hashlib
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from swf import Movie,tags,Bits,read_matrix
import loading_sunlight_r11 as light
import light_loading_indicator_r11 as indicator
import dynamic_sunlight_r10 as old
from check_dynamic_sunlight_r10 import placement,gradient

EDITIONS={
 'crimson':('runtime/30-Loading-Menu','runtime/20-Main-Menu/Interface/startmenu.swf'),
 'silver':('installer/options/material-crimson-silver','installer/options/material-crimson-silver/Interface/startmenu.swf'),
 'ultraSilver':('installer/options/material-ultra-silver','installer/options/material-ultra-silver/Interface/startmenu.swf')}

def colours(data):
    b=Bits(data);add=b.u(1);mult=b.u(1);n=b.u(4)
    assert mult and not add
    return [b.s(n) for _ in range(4)]

def main():
    p=argparse.ArgumentParser();p.add_argument('--baseline',type=Path);p.add_argument('--report',type=Path);args=p.parse_args()
    spec=light.load_spec();rows=light.state_rows(spec)
    assert spec['durationSeconds']==12 and spec['frameCount']==360 and spec['canopyLayerCount']==2
    assert 'sunStops' not in spec,'Straight-shaft gradient must be absent'
    assert len(spec['canopyFields'])==2
    assert json.loads((ROOT/'PC-Preview/loading-sunlight-spec-r11.js').read_text().split('window.OuroborosLoadingSunlightSpecR11=',1)[1].strip().removesuffix(';'))==spec
    report={'result':'passed','editions':{},'skyrimExecuted':False}
    for edition,(base,main_path) in EDITIONS.items():
        path=Path(base)/'Interface/Ouroboros/loading_backdrop_r7.swf';movie=Movie.read(ROOT/path);meta=light.metadata(movie)
        assert meta['states_sha256']==spec['statesSha256'] and meta['frame_count']==360
        defs={int.from_bytes(d[:2],'little'):(c,d) for c,d in movie.tags if c in light.DEFINITIONS}
        assert len(defs)==sum(c in light.DEFINITIONS for c,d in movie.tags)
        animations=[d for i,(c,d) in defs.items() if i in meta['definitions'] and c==39 and int.from_bytes(d[2:4],'little')==360]
        assert len(animations)==2
        for surface,data in zip(['leather','metal'],animations):
            state={};f=0
            for c,d in tags(data[4:]):
                if c==70:
                    item=placement(d);state.setdefault(item['depth'],{}).update(item)
                elif c==1:
                    row=rows[f];response=spec['materials'][edition][surface]
                    assert state[2]['matrix']==[1,0,0,1,0,0]
                    import base64,zlib
                    from swf import read_rect
                    for plane in range(2):
                        obj=state[3+plane];offset=plane*6
                        assert obj['matrix']==list(row[offset:offset+4])+[round(row[offset+4]*20),round(row[offset+5]*20)]
                        assert obj['blend']==3
                        shape=defs[obj['character']][1];_,n=read_rect(shape[2:]);at=2+n
                        assert shape[at:at+2]==b'\x01\x41'
                        bitmap_id=int.from_bytes(shape[at+2:at+4],'little');bitmap=defs[bitmap_id][1]
                        if f==0:
                            field=spec['canopyFields'][plane];raw=base64.b64decode(field['gray8']);ambient=response['ambient']**.5
                            expected=bytes(v for pixel in raw for v in [255,*([round(255*(ambient+(1-ambient)*pixel/255))]*3)])
                            assert zlib.decompress(bitmap[7:])==expected,'Native light field must match production preview pixels'
                    for i in range(len(spec['leaves'])):
                        offset=spec['leafOffset']+i*7;leaf=state[5+i]
                        assert leaf['matrix']==list(row[offset:offset+4])+[round(row[offset+4]*20),round(row[offset+5]*20)]
                        assert leaf['multiply'][3]==round(light.leaf_alpha(spec['materials'][edition],surface,row[offset+6])*256/255)
                    if surface=='metal':
                        for i,g in enumerate(spec['glints']):
                            item=state[5+len(spec['leaves'])+i]
                            assert item['blend']==8
                            assert item['multiply'][3]==round(round(row[spec['glintOffset']+i]*spec['materials'][edition]['glint'])*256/255)
                            kind,_,stops=gradient(defs[item['character']][1]);assert kind==0x12
                            assert stops==[(ratio,[242,247,255,round(v*255)]) for ratio,v in spec['glintStops']]
                    f+=1
            assert f==360
        again=Movie(movie.version,movie.header,list(movie.tags));light.animate_loading(again,meta['base_rgb'],edition)
        assert again.tags==movie.tags and again.header==movie.header
        foreground_path=Path(base)/'Interface/loadingmenu.swf';fore=Movie.read(ROOT/foreground_path);im=indicator.metadata(fore)
        assert im['states_sha256']==spec['statesSha256']
        defs={int.from_bytes(d[:2],'little'):(c,d) for c,d in fore.tags if c in light.DEFINITIONS}
        original=list(tags(defs[1004][1][4:]));clone=list(tags(defs[im['lit_symbol']][1][4:]))
        restored=[];f=0;frame_colours={};alpha={d:256 for d in spec['indicatorDepths']};mist_matrices={}
        for c,d in clone:
            if c==70:
                item=placement(d);depth=7+item['depth']-20
                assert depth in (7,8)
                assert item['matrix']==mist_matrices[depth],'Scattering must follow the original rising fog'
                gain=rows[f][spec['indicatorOffset']+spec['indicatorDepths'].index(depth)]
                scatter=max(0,min(1,(gain/2-.65)/1.15))*spec['fogScatterStrength']
                assert item['multiply'][3]==round(round(alpha[depth]/256*scatter*255)*256/255)
                assert item['multiply'][:3]==[round(spec['fogScatterBrightness']*256)]*3
                continue
            if c==26 and d[0]==9 and int.from_bytes(d[1:3],'little') in alpha:
                depth=int.from_bytes(d[1:3],'little');values=colours(d[3:]);j=spec['indicatorDepths'].index(depth)
                assert values==[round(rows[f][spec['indicatorOffset']+j]*256)]*3+[alpha[depth]]
                frame_colours[depth]=values
                continue
            if c==26:
                depth=int.from_bytes(d[1:3],'little');at=5 if d[0]&2 else 3
                if d[0]&4:
                    m,n=read_matrix(d[at:]);at+=n
                    if depth in (7,8):mist_matrices[depth]=m
                if d[0]&8 and depth in alpha:alpha[depth]=colours(d[at:])[3]
            if c==1:
                assert set(frame_colours)==set(spec['indicatorDepths']);frame_colours={};f+=1
            restored.append((c,d))
        assert f==360 and restored==original,'Original indicator movement/alpha/mask must survive exactly'
        repeat=Movie(fore.version,fore.header,list(fore.tags));indicator.apply(repeat);assert repeat.tags==fore.tags
        if args.baseline:
            old_back=Movie.read(args.baseline/path);old.strip_animation(old_back)
            stripped=Movie(movie.version,movie.header,list(movie.tags));light.strip_animation(stripped)
            assert stripped.header==old_back.header and stripped.tags==old_back.tags
            stripped=Movie(fore.version,fore.header,list(fore.tags));indicator.strip(stripped)
            baseline=Movie.read(args.baseline/foreground_path)
            assert stripped.header==baseline.header and stripped.tags==baseline.tags,'Unrelated foreground changed'
            assert (ROOT/main_path).read_bytes()==(args.baseline/main_path).read_bytes(),'Main menu changed'
        report['editions'][edition]={'two_irregular_canopy_projections':True,'loop_seconds':12,'frames_verified':360,'glistening_emitters':len(spec['glints']),
            'native_indicator_and_fog_lit':True,'original_motion_alpha_masks_and_textures_preserved':True,'idempotent_rebuild':True,
            'main_menu_unchanged':bool(args.baseline),'background_sha256':hashlib.sha256((ROOT/path).read_bytes()).hexdigest()}
    if args.report:args.report.parent.mkdir(parents=True,exist_ok=True);args.report.write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))

if __name__=='__main__':main()
