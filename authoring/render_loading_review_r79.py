"""Static source render, with sample text/model fixture; never a browser/game capture."""
from pathlib import Path
import json,re,subprocess,xml.etree.ElementTree as ET
from hashlib import sha256
import render_static_tooltips_r79 as draw
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/qa-r79-loading';OUT.mkdir(exist_ok=True)
draw.FONT=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/ConceptSystemRoman-Regular.ttf'
Canvas=draw.Canvas;THEME=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'
r=subprocess.run(['node',str(ROOT/'authoring/record_loading_review_r79.cjs')],capture_output=True,text=True,check=True);D=json.loads(r.stdout)
sources=['PC-Preview/concept-system-r62.js','PC-Preview/concept-system-r62.css','PC-Preview/nordic-frame-r71.js','PC-Preview/compass-r30.js','PC-Preview/fix42-quests.js','authoring/theme/OuroborosLoadingLayout61.as','authoring/theme/OuroborosBookCoverLoading.as','authoring/theme/OuroborosConceptSystem62.as','authoring/theme/OuroborosMainLayout61.as','authoring/record_loading_review_r79.cjs','authoring/render_loading_review_r79.py']
hashes={s:sha256((ROOT/s).read_bytes()).hexdigest() for s in sources}
def width(c,s,size):return sum(c.font['hmtx'].metrics[c.cmap.get(ord(t),'.notdef')][0] for t in s)*size/c.upem
def label(c,t,x,y,w,size=24,colour='#eee5d6'):c.text(c.root,t,x+(w-width(c,t,size))/2,y,size,colour)
def wrap(c,text,x,y,w,size,line):
 words=text.split();lines=[];lineText=''
 for word in words:
  nxt=(lineText+' '+word).strip()
  if lineText and width(c,nxt,size)>w:lines.append(lineText);lineText=word
  else:lineText=nxt
 if lineText:lines.append(lineText)
 for i,t in enumerate(lines):c.text(c.root,t,x,y+i*line,size)
 return len(lines)*line

def finish(c,mode):
 c.el(c.root,'rect',x=700,y=0,width=972,height=22,fill='#070b0e',fill_opacity='.85');c.text(c.root,'STATIC SOURCE LAYOUT · SAMPLE DATA · NOT A LIVE PREVIEW',730,3,16,'#b8c2c9')
 p=OUT/('static-'+mode+'-loading-review');c.save(p)
 p.with_suffix('.json').write_text(json.dumps({'label':'Static source layout; sample data and 2D model fixture; not browser or Skyrim','sourceSha256':hashes,'assets':c.hashes,'pngSha256':sha256(p.with_suffix('.png').read_bytes()).hexdigest(),'dimensions':[1672,941]},indent=2)+'\n');print(str(p.with_suffix('.png')),flush=True)

def base():c=Canvas(1672,941);c.el(c.root,'rect',width=1672,height=941,fill='#101317');return c
def clipped_image(c,path,x,y,w,h,aspect='slice',points=None):
 g=c.el(c.root,'g',clip_path='url(#'+c.clip(points or [[x,y],[x+w,y],[x+w,y+h],[x,y+h]])+')');c.image(g,path,x,y,w,h,aspect)
def crop(c,path,src,dst,size,points=None):
 x,y,w,h=src;n=c.el(c.root,'svg',x=dst[0],y=dst[1],width=dst[2],height=dst[3],viewBox=' '.join(map(str,src)),preserveAspectRatio='none')
 g=c.el(n,'g',clip_path='url(#'+c.clip(points or [[x,y],[x+w,y],[x+w,y+h],[x,y+h]])+')');c.image(g,path,0,0,*size)
c=base();c.image(c.root,THEME/'concepts-v2/loading-world-r79.png',0,0,1672,941,'meet')
# Actual preview model silhouette: sample axe, explicitly not a 3D game capture.
s=(ROOT/'PC-Preview/concept-system-r62.js').read_text();line=next(x for x in s.splitlines() if "const fixture=cropped(scene,'conceptLoadingModel62'" in x);pts=json.loads(line.split(',[],',1)[1].split(');fixture',1)[0])[0]
g=c.el(c.root,'g',clip_path='url(#'+c.clip(pts)+')');c.image(g,THEME/'concepts-v2/11_Loading.png',0,0,1672,941)
for key,x,y,sx,sy in [('loadingLevel',44,48,36,48),('loadingLocation',1226,48,1143,47)]:
 g=c.el(c.root,'g',transform=f'translate({x} {y}) scale(.82) translate({-sx} {-sy})');c.command(g,D['frames'][key],True)
