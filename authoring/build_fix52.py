"""Build fitted (uncropped corners, repeating edges) runtime art for both materials.

The source PNGs remain byte-for-byte unchanged. These are passive replacement
SWFs used by the existing theme loader, not replacement native controls.
"""
from pathlib import Path
import argparse,json,struct
import build_movies,build_theme,selection_frame,restore_quest_knotwork,loading_frame52
from build_fix51 import compile_movie
from swf import Movie,tag,tags,place
from refresh_preview_runtime import EMBEDDED,copy_asset
from build_preview import as_svg
ROOT=Path(__file__).resolve().parents[1]

def library(art,kind,filled,w,h):
    sources={}
    if kind=='book':
        xs=[0,100,1011,1111];ys=[0,100,1316,1416]
        for row in range(3):
            for col in range(3):
                sources[f'Book{row}{col}']=('ouroboros_housing_surface_v035.png',(xs[col],xs[col+1],ys[row],ys[row+1]))
    elif kind=='housing':
        from frame_system_r25 import NAME,PARTS
        for name,(x,y,sw,sh) in PARTS.items():
            sources['Panel'+name]=(NAME,(x,x+sw,y,y+sh))
    elif kind=='quest':
        from quest_sides_r27 import NAME,PARTS
        for name,(x,y,sw,sh) in PARTS.items():
            sources['Quest'+name]=(NAME,(x,x+sw,y,y+sh))
    elif kind=='plaque':
        from control_frame_r27 import PARTS
        for name,(file,bounds) in PARTS.items():sources['Control'+name]=(file,bounds)
    elif kind=='level':
        u=[0,120,1927,2047];v=[0,120,362,482]
        for row in range(3):
            for col in range(3):
                if row==col==1:continue
                sources[f'Legacy{row}{col}']=('ouroboros_raster_equipment_source.png',(u[col],u[col+1],v[row],v[row+1]))
        sources['Vine']=('ouroboros_vine_rail.png',(0,814,0,52))
        sources['Leaf']=('ouroboros_grape_leaf_centre.png',(0,745,0,400))
        sources['Energy']=('hud-energy-liquid-v20.png',(0,1600,0,1600))
    elif kind=='leaf':sources['Leaf']=('ouroboros_grape_leaf_centre.png',(0,745,0,400))
    elif kind=='spine':sources['HousingSide']=('ouroboros_housing_side_v035.png',(0,126,0,351))
    else:sources['Vine']=('ouroboros_vine_rail.png',(0,814,0,52))
    if filled:sources['Surface']=('ouroboros_housing_surface_v035.png',(0,1111,0,1416))
    exports=[]
    for name,(file,src) in sources.items():
        x0,x1,y0,y1=src
        shape=art.picture((0,abs(x1-x0),0,abs(y1-y0)),file,src)
        cid=art.id();art.defs.append(art.sprite(cid,[shape]));exports.append((cid,name))
    art.defs.append(tag(56,struct.pack('<H',len(exports))+b''.join(struct.pack('<H',cid)+name.encode()+b'\0' for cid,name in exports)))
    return build_theme.movie(art,w,h,[])

ASSETS=[('meter','level',False,320,20),('journal_frame','housing',False,1232,664),('journal_panel','housing',True,1232,664),
 ('journal_well','housing',False,720,480),('dialogue_choices','housing',True,360,200),
 ('message_panel','housing',True,480,300),('dialogue_exit','plaque',True,160,36),
 ('prompt_plate','plaque',True,180,36),('ornate_rail_h','hrail',False,400,20),
 ('ornate_rail_v','vrail',False,20,400),('ornate_rail_tile','hrail',False,96,18),
 ('ornate_rail_centre','leaf',False,30,16),('scroll_track','spine',False,12,16.7),
 ('scroll_thumb','spine',False,18,25.05)]

