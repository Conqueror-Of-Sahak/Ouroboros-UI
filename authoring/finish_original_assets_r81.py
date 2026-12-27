#!/usr/bin/env python3
"""One-time R80 -> R81 presentation migration; no gameplay data/input changes."""
from pathlib import Path
import json,re
R=Path(__file__).resolve().parents[1]
def edit(rel,fn):
 p=R/rel;p.write_text(fn(p.read_text()))
def between(s,start,end,replacement):
 a=s.index(start);b=s.index(end,a);return s[:a]+replacement+s[b:]

# Whole lock artwork; no fallback to a retired screenshot or lock material.
edit('PC-Preview/concept-inventory-r62.js',lambda s:between(s,'function lockedCell79(', 'function pageGridGeometry79(','''function lockedCell79(svg,r){
 const[x,y,w,h]=r;
 svg.append(element('rect',{x:x+1,y:y+1,width:w-2,height:h-2,fill:'#0a0b0d','fill-opacity':210/255}));
 const n=window.OuroborosOriginal81.svg(svg,'lock',[x+w*.29,y+h*.18,w*.42,h*.64]);
 n?.setAttribute('data-locked79-marker','silver-padlock');return n;
}
'''))
edit('native/GridInventory/src/ui/Grid.cpp',lambda s:s.replace('!OuroborosConceptInventory62::Icon(dl,{87,757,23,29},{centre.x-w*.5f,centre.y-h*.5f,w,h})&&!OuroborosForged::Image(dl,"r60/lock.png",{centre.x-w*.5f,centre.y-h*.5f,w,h},true)','!OuroborosOriginalAssets81::Paint(dl,OuroborosOriginalAssets81::Lock,{centre.x-w*.5f,centre.y-h*.5f,w,h})'))

# Retired numbered mockups cannot be requested by passive menu code.
edit('PC-Preview/concept-art-r62.js',lambda s:s.replace("const scene=options.scene.replace(/\\.png$/,''),size=sourceSize(scene),requested=options.rect||[0,0,...size];","const scene=options.scene.replace(/\\.png$/,'');\n if(['02_Inventory','03_Magic','06_Journal','07_General_Stats','08_System_Load'].includes(scene))return null;\n const size=sourceSize(scene),requested=options.rect||[0,0,...size];"))

families={'Main':'main','MagesGuild':'college','Companion':'companions','ThievesGuild':'thieves','DarkBrotherhood':'brotherhood','Daedric':'daedric','CivilWar':'civilwar','DLC01':'dawnguard','DLC02':'dragonborn','Misc':'side','Favor':'side'}
def world(s):
 s=s.replace("const selectedFamily=questSample()[0]",'const familyArt81='+json.dumps(families,separators=(',',':'))+";\n const selectedFamily=questSample()[0]")
 s=re.sub(r'background:url\(\.\./runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r80/quest-artwork\.png\) -\$\{392\*C\}px -\$\{\(sourceY\+2\)\*C\}px / \$\{1672\*C\}px \$\{941\*C\}px;',"background:url(${window.OuroborosOriginal81.url('quest-'+familyArt81[family])}) center / contain no-repeat;",s)
 s=re.sub(r"set\(art80,'background',`url\(.*?r80/quest-artwork\.png\).*?`\)","set(art80,'background',`url(${window.OuroborosOriginal81.url('quest-'+(familyArt81[selectedFamily]||'side'))}) center / contain no-repeat`)",s)
 s=s.replace('box(head,[1318,138,240,52],C)','box(head,[742,184,800,34],C)')
 # Use the existing standalone spell-effect fixture for all spells; no screenshot sample.
 s=s.replace("set(img,'object-fit','cover')","set(img,'object-fit','contain')").replace("set(img,'display',shock?'none':'block')","set(img,'display','block')")
 s=re.sub(r"if\(shock\)\{const fixture=art\(live,'03_Magic'.*?;\}else for",'for',s)
 return s