label(c,'Level 24',66,55,294,25);c.el(c.root,'rect',x=82,y=85,width=264,height=19,fill='#060b10');c.el(c.root,'rect',x=82,y=85,width=185,height=19,fill='#529dbb');label(c,'XP 700 / 1000',82,85,264,18)
label(c,'WHITERUN',1249,61,350,24)
c.text(c.root,'The Companions',914,506,32);wrap(c,'The Companions are a fellowship of warriors based in Jorrvaskr. Their mead hall has stood in Whiterun since the earliest days of the city.',914,566,660,24,34)
c.text(c.root,'◀  Previous',914,766,22);c.text(c.root,'Next  ▶',1450,766,22)
c.el(c.root,'circle',cx=1594.5,cy=860.5,r=24,fill='none',stroke='#aab3ba',stroke_width=4,stroke_dasharray='117 34')
finish(c,'loading')
# Confirmation with production four-corner crops and uniform message type.
c=base();c.image(c.root,THEME/'concepts-v2/main-world-r62.png',0,0,1672,941,'meet')
clipped_image(c,THEME/'concepts-v2/black-leather-r62.png',491,286,687,304);c.command(c.root,D['frames']['message'],True)
label(c,'The selected content is now active.',550,360,570,28);label(c,'Return to the main menu?',550,402,570,28);label(c,'YES',641,488,144,26);label(c,'NO',897,488,144,26)
# Sample focused underline uses the same existing silver flourish as choices.
source=THEME/'r79/divider.png';part=c.el(c.root,'svg',x=909,y=531,width=120,height=12.75,viewBox='46 229 2080 221',preserveAspectRatio='none');c.image(part,source,0,0,2172,724)
finish(c,'message')
# Dialogue over an empty scene, with standalone speech/portrait/reply chrome.
c=base();c.text(c.root,'BACKGROUND REMOVED · THE INSTALLED MENU REVEALS THE GAME WORLD',250,210,22,'#727c84')
for key,r in [('speech',[264,689,767,197]),('portrait',[59,660,190,228]),('choices',[1075,587,566,270])]:
 clipped_image(c,THEME/'concepts-v2/black-leather-r62.png',r[0]+3,r[1]+3,r[2]-6,r[3]-6);c.command(c.root,D['frames'][key],True)
# Unstretched sample portrait crop, same authored source as the preview.
crop(c,THEME/'concepts-v2/10_Dialogue.png',[69,666,170,208],[69,670,170,208],[1672,941])
# Repaint its frame on top, as the live photo owner does.
c.command(c.root,D['frames']['portrait'],True)
label(c,'HULDA',307,702,681,26);wrap(c,'There is always work for those willing to look.',307,749,681,27,36)
y=610
for t in ['Do you have any work?','I’d like to rent a room.','What can you tell me about Whiterun?','Goodbye.']:
 y+=max(48,wrap(c,t,1128,y,456,24,31)+10)
c.text(c.root,'B · Exit',1490,883,23);finish(c,'dialogue')
# The actual compass painter plus the quest typography; gameplay markers are sample data.
c=base();g=c.el(c.root,'g',transform='translate(836 170) scale(2)');svg=ET.fromstring('<svg>'+D['compass']+'</svg>')
def record(n):return {'tag':n.tag,'attrs':dict(n.attrib),'children':[record(i) for i in n]}
for node in svg:c.command(g,record(node))
for t,x in [('NE',543),('E',827),('SE',1105)]:c.text(c.root,t,x,212,22)
for x in [692,984]:c.el(c.root,'path',d=f'M{x} 207l7 8-7 8-7-8Z',fill='#c3d2d6')
for i,(title,obj) in enumerate([('Before the Storm','Talk to the Jarl of Whiterun'),('Bleak Falls Barrow','Retrieve the Dragonstone')]):
 y=395+i*106;c.el(c.root,'line',x1=129,y1=y,x2=129,y2=y+70,stroke='#8c969d',stroke_opacity='.4',stroke_width=2);c.text(c.root,title,151,y,26);c.text(c.root,'◇ '+obj,151,y+40,21,'#ccd2d6')