def main(mtasc,std):
    report={'source_fix':52,'quest_book_border_rgb_gain':1.4,'materials':{},'native_windows_built':False,'skyrim_executed':False}
    for material in ('Crimson','Silver'):
        base=ROOT/('installer/options/material-crimson-silver' if material=='Silver' else 'runtime/15-Ouroboros-Menu-Theme')
        build_movies.ART=base/'SKSE/Plugins/GridInventory_ink' if material=='Silver' else ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
        dest=base/'Interface/Ouroboros';build_theme.OUT=dest
        compile_movie(mtasc,std,dest/'ouroboros_theme.swf','OuroborosTheme.as',True)
        for name,kind,filled,w,h in ASSETS:
            cls='OuroborosFit52'+kind.capitalize()+('Filled' if filled else '')
            wrapper=ROOT/'authoring/theme'/f'{cls}.as'
            wrapper.write_text(f'// Passive fitted artwork entry point.\nclass {cls} {{\n    static function main(mc:MovieClip):Void {{\n        mc.__fit52=new OuroborosFittedArt(mc,"{kind}",{str(filled).lower()});\n    }}\n}}\n')
            a=build_movies.Art();library(a,kind,filled,w,h).write(dest/(name+'.swf'))
            compile_movie(mtasc,std,dest/(name+'.swf'),wrapper.name)
        a=build_movies.Art();selection_frame.selector_movie(a).write(dest/'quest_tracker_heading.swf')
        compile_movie(mtasc,std,dest/'quest_tracker_heading.swf','OuroborosQuestHeading.as')
        m=Movie.read(dest/'quest_tracker_heading.swf');offset=len(a.defs);bg=a.carved((0,324,0,32))
        at=next(i for i,(c,_) in enumerate(m.tags) if c==1)
        m.tags[at:at]=list(tags(b''.join(a.defs[offset:])))+[t for j,cid in enumerate(bg) for t in tags(place(cid,j+1))]
        m.write(dest/'quest_tracker_heading.swf')
        restore_quest_knotwork.OUT=dest;restore_quest_knotwork.VARIANT=material.lower()
        report['materials'][material]=restore_quest_knotwork.main()
        loading=base/'Interface/loadingmenu.swf' if material=='Silver' else ROOT/'runtime/30-Loading-Menu/Interface/loadingmenu.swf'
        report['materials'][material]['loading_frame']=loading_frame52.build(loading)
        html=ROOT/f'PC-Preview/Ouroboros_{material}_Fix42_PC_Preview.html'
        text=html.read_text();match=EMBEDDED.search(text);data=json.loads(match[2]);assets=ROOT/'PC-Preview/preview-assets'
        # Exact originals, not a generated/raster-rescaled interpretation.
        for name in ('ouroboros_housing_cap_top_v035.png','ouroboros_housing_cap_bottom_v035.png','ouroboros_housing_side_v035.png','ouroboros_housing_rail_v035.png','ouroboros_tab_plate_v024.png','ouroboros_housing_arch.png','ouroboros_raster_equipment_source.png','ouroboros_grape_leaf_centre.png','ouroboros_vine_rail.png'):
            path=build_movies.ART/name
            data['assets'][name]=copy_asset(path.read_bytes(),'.png',assets)
        data['previewBuild'].update(source_fix=52,quest_book_border_rgb_gain=1.4,fitted_frames=True,journal_right_quest_frame=False,stats_left_frame_count=1)
        packed=json.dumps(data,separators=(',',':')).replace('</','<\\/')
        text=text[:match.start(2)]+packed+text[match.end(2):]
        if 'src="fitted-art52.js"' not in text:text=text.replace('<script src="fix42-preview.js"','<script src="fitted-art52.js"></script><script src="fix42-preview.js"')
        if 'src="fix52-layout.js"' not in text:text=text.replace('</body>','<script src="fix52-layout.js"></script></body>')
        html.write_text(text.replace('FIX 51 PC','FIX 52 PC').replace('Fix 51','Fix 52'))
        print(material+': fitted runtime assets compiled',flush=True)
    out=ROOT/'docs/qa-fix52';out.mkdir(exist_ok=True)
    (out/'compile.json').write_text(json.dumps(report,indent=2)+'\n')

if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
