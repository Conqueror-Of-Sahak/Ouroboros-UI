#!/usr/bin/env python3
"""Remove superseded menu materials and harden every remaining owner."""
from pathlib import Path
import json,re,shutil,hashlib
R=Path(__file__).resolve().parents[1];P=R/'PC-Preview'
def edit(p,fn):p.write_text(fn(p.read_text()))
def data(s,marker,fn):
 a=s.index(marker)+len(marker);d,n=json.JSONDecoder().raw_decode(s[a:]);fn(d);return s[:a]+json.dumps(d,separators=(',',':'))+s[a+n:]
assets=json.loads((R/'authoring/original-assets-r81.json').read_text())['assets'];leather=assets['menu-leather']
edit(P/'concept-inventory-r62.js',lambda s:re.sub(r'const SILVER79=.*?;\n','',s).replace('A.ready,A.load(D.scene),','A.ready,').replace("preserveAspectRatio:'none','aria-hidden':'true','data-approved79'","preserveAspectRatio:'xMidYMid meet','aria-hidden':'true','data-approved79'"))
edit(P/'concept-inventory-r62.js',lambda s:re.sub(r'function recoveredSilver79\([\s\S]*?(?=function identityPortraitGeometry79)','',s))
edit(P/'concept-art-r62.js',lambda s:s.replace('function load(scene){','function load(scene){\n if(["02_Inventory","03_Magic","06_Journal","07_General_Stats","08_System_Load"].includes(scene))return Promise.resolve(null);'))
def modern(d):
 d['material']={'file':'menu-leather.png','asset':'../../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r81/menu-leather.png','width':1672,'height':941,'sourceRect':[0,0,1672,941],'referenceSize':[1672,941],'nativeDark':True,'gain':1,'tile':False,'sha256':leather['sha256']}
edit(P/'modern-arpg.js',lambda s:data(s,'/* modern-arpg-manifest:start */',modern))
speech=R/'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue';dst=speech/'assets/r81/menu-leather.png';dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(R/'authoring/original-assets-r81/menu-leather.png',dst)
def speechdata(d):
 d['materials']={'ash-silver':{'asset':'assets/r81/menu-leather.png','width':1672,'height':941,'sourceRect':[0,0,1672,941],'referenceSize':[1672,941],'sha256':leather['sha256']}}
 d['default']='ash-silver'
 if 'crests' in d:d['crests']={}
edit(speech/'book-cover-data.js',lambda s:data(s,'window.OuroborosSpeechBookData=',speechdata))
edit(speech/'book-cover-speech.js',lambda s:s.replace("selected=normalise(value);const material=selected===data.default?'assets/concepts-v2/black-leather-r62.png':data.materials[selected].asset;","selected=data.default;const material=data.materials[selected].asset;"))
edit(R/'native/GridInventory/src/ui/OuroborosModernArch.h',lambda s:s.replace('inline constexpr const char* Asset="concepts-v2/02_Inventory.png";','// Geometry-only header; no reference image texture.'))
# Small old glyph requests also cannot load a retired numbered menu atlas.
edit(R/'authoring/theme/OuroborosConceptArt62.as',lambda s:s.replace('var content:MovieClip=holder.createEmptyMovieClip("Source",1);','if(numeric==2||numeric==3||numeric==6||numeric==7||numeric==8)return holder;\n        var content:MovieClip=holder.createEmptyMovieClip("Source",1);'))

retired=[]
def remove(p,reason):
 if not p.is_file():return
 retired.append({'path':p.relative_to(R).as_posix(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size,'reason':reason});p.unlink()
stems={'02_Inventory','03_Magic','06_Journal','07_General_Stats','08_System_Load','QuestArtwork80','black-leather-r62'}
oldr79={'approved-inventory-reference.png','approved-outer-frame.png','stats.png','party.png','equipment-arch.png'}
oldr80={'menu-frame.png','menu-ornaments.png','quest-artwork.png','menu-chrome.swf'}
for base in ['runtime','PC-Preview','installer']:
 for p in list((R/base).rglob('*')):
  if not p.is_file():continue
  rel=p.relative_to(R).as_posix()
  if p.suffix.lower() in {'.png','.jpg','.jpeg','.webp','.svg','.swf'} and (
   ('/concepts-v2/' in rel and p.stem in stems) or
   ('/r79/' in rel and p.name in oldr79) or ('/r80/' in rel and p.name in oldr80) or
   ('/book-covers/' in rel and (p.stem.endswith('-material') or p.stem.endswith('-crest') or p.stem in {'broken-umber','carved-walnut','moss-emerald','storm-slate','ember-codex','dusk-parchment'})) or
   p.name=='leather-dark.png'):
   remove(p,'Superseded menu image; R81 has a complete original replacement')
 # Removed installer groups cannot leave old payloads or their preview artwork.
 if base=='installer':
  for d in list((R/base/'options').glob('*')):
   if d.is_dir() and (d.name.startswith(('book-cover-','background-','fog-'))):
    for p in list(d.rglob('*')):
     if p.is_file():remove(p,'Removed background installer option')
    shutil.rmtree(d)
  for p in list((R/base/'fomod/images/book-covers').glob('*')):
   if p.is_file():remove(p,'Removed background choice thumbnail')
# Historical generated release folders can overwrite newer artwork. Their
# source/build scripts remain available, but obsolete packaged payloads do not.
for d in list((R/'build-tools').glob('R*-Update')):
 if d.is_dir():
  for p in list(d.rglob('*')):
   if p.is_file():remove(p,'Retired generated update payload; rebuild the current package')
  shutil.rmtree(d)
manifest=R/'authoring/retired-assets-r81.json'
prior=json.loads(manifest.read_text())['files'] if manifest.exists() else []
by={x['path']:x for x in prior+retired}
manifest.write_text(json.dumps({'revision':81,'files':list(by.values()),'note':'Exact retired identities; never wildcard-delete user files.'},indent=2)+'\n')
# Required-file list is not permission to resurrect an obsolete dependency.
f=R/'build-tools/FixedPackage.json';d=json.loads(f.read_text());names={Path(x['path']).name for x in by.values()}
d['required']=[x for x in d['required'] if Path(x).name not in names or x.endswith('book-covers/ash-silver.swf')]
for key,a in assets.items():
 if key.startswith('glyph-'):continue
 for prefix in ['Interface/Ouroboros/','SKSE/Plugins/GridInventory_ink/']:
  v=prefix+a['asset']
  if v not in d['required']:d['required'].append(v)
f.write_text(json.dumps(d,indent=2)+'\n')
edit(R/'authoring/sync_approved_r80.py',lambda s:s.replace("modules={'original-assets-r81.js'","modules={'modern-arpg.js','fix61-preview-launch.js','original-assets-r81.js'"))
print('Removed',len(retired),'superseded files,',sum(x['bytes'] for x in retired),'bytes. Exact deletion manifest retained.')