finish(c,'hud')
# Main/load boundary and long-name fixture. Chrome and crop geometry come from
# the shipping assets; sample labels use the current live font metrics.
c=base();c.image(c.root,THEME/'concepts-v2/main-world-r62.png',0,0,1672,941,'meet')
plaque=json.loads(re.search(r'const plaqueOuter=(\[.*?\]);',s)[1]);k=917/941
points=[[12+x*k,12+y*k] for x,y in plaque]
clipped_image(c,THEME/'concepts-v2/black-leather-r62.png',12,12,521*k,917,points=points)
c.image(c.root,THEME/'r79/main-plaque.png',12,12,521*k,917)
label(c,'THE ELDER SCROLLS V',65,168,300,17);label(c,'SKYRIM',65,202,300,48);label(c,'O U R O B O R O S',65,280,300,17)
for title,y in [('CONTINUE',391),('NEW GAME',450),('LOAD',512),('SETTINGS',576),('QUIT',636)]:label(c,title,60,y,235,24)
outer=json.loads(re.search(r'const loadOuter=(\[.*?\]);',s)[1]);points=[[x,y-80+(200 if y>=698 else 0)] for x,y in outer]
clipped_image(c,THEME/'concepts-v2/black-leather-r62.png',535,90,935,785,points=points)
chrome=THEME/'r79/main-load-chrome.png'
metal=json.loads(re.search(r'const loadMetal79=(\[.*?\]);',s)[1]);c.serial+=1;name='main-metal-'+str(c.serial);mask=c.el(c.defs,'clipPath',id=name,clipPathUnits='userSpaceOnUse')
for poly in metal:c.el(mask,'polygon',points=' '.join(f'{x},{y}' for x,y in poly))
for src,dst in [([535,170,935,528],[535,90,935,528]),([535,420,22,200],[535,618,22,200]),([1448,420,22,200],[1448,618,22,200]),([535,698,935,57],[535,818,935,57])]:
 x,y,w,h=src;n=c.el(c.root,'svg',x=dst[0],y=dst[1],width=dst[2],height=dst[3],viewBox=' '.join(map(str,src)),preserveAspectRatio='none')
 g=c.el(n,'g',clip_path='url(#'+c.clip([[x,y],[x+w,y],[x+w,y+h],[x,y+h]])+')');g=c.el(g,'g',clip_path='url(#'+name+')');c.image(g,chrome,535,170,935,585,'meet')
label(c,'L O A D   G A M E',884,141,252,26)
locations=['Whiterun','Dragonsreach','Riverwood','Whiterun','Bleak Falls Barrow','The Bannered Mare'];thumbs=[[570,305,144,74],[570,405,144,75],[569,506,145,74],[570,605,145,73]]
for i,place in enumerate(locations):
 y=211+100*i;crop(c,THEME/'concepts-v2/01_Main_Menu_Load.png',thumbs[i%4],[570,y+13,145,83],[1672,941])
 title=f'{["Save","Autosave","Save","Quicksave","Save","Save"][i]} {118-i} — {place}'
 lines=wrap(c,title,732,y+7,274,22,24);assert lines<=48,(title,lines)
 c.text(c.root,'Dovahkiin · Nord · Level 24',732,y+55,18);c.text(c.root,['32:18:40','32:04:12','28:11:09','31:52:07','38:42:10','32:50:10'][i],732,y+76,18)
crop(c,THEME/'concepts-v2/01_Main_Menu_Load.png',[1092,303,333,150],[1092,223,333,150],[1672,941])
for i,t in enumerate(['Dovahkiin','Nord','24','32:18:40','17 Last Seed, 4E 201','Whiterun']):label(c,t,1237,403+30*i,200,22)
for x,t in [(770,'A  Select'),(957,'B  Back'),(1137,'Y  Characters')]:c.text(c.root,t,x,827,20)
finish(c,'main-load')
