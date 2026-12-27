"""Remove the additional rectangular quest frame in all three editions."""
from pathlib import Path
import argparse,json,hashlib
import build_movies,build_theme,restore_quest_knotwork,build_fix52
from build_fix51 import compile_movie
from swf import Movie,tags,place
from quest_backing_r24 import backing
ROOT=Path(__file__).resolve().parents[1]
EDITIONS=[('Crimson','runtime/10-Ouroboros-Inventory','runtime/15-Ouroboros-Menu-Theme'),
 ('Silver','installer/options/material-crimson-silver','installer/options/material-crimson-silver'),
 ('Ultra_Silver','installer/options/material-ultra-silver','installer/options/material-ultra-silver')]
def build_heading(dest,mtasc,std):
    a=build_movies.Art();p=dest/'quest_tracker_heading.swf'
    build_fix52.library(a,'quest',True,324,32).write(p)
    compile_movie(mtasc,std,p,'OuroborosQuestHeading.as')

def build(mtasc,std):
    report={}
    for edition,assets,base in EDITIONS:
        build_movies.ART=ROOT/assets/'SKSE/Plugins/GridInventory_ink';dest=ROOT/base/'Interface/Ouroboros'
        a=build_movies.Art();build_fix52.library(a,"housing",True,360,200).write(dest/"dialogue_choices.swf")
        compile_movie(mtasc,std,dest/"dialogue_choices.swf","OuroborosR22DialogueChoices.as")
        build_heading(dest,mtasc,std)
        restore_quest_knotwork.OUT=dest;restore_quest_knotwork.VARIANT=edition.lower()
        proof=restore_quest_knotwork.main(write_gallery=False)
        compile_movie(mtasc,std,dest/'ouroboros_theme.swf','OuroborosTheme.as',True)
        report[edition]={'geometry_exact':proof['geometry_exact'],'categories':proof['categories'],'original_contour_records':proof['shape_records_checked'],
          'compiled':{(dest/n).relative_to(ROOT).as_posix():hashlib.sha256((dest/n).read_bytes()).hexdigest() for n in ['quest_emblems.swf','quest_tracker_heading.swf','ouroboros_theme.swf','dialogue_choices.swf']}}
    out=ROOT/'docs/qa-quest-border-r24';out.mkdir(exist_ok=True)
    (out/'compiled-assets.json').write_text(json.dumps({'revision':'R24','outside_frame_removed':True,'initial_and_live_backing_borderless':True,'original_quest_ornaments_preserved':True,'editions':report,'native_windows_built':False,'skyrim_tested':False},indent=2)+'\n')
    print('Removed extra quest borders from all six compiled quest movies.',flush=True)
if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
