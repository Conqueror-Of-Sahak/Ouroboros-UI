"""Build reproducible Ouroboros font, menu-frame and live-meter assets.

Usage: python build_theme.py --mtasc /path/mtasc --std /path/mtasc/std
                            --swfmill /path/swfmill
The Windows build kit ships the already-compiled assets.
"""
from pathlib import Path
import argparse, struct, subprocess, tempfile, xml.etree.ElementTree as E
from swf import Movie, rect, tag, tags, place, matrix
from build_movies import Art, ROOT
from restore_quest_knotwork import main as build_quest_emblems
from build_menu_frame_svg import build as build_dialogue_frame
from housing_frame import interior

OUT=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'

def named(cid,depth,name,x=0,y=0):
 return tag(26,b'\x26'+struct.pack('<HH',depth,cid)+matrix(tx=x*20,ty=y*20)+name.encode()+b'\0')

def movie(a,w,h,children):
 return Movie(8,rect([0,w*20,0,h*20])+struct.pack('<HH',30*256,1),list(tags(b''.join(a.defs)+b''.join(children)+tag(1)+tag(0))))

def journal_surface(a,bounds,texture_height=None):
 # Same opaque base and untinted material as the Dialogue portrait panel.
 return a.carved(bounds,opaque=True)

def build_meter_asset():
 OUT.mkdir(parents=True,exist_ok=True)
 a=Art()
 # Fix23: journal carving around the unchanged 320x20 meter and 12px cavity.
 back=a.rect((7,313,4,16),(5,11,18,255))
 fill=a.id();fill_ids=a.level_fill((0,304,0,12))
 a.defs.extend([a.sprite(fill,fill_ids)])
 frame_ids=a.level_frame((0,320,0,20),(8,312,4,16))
 children=[place(back,1),named(fill,2,'Fill',8,4)]+[place(cid,i+3) for i,cid in enumerate(frame_ids)]
 movie(a,320,20,children).write(OUT/'meter.swf')

def build_scroll_assets():
 # A pair of the exact pause-menu side carvings makes an articulated spine.
 # The controller repeats these fixed-aspect tiles and clips the final tile;
 # it never stretches a long, narrow texture into the current thumb height.
 OUT.mkdir(parents=True,exist_ok=True)
 for name,w,h in [('scroll_track',12,16.7),('scroll_thumb',18,25.05)]:
  a=Art();tint=(160,160,160,255) if name=='scroll_track' else None
  ids=[a.picture((0,w/2,0,h),'ouroboros_housing_side_v035.png',(0,126,0,351),tint),
       a.picture((w/2,w,0,h),'ouroboros_housing_side_v035.png',(126,0,0,351),tint)]
  movie(a,w,h,[place(cid,i+1) for i,cid in enumerate(ids)]).write(OUT/(name+'.swf'))

def build_engraved_assets():
 OUT.mkdir(parents=True,exist_ok=True)
 # Three separate artwork clips let the existing runtime controller animate
 # the centre and letter mask without adding input handlers to native rows.
 from bake_fix35_buttons import LABELS
 for key in LABELS:
  from control_frame_r27 import frame
  a=Art();children=[place(cid,i+1) for i,cid in enumerate(a.carved((75,725,20,180),book_border=False))]
  for depth,(part,suffix) in enumerate([('Idle',''),('Pressed','_hover'),('Glow','_glow')],2):
   # Preserve the original lettering; exclude the old, unrelated plate rails.
   label_scale=.80 if key=='general_stats' else .86
   dst=(400+(55-400)*label_scale,400+(745-400)*label_scale,100+(34-100)*label_scale,100+(166-100)*label_scale)
   ids=[a.picture(dst,f'ouroboros_label_{key}{suffix}_v035.png',(55,745,34,166))]
   cid=a.id();a.defs.append(a.sprite(cid,ids))
   children.append(named(cid,depth,part))
  # One separately controlled frame. Focus never draws another perimeter.
  cid=a.id();a.defs.append(a.sprite(cid,frame(a,(0,800,0,200),200*118/284)))
  children.append(named(cid,5,'Frame'))
  # Keep first render clean before the owner applies state. Action alpha is
  # local to the newly authored decorative movie, not a native control.
  def push(s):
   raw=b'\0'+s.encode()+b'\0';return b'\x96'+struct.pack('<H',len(raw))+raw
  init=b''
  for part in ('Pressed','Glow'):
   init+=push(part)+b'\x1c'+push('_alpha')+b'\x96\x05\x00\x07\0\0\0\0\x4f'
  children.append(tag(12,init+b'\0'))
  movie(a,800,200,children).write(OUT/f'engraved_{key}.swf')

