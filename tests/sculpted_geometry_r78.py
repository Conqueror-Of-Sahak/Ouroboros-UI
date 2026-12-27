"""Measure real font advances and source geometry, without rendering a UI."""
from pathlib import Path
import ast, json, re
from PIL import ImageFont
R=Path(__file__).resolve().parents[1]
d=json.loads((R/'authoring/concept-inventory-r62.json').read_text())
font=R/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/ConceptRoman-Regular.ttf'
def width(text,size):return ImageFont.truetype(str(font),round(size*10)).getlength(text)/10
captions={'health':'HEALTH','magicka':'MAGICKA','stamina':'STAMINA','armor':'ARMOR','damage':'DAMAGE','carry':'CARRY SLOTS','fire':'FIRE','frost':'FROST','shock':'SHOCK','poison':'POISON','regen_health':'HEALTH REGEN.','regen_magicka':'MAGICKA REGEN.','regen_stamina':'STAMINA REGEN.','gold':'SEPTIMS'}
measured=[]
for k,label in captions.items():
 size=d['stats']['labelFonts'][k];advance=width(label,size);box=d['stats']['fields'][k+'Label']
 assert advance<=box[2],(label,advance,box)
 measured.append({'label':label,'font':size,'advance':round(advance,2),'width':box[2]})
s=(R/'PC-Preview/concept-world-r62.js').read_text();scope=s[s.index('function fidelityPerks63('):s.index('// R64 offline preview')]
frames=ast.literal_eval(re.search(r'const frames=(\{.*?\});',scope)[1]);labels=ast.literal_eval(re.search(r'const labels=(\{.*?\});',scope)[1])
def overlap(a,b):return a[0]<b[0]+b[2] and a[0]+a[2]>b[0] and a[1]<b[1]+b[3] and a[1]+a[3]>b[1]
for name,box in labels.items():
 for other,frame in frames.items():assert not overlap(box,frame),(name,other)
 words=name.upper().split();lines=['']
 for word in words:
  if lines[-1] and width(lines[-1]+' '+word,18)>box[2]:lines.append(word)
  else:lines[-1]=(lines[-1]+' '+word).strip()
 assert all(width(line,18)<=box[2] for line in lines)
 assert len(lines)*18*1.14<=box[3]
grid=d['grid'];assert grid['cell']==42.25 and grid['rect'][2:]==[17*42.25,14*42.25]
assert d['restoredArch']['bottomSymbols'] is False
assert not d['underlay']['equipmentRefills']
result={'passed':True,'statLabelsMeasured':measured,'perkCaptionsChecked':list(labels),'overlappingPerkCaptions':0,'grid':[17,14],'cell':42.25,'browserRendered':False}
out=R/'docs/qa-r78/geometry.json';out.parent.mkdir(exist_ok=True);out.write_text(json.dumps(result,indent=2)+'\n')
print('14 full stat labels fit the bundled font; perk captions fit without node overlap; 238 fixed-size cells retained.')
