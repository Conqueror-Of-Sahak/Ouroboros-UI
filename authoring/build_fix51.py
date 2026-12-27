"""Compile centered quest titles, matched journal emblems and brighter selections."""
from pathlib import Path
import argparse, json, subprocess, zlib
import build_movies, selection_frame, restore_quest_knotwork
from build_preview import as_svg
from refresh_preview_runtime import EMBEDDED, copy_asset
from swf import Movie, place, tags

ROOT=Path(__file__).resolve().parents[1]

def compile_movie(mtasc,std,target,main,header=False):
    command=[str(mtasc),'-cp',str(std),'-cp',str(std.parent/'std8'),
             '-cp',str(ROOT/'authoring/theme'),'-swf',str(target)]
    if header:command+=['-header','1280:720:30']
    else:
        raw=target.read_bytes()
        if raw[:3]==b'CWS':target.write_bytes(b'FWS'+raw[3:8]+zlib.decompress(raw[8:]))
    subprocess.run(command+['-version','8','-main',str(ROOT/'authoring/theme'/main)],check=True)
    Movie.read(target).write(target)

def main(mtasc,std):
    report={'source_fix':51,'selection_rgb_gain':4,'quest_title_alignment':'center',
            'native_windows_built':False,'skyrim_executed':False,'materials':{}}
    out=ROOT/'docs/qa-fix51';out.mkdir(exist_ok=True)
    for material in ('Crimson','Silver'):
        base=ROOT/('installer/options/material-crimson-silver' if material=='Silver' else 'runtime/15-Ouroboros-Menu-Theme')
        art=base/'SKSE/Plugins/GridInventory_ink' if material=='Silver' else ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
        build_movies.ART=art;dest=base/'Interface/Ouroboros'
        compile_movie(mtasc,std,dest/'ouroboros_theme.swf','OuroborosTheme.as',True)
        a=build_movies.Art();selection_frame.selector_movie(a).write(dest/'selection_plate.swf')
        compile_movie(mtasc,std,dest/'selection_plate.swf','OuroborosSelection.as')
        (dest/'dialogue_selection.swf').write_bytes((dest/'selection_plate.swf').read_bytes())
        from build_quest_backing_r24 import build_heading
        build_heading(dest,mtasc,std)
        restore_quest_knotwork.OUT=dest;restore_quest_knotwork.VARIANT=material.lower()
        report['materials'][material]=restore_quest_knotwork.main()
        gallery=json.loads((ROOT/'authoring/quest_emblems.json').read_text())
        preview=ROOT/f'PC-Preview/Ouroboros_{material}_Fix42_PC_Preview.html'
        text=preview.read_text();match=EMBEDDED.search(text);data=json.loads(match[2]);assets=ROOT/'PC-Preview/preview-assets'
        for q in gallery:data['assets']['quest_'+q['label']+'.svg']=copy_asset(q['svg'].encode(),'.svg',assets)
        for name,w,h in [('fix47_quest_frame.svg',550,100),('fix26_quest_gallery.svg',599,100)]:
            a=build_movies.Art();data['assets'][name]=copy_asset(as_svg(a,w,h,selection_frame.frame(a,(0,w,0,h))).encode(),'.svg',assets)
        data['previewBuild'].update(source_fix=51,quest_title_alignment='center',selection_rgb_gain=4,quest_emblem_finish='subdued carved metal; original eleven category contours; book border')
        packed=json.dumps(data,separators=(',',':')).replace('</','<\\/')
        text=text[:match.start(2)]+packed+text[match.end(2):]
        if 'src="fix51-quests.js"' not in text:text=text.replace('</body>','<script src="fix51-quests.js"></script></body>')
        preview.write_text(text.replace('FIX 50 PC','FIX 51 PC').replace('Fix 50','Fix 51'))
        print(material+' quest and selection assets compiled.',flush=True)
    (out/'compile.json').write_text(json.dumps(report,indent=2)+'\n')

if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