def build_assets():
 OUT.mkdir(parents=True,exist_ok=True)
 build_engraved_assets()
 for name,full in [('journal_panel',True),('journal_frame',False)]:
  a=Art()
  # Fix44: Dialogue material on an opaque base, without world bleed-through.
  # Foreground frames are separate opaque artwork.
  ids=a.carved(interior((0,1232,0,664),19),opaque=True) if full else []
  ids+=a.frame((0,1232,0,664),19)
  # Fix26: Art.frame supplies the connected header and its single clasp.
  movie(a,1232,664,[place(cid,i+1) for i,cid in enumerate(ids)]).write(OUT/(name+'.swf'))
 # The verified SkyUI footer separator sits at stage y=638. Cover that
 # bare white stroke, then join the same carved rail to the outer side frames.
 a=Art();ids=[a.rect((51,1229,6,12),(9,9,11,255))]
 _,iw,ih=a.bitmap('ouroboros_vine_rail.png');step=9*iw/ih;x=38
 while x<1242-.001:
  end=min(1242,x+step)
  ids.append(a.picture((x,end,4.5,13.5),'ouroboros_vine_rail.png',(0,iw*(end-x)/step,0,ih)))
  x=end
 ids.append(a.picture((632.5,647.5,5,13),'ouroboros_grape_leaf_centre.png'))
 movie(a,1280,18,[place(cid,i+1) for i,cid in enumerate(ids)]).write(OUT/'journal_footer.swf')
 a=Art();ids=a.carved((0,1178,0,648),opaque=True)
 movie(a,1178,648,[place(cid,i+1) for i,cid in enumerate(ids)]).write(OUT/'journal_surface.swf')
 # Native subpanels keep their own bounds. This is transparent in the middle.
 a=Art();ids=a.frame((0,720,0,480),19)
 movie(a,720,480,[place(cid,i+1) for i,cid in enumerate(ids)]).write(OUT/'journal_well.swf')
 build_meter_asset()
 # Ouroboros's supplied leather and metalwork, matching the attached portrait.
 # No native dialogue SWF is replaced; the controller attaches these skins to
 # the live topic list and keeps all game/mod-added entries and input events.
 for name,w,h in [('dialogue_choices',360,200),('message_panel',480,300)]:
  # Match the journal's engraving density; crop short panels instead of
  # crushing the full tall artwork into their shallow text wells.
  a=Art();ids=journal_surface(a,interior((0,w,0,h),min(19,h/5)),636)+a.frame((0,w,0,h),min(19,h/5))
  movie(a,w,h,[place(cid,i+1) for i,cid in enumerate(ids)]).write(OUT/(name+'.swf'))
 for name,w,h in [('dialogue_selection',324,32),('dialogue_exit',160,36),('selection_plate',324,32),('prompt_plate',180,36)]:
  a=Art();ids=a.plaque((0,w,0,h))
  movie(a,w,h,[place(cid,i+1) for i,cid in enumerate(ids)]).write(OUT/(name+'.swf'))
 build_scroll_assets()
 for name,w,h,vertical in [('ornate_rail_h',400,20,False),('ornate_rail_v',20,400,True)]:
  a=Art();ids=a.rail((0,w,0,h),vertical)
  movie(a,w,h,[place(cid,i+1) for i,cid in enumerate(ids)]).write(OUT/(name+'.swf'))
 # Connected journal rails repeat a fixed-density section rather than
 # stretching a whole 400px divider across a wide menu. The central carving
 # is a separate piece, so its proportions remain unchanged.
 for name,w,h,source in [('ornate_rail_tile',96,18,'ouroboros_vine_rail.png'),
                         ('ornate_rail_centre',30,16,'ouroboros_grape_leaf_centre.png')]:
  a=Art();ids=[a.rect((0,w,0,h),(0,0,0,0))]
  if name=='ornate_rail_tile':
   # Narrow carving inside the original 96x18 attachment box.
   _,iw,ih=a.bitmap(source);step=(h*.5)*iw/ih;x=0
   while x<w-.001:
    end=min(w,x+step)
    ids.append(a.picture((x,end,h*.25,h*.75),source,(0,iw*(end-x)/step,0,ih)))
    x=end
  else:ids.append(a.picture((w*.25,w*.75,h*.25,h*.75),source))
  movie(a,w,h,[place(cid,i+1) for i,cid in enumerate(ids)]).write(OUT/(name+'.swf'))
 build_dialogue_frame()

def build_fonts(swfmill=None):
 from embed_ironbound_font import build
 return build(OUT/'fonts_ouroboros.swf')

def main():
 p=argparse.ArgumentParser();p.add_argument('--mtasc',required=True);p.add_argument('--std',required=True);p.add_argument('--swfmill',required=True);args=p.parse_args()
 build_assets();build_quest_emblems();build_fonts(args.swfmill)
 subprocess.run([args.mtasc,'-cp',args.std,'-cp',str(Path(args.std).parent/'std8'),'-cp',str(ROOT/'authoring/theme'),'-swf',str(OUT/'ouroboros_theme.swf'),'-header','1280:720:30','-version','8','-main',str(ROOT/'authoring/theme/OuroborosTheme.as')],check=True)
 print('Built Ouroboros fonts, dialogue choices/Exit, journal/MCM panels, live meter and menu controller.')
if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