edit('PC-Preview/concept-world-r62.js',world)
edit('PC-Preview/concept-system-r62.js',lambda s:s.replace("C.art(shot,{scene:'01_Main_Menu_Load',rect:fixture.region});","shot.replaceChildren();window.OuroborosOriginal81.node(shot,'quest-main');"))

# Tooltip ink is a dedicated original, with full UVs, instead of a frame crop.
edit('PC-Preview/concept-tooltip-r63.js',lambda s:re.sub(r"const tail=element\('svg',\{x:0,y:height-inkHeight,.*?svg.append\(tail\);","window.OuroborosOriginal81.svg(svg,'tooltip-ink',[0,height-inkHeight,width,inkHeight]);",s))
def tooltip(s):
 s=s.replace('#include "ui/OuroborosGemTooltipFrames79.h"','#include "ui/OuroborosGemTooltipFrames79.h"\n#include "ui/OuroborosOriginalAssets81.h"')
 a=s.index('    ImTextureID texture');b=s.index('    return true;',a)
 return s[:a]+'    OuroborosOriginalAssets81::Paint(draw,OuroborosOriginalAssets81::TooltipInk,{rect.x,start,rect.w,inkHeight});\n'+s[b:]
edit('native/GridInventory/src/ui/OuroborosTooltipStyle79.h',tooltip)

# One full frame for Flash too; no sliced/stretchable Outer exports.
def nordic(s):
 a=s.index('            var tiles:Array');b=s.index('            lib._visible=true',a)
 s=s[:a]+'''            var fitted:Array=OuroborosOuterFrame79.fitted(g.x,g.y,g.w,g.h);
            var whole:MovieClip=lib.attachMovie("OuterWhole81","Whole81",1);
            OuroborosConceptArt62.passive(whole);whole._x=fitted[0];whole._y=fitted[1];
            whole._xscale=whole._yscale=fitted[2]*100;lib.__pieces77.push(whole);
'''+s[b:]
 return s.replace('loader.loadClip("Ouroboros/r80/menu-chrome.swf",lib)','loader.loadClip(style=="Outer"?"Ouroboros/r81/menu-assets.swf":"Ouroboros/r81/auxiliary-chrome.swf",lib)')
edit('authoring/theme/OuroborosNordicFrame71.as',nordic)
spec=json.loads((R/'authoring/approved-menu-frame-r81.json').read_text())
bx,by,bw,bh=spec['opticalBounds']
(R/'authoring/theme/OuroborosOuterFrame79.as').write_text('''// One whole R81 frame, identical to the native/preview asset.
class OuroborosOuterFrame79 {
 static var Ground:Array=GROUND;
 static function fitted(x:Number,y:Number,w:Number,h:Number):Array {var s:Number=Math.min(w/BW,h/BH);return [x+(w-BW*s)/2-BX*s,y+(h-BH*s)/2-BY*s,s];}
 static function seal(mc:MovieClip,x:Number,y:Number,w:Number,h:Number):Void {
  var f:Array=fitted(x,y,w,h);mc.clear();mc.beginFill(0xFFFFFF,100);
  for(var i:Number=0;i<Ground.length;++i){var p:Array=Ground[i],px:Number=f[0]+p[0]*f[2],py:Number=f[1]+p[1]*f[2];if(i==0)mc.moveTo(px,py);else mc.lineTo(px,py);}mc.endFill();
 }
}
'''.replace('GROUND',json.dumps(spec['sealContour'],separators=(',',':'))).replace('BW',str(bw)).replace('BH',str(bh)).replace('BX',str(bx)).replace('BY',str(by)))

