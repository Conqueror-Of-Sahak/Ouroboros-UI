#!/usr/bin/env python3
from pathlib import Path
import json,re,hashlib
R=Path(__file__).resolve().parents[1];P=R/'PC-Preview';N=R/'native/GridInventory/src/ui';A=R/'authoring/theme'
asset='runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r81/menu-leather.png'
material={'asset':asset,'width':1672,'height':941,'mode':'RGB','sha256':hashlib.sha256((R/asset).read_bytes()).hexdigest(),
 'sourceRect':[0,0,1672,941],'referenceSize':[1672,941],'native_resolution_preserved':True,'authored_dark':True,'runtime_brightness':1.0}
p=P/'book-cover-backgrounds.js';s=p.read_text();mark='const catalogue=Object.freeze(';a=s.index(mark)+len(mark);d,n=json.JSONDecoder().raw_decode(s[a:]);d['variants']=[{'id':'ash-silver','label':'Approved charcoal leather','material':material}];d['default']='ash-silver';d['backgroundChoices']=False;s=s[:a]+json.dumps(d,separators=(',',':'))+s[a+n:]
s=re.sub(r" try\{const saved=root.localStorage.getItem\(storageKey\);if\(contracts\[saved\]\)selected=saved;\}catch\{\}"," // Retired background choices are intentionally ignored.\n selected='ash-silver';",s)
a=s.index(' function selector(');b=s.index(' function report(',a);s=s[:a]+" function selector(){return null;}\n"+s[b:]
s=s.replace("  if(!contracts[id])throw new RangeError('Unknown book background: '+id);", "  id='ash-silver';")
p.write_text(s)
p=R/'authoring/book-cover-variants.json';d=json.loads(p.read_text());d['variants']=[{'id':'ash-silver','label':'Approved charcoal leather','material':material}];d['default']='ash-silver';d['backgroundChoices']=False;p.write_text(json.dumps(d,indent=2)+'\n')
p=N/'OuroborosBookCoverStyles.h';s=p.read_text();s=re.sub(r'inline constexpr std::array<Style,7> Styles\{\{.*?\}\};','inline constexpr std::array<Style,1> Styles{{{"ash-silver"}}};',s,flags=re.S);p.write_text(s)
p=N/'OuroborosBookCoverAssets.h';s=p.read_text();s=re.sub(r'inline constexpr std::array<Region,7> Materials\{\{.*?\}\};','inline constexpr std::array<Region,1> Materials{{Region{"r81/menu-leather.png",1672.f,941.f,{0.f,0.f,1672.f,941.f},{1672.f,941.f}}}};',s,flags=re.S);s=re.sub(r'inline constexpr std::array<Region,7> Crests\{\{.*?\}\};','inline constexpr std::array<Region,1> Crests{{Region{}}};',s,flags=re.S);p.write_text(s)
p=A/'OuroborosConceptArt62.as';s=p.read_text();s=re.sub(r'        var id:String=String\(_root.__OuroborosBookCoverTheme\),allowed:Array=.*?\n        var library:String=.*?\n        for\(var i:Number=.*?\n','        var library:String="Ouroboros/r81/menu-assets.swf",symbol:String="MenuLeather81";\n',s,count=1)
a=s.index('        var id:String=String(_root.__OuroborosBookCoverTheme);',s.index('static function material('));b=s.index('        var s:Number=',a);s=s[:a]+s[b:]
s=s.replace('loader.loadClip("Ouroboros/concepts-v2/"+scene+".swf",content);','loader.loadClip(scene=="black-leather-r62"?"Ouroboros/r81/menu-material.swf":"Ouroboros/concepts-v2/"+scene+".swf",content);')
p.write_text(s)
p=A/'OuroborosBookCoverSurface.as';s=p.read_text();a=s.index('    function selected():String {');b=s.index('    function backing(',a);s=s[:a]+'    function selected():String {return "ash-silver";}\n'+s[b:];p.write_text(s)
p=N/'Grid.cpp';s=p.read_text().replace('OuroborosForged::Image(draw,"r60/field-book.png",access,true);','OuroborosOriginalAssets81::Paint(draw,OuroborosOriginalAssets81::QuestBook,access);');p.write_text(s)
# Remove alternate material declarations from live concept sources.
p=P/'concept-art-r62.js';s=p.read_text();s=re.sub(r" const selected=document.documentElement.dataset.bookCover\|\|'ash-silver';\n const optional=.*?\n const source=.*?;", " const source=window.OuroborosOriginal81.url('menu-leather');",s,count=1);p.write_text(s)
print('One background across native, Scaleform and preview; optional picker removed.')
