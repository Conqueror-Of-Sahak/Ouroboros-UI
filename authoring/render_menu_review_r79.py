"""Labelled source-layout evidence, using shipping tab/frame/book painters.
Text is representative sample content, not a save. No browser/game is invoked.
"""
from pathlib import Path
from hashlib import sha256
import json,subprocess,tempfile,xml.etree.ElementTree as ET
from render_static_tooltips_r79 import Canvas
from render_static_inventory_r79 import inventory_fit
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/qa-r79-ui-fixes'
shared=json.loads((ROOT/'authoring/shared-menu-layout-r79.json').read_text())
sources=['authoring/record_menu_review_r79.cjs','authoring/render_menu_review_r79.py','authoring/theme/OuroborosBookSpread79.as','authoring/theme/OuroborosConceptWorld62.as','authoring/theme/OuroborosConceptSystem62.as','authoring/shared-menu-layout-r79.json','authoring/approved-inventory-layout-r79.json','PC-Preview/concept-inventory-r62.js','PC-Preview/nordic-frame-r71.js','PC-Preview/concept-system-r62.js','PC-Preview/concept-world-r62.js','PC-Preview/concept-world-r62.css']
hashes={s:sha256((ROOT/s).read_bytes()).hexdigest() for s in sources}
r=subprocess.run(['node',str(ROOT/'authoring/record_menu_review_r79.cjs')],capture_output=True,text=True);assert r.returncode==0,r.stderr;record=json.loads(r.stdout)
with tempfile.TemporaryDirectory() as tmp:factor,ox,oy=inventory_fit(Path(tmp),2560,1440)
for mode in ['journal','system','stats']:
 c=Canvas(2560,1440);c.image(c.root,ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/inventory-world-r75.png',0,0,2560,1440)
 stage=c.el(c.root,'g',transform=f'translate({ox} {oy}) scale({factor})');c.el(stage,'rect',x=80,y=130,width=1522,height=797,rx=24,fill='#121411');c.command(stage,record['chrome'],True);c.command(stage,record['nav'][mode],True)
 x,y,w,h=shared['sourceBounds'][mode];cx,cy,cw,ch=shared['content'];s=min(cw/w,ch/h);body=c.el(stage,'g',transform=f'translate({cx+(cw-w*s)/2-x*s} {cy+(ch-h*s)/2-y*s}) scale({s})')
 def text(t,x,y,size=22,colour='#e0dacc'):c.text(body,t,x,y,size,colour)
 def centered(t,x,y,w,size=26,colour='#e0dacc'):
  advance=sum(c.font['hmtx'].metrics[c.cmap.get(ord(a),'.notdef')][0] for a in t)*size/c.upem;text(t,x+(w-advance)/2,y,size,colour)
 if mode=='journal':
  c.command(body,record['book']);ink='#292a25';centered('17th of Last Seed, 4E 201 · 8:42 PM',500,100,670,21)
  centered('QUEST LOG',291,184,495,26,ink);centered('BEFORE THE STORM',874,184,483,26,ink)
  quests=['Before the Storm','Bleak Falls Barrow','Good Intentions','Loud and Clear','Innocence Lost','Take Up Arms']
  for i,t in enumerate(quests):
   y=266+i*51
   if i==0:c.el(body,'rect',x=291,y=y,width=495,height=51,fill='#617074',fill_opacity='.18')
   c.el(body,'line',x1=291,x2=786,y1=y+51,y2=y+51,stroke='#6b6b5e',stroke_opacity='.35');text(t,305,y+12,22,ink)
  for i,t in enumerate(['Riverwood is in danger. The Jarl needs to','hear what happened at Helgen.']):text(t,874,280+i*32,22,ink)
  centered('OBJECTIVES',874,450,483,22,ink);text('Talk to the Jarl of Whiterun',874,488,22,ink)
  centered('A  Select       B  Return',581,858,520,22)
 else:
  c.command(body,record['frames'][mode],True)
  names=['Quicksave','Save','Load','Settings','Controls','Mod Configuration','Quit','General Stats'] if mode=='system' else ['General','Quest','Combat','Magic','Crafting','Crime','Back to System']
  for i,t in enumerate(names):
   y=(217+60*i if i<7 else 677) if mode=='system' else (199+66*i if i<6 else 750)
   if (mode=='system' and i==7) or (mode=='stats' and i==0):c.el(body,'rect',x=172 if mode=='system' else 166,y=y,width=305 if mode=='system' else 288,height=50,fill='#809292',fill_opacity='.14',stroke='#6c7777',stroke_width=1)
   text(t,184 if mode=='system' else 178,y+12)
  if mode=='system':
   centered('SYSTEM',547,145,884,26);text('General Stats',560,230,26);text('View exploration, combat, crafting and crime statistics.',560,290)
   text('Select General Stats from the System menu.',560,332)
  else:
   centered('GENERAL',540,170,920,26);centered('Dovahkiin · Nord · Level 24',540,220,920,22)
   for i,(name,value) in enumerate([('Locations Discovered','128'),('Dungeons Cleared','42'),('Days Passed','68'),('Hours Slept','96'),('Septims Found','45,628'),('Most Septims Carried','12,470'),('Books Read','62'),('Skill Increases','193')]):
    y=270+56*i;text(name,552,y+12);text(value,1320,y+12);c.el(body,'line',x1=546,x2=1460,y1=y+49,y2=y+49,stroke='#777d79',stroke_opacity='.23')
  centered('A  Select       B  Return',638,839,410,22)
 c.text(c.root,'STATIC SOURCE LAYOUT · SAMPLE DATA · NOT A LIVE PREVIEW',1540,12,16,'#bec6cb')
 base=OUT/('static-'+mode+'-reviewed');ET.ElementTree(c.root).write(str(base)+'.svg',encoding='utf-8',xml_declaration=True)
 run=subprocess.run(['inkscape',str(base)+'.svg','--export-filename='+str(base)+'.png','--export-width=2560','--export-height=1440'],capture_output=True,text=True);assert run.returncode==0,run.stderr
 changed=[p for p,h in hashes.items() if sha256((ROOT/p).read_bytes()).hexdigest()!=h];assert not changed
 report={'label':'Static source layout; sample content; not a browser or Skyrim capture','sourceSha256':hashes,'assets':c.hashes,'pngSha256':sha256(Path(str(base)+'.png').read_bytes()).hexdigest(),'sourcesChangedDuringRender':changed,'route':mode,'dimensions':[2560,1440]}
 Path(str(base)+'.json').write_text(json.dumps(report,indent=2)+'\n');print(str(base)+'.png',flush=True)