# Quest art is selected by family and loaded as one independent whole image.
edit('authoring/theme/OuroborosQuestLedger80.as',lambda s:s.replace('art=OuroborosConceptArt62.attach(mc,"QuestArtwork80",[392,sourceY[row.family]+2,210,50],fit.rect(mc,[392,yy+2,210,50]),[],[])','art=OuroborosOriginal81.quest(mc,row.family,fit.rect(mc,[392,yy+2,210,50]))'))
edit('authoring/theme/OuroborosConceptWorld62.as',lambda s:s.replace('OuroborosConceptArt62.attach(journalLayer,"QuestArtwork80",[713,485,850,320],rect(journalLayer,[713,485,850,320]),[],[])','OuroborosOriginal81.quest(journalLayer,0,rect(journalLayer,[713,485,850,320]))'))
(R/'authoring/theme/OuroborosOriginal81.as').write_text('''// Independent uncropped quest illustrations; engine data stays with its owner.
class OuroborosOriginal81 {
 static var Keys:Array=["main","college","companions","thieves","brotherhood","daedric","civilwar","dawnguard","dragonborn","side"];
 static function quest(parent:MovieClip,family:Number,r:Object):MovieClip {
  var holder:MovieClip=parent.createEmptyMovieClip("Original81_"+parent.getNextHighestDepth(),parent.getNextHighestDepth());
  OuroborosConceptArt62.passive(holder);holder._x=r.x;holder._y=r.y;
  var lib:MovieClip=holder.createEmptyMovieClip("Library81",1),loader:MovieClipLoader=new MovieClipLoader(),listener:Object={};
  holder.__loader81=loader;holder.__listener81=listener;
  listener.onLoadInit=function(target:MovieClip):Void {
   var art:MovieClip=target.attachMovie("Original81","Image81",1),s:Number=Math.min(r.w/2172,r.h/724);
   OuroborosConceptArt62.passive(art);art._x=(r.w-2172*s)/2;art._y=(r.h-724*s)/2;art._xscale=art._yscale=s*100;
  };
  loader.addListener(listener);loader.loadClip("Ouroboros/r81/quest-"+Keys[family]+".swf",lib);return holder;
 }
}
''')

# Remove material and opacity choices from the installer; retain fixed defaults.
p=R/'build-tools/FixedPackage.json';d=json.loads(p.read_text())
d['installer']['groups']=[g for g in d['installer']['groups'] if g['field'] not in ('bookcover','background')]
d['revision']='R81';d['version']='R81 Original Menu Assets';d['packageVersion']='81'
p.write_text(json.dumps(d,indent=2)+'\n')
def validator(s):
 s=s.replace(", ('background',5)","").replace(", ('bookcover',7)","")
 s=s.replace(", ['10','15','20','25','30']","").replace(", ['ash-silver','broken-umber','carved-walnut','moss-emerald','storm-slate','ember-codex','dusk-parchment']","")
 s=s.replace("'star', '10', 'journey', 'ash-silver'","'star', 'journey'")
 s=s.replace('Expected ten independent groups','Expected seven independent groups').replace('nine mutually exclusive pages','six mutually exclusive pages')
 return s
edit('build-tools/validate_package.py',validator)
def stage(s):
 s=s.replace('.Count -ne 9 -or','.Count -ne 7 -or').replace('pose|background|maintext|bookcover','pose|maintext')
 s='\n'.join(l for l in s.split('\n') if 'Background transparency choices mismatch' not in l and 'Book background choices mismatch' not in l)
 s=s.replace('$install.groups[7].options.id','$install.groups[6].options.id').replace('$install.groups[7].default','$install.groups[6].default')
 s=s.replace('foreach($background in $optionSets[6]) {foreach($maintext in $optionSets[7]) {foreach($bookcover in $optionSets[8]) {','foreach($maintext in $optionSets[6]) {')
 s=s.replace(',$background,$maintext,$bookcover',',$maintext').replace('}}}}}}}}}','}}}}}}}')
 return s
edit('build-tools/Stage-FixedPackage.ps1',stage)
print('R81 presentation migration complete; original controller/data ownership retained.')
