#!/usr/bin/env python3
"""Replace retired mockup sampling while preserving existing input/data owners."""
from pathlib import Path
import re,json
R=Path(__file__).resolve().parents[1];P=R/'PC-Preview';N=R/'native/GridInventory/src/ui'

def block(s,start,end,new):
    a=s.index(start);b=s.index(end,a);return s[:a]+new+'\n'+s[b:]

p=P/'concept-inventory-r62.js';s=p.read_text()
s=re.sub(r" const selected=document.documentElement.dataset.bookCover.*?\n const source=.*?;\n", " const source=window.OuroborosOriginal81.url('menu-leather');\n",s,count=1)
s=block(s,'function approvedGeometry79(','function approvedChrome79(','''function approvedGeometry79(svg,spec,target){
 if(!svg||!spec)return svg;
 window.OuroborosOriginal81.svg(svg,spec.assetKey,target);return svg;
}''')
s=block(s,'function identityPortraitGeometry79(','function partyPortrait79(','''function identityPortraitGeometry79(){
 return {frame:L.identity.fields.portraitFrame,rect:L.identity.fields.portrait,polygon:[[.5,0],[.85,.1],[1,.3],[1,1],[0,1],[0,.3],[.15,.1]]};
}''')
s=s.replace("for(let i=0;i<keys.length;i++)rect($('equipment').querySelector('[data-kind=\"'+keys[i]+'\"]'),L.sockets[i]);", "for(let i=0;i<keys.length;i++){const slot=$('equipment').querySelector('[data-kind=\"'+keys[i]+'\"]');rect(slot,L.sockets[i]);if(slot)window.OuroborosOriginal81.node(slot,'equipment-slot');}")
s=block(s,'function ornament80(','function finish80(','''function inventoryTab79(svg,r,index=0){
 window.OuroborosOriginal81.svg(svg,'tab-'+L.nav.tabs[index].id,r);return svg;
}''')
s=s.replace("for(const [src,dst]of [[[576,72,72,173],[576,74,72,173]],[[1027,72,70,173],[1027,74,70,173]]])ornament80(svg,src,dst);", "for(const dst of [[576,74,72,173],[1027,74,70,173]])window.OuroborosOriginal81.svg(svg,'banner',dst);")
s=s.replace('r[1]-=lift;r[3]+=lift;icon[1]-=lift;','r[1]-=lift;icon[1]-=lift;')
s=s.replace("rect(access,L.storage.access);access.setAttribute", "rect(access,L.storage.access);access.querySelector('img')?.remove();window.OuroborosOriginal81.node(access,'quest-book');access.setAttribute")
# Thin generated dividers belong between live rows, never over the labels.
s=s.replace("host.querySelectorAll('.concept-stat62-icon').forEach(n=>n.remove());", """host.querySelectorAll('.concept-stat62-icon').forEach(n=>n.remove());
 let rules=host.querySelector('svg[data-stat-rules81]');if(!rules){rules=element('svg',{'data-stat-rules81':'true',viewBox:base.join(' '),preserveAspectRatio:'none'});Object.assign(rules.style,{position:'absolute',inset:'0',width:'100%',height:'100%',overflow:'visible',pointerEvents:'none'});for(const r of [[1124,537,115,8],[1453,537,115,8],[1145,674,412,8],[1145,718,412,3],[1145,752,412,3],[1145,792,412,8]])window.OuroborosOriginal81.svg(rules,'nordic-divider',r);host.append(rules);}
""")
p.write_text(s)

p=P/'concept-art-r62.js';s=p.read_text()
s=block(s,'function materialURL(){','const surfaceObserver=',"function materialURL(){return window.OuroborosOriginal81.url('menu-leather');}")
s=s.replace("const url=scene=>", "const url=scene=>scene==='black-leather-r62'?window.OuroborosOriginal81.url('menu-leather'):")
s=re.sub(r" const selected=document.documentElement.dataset.bookCover.*?\n const optional=.*?\n const source=.*?;\n", " const source=window.OuroborosOriginal81.url('menu-leather');\n",s,count=1)
p.write_text(s)

# Retain input and position owners; new square sockets replace the painted CSS wells.
p=P/'concept-inventory-r62.css';s=p.read_text();s+='''
/* R81: complete transparent originals, no filter or disproportionate stretch. */
html[data-concept-inventory-r62] #equipment .slot42[data-forged-slot],
html[data-concept-inventory-r62] #equipment .square42 {background:transparent!important;border:0!important;box-shadow:none!important;filter:none!important;overflow:visible!important}
html[data-concept-inventory-r62] #equipment .slot42>svg[data-original-asset81]{z-index:0!important}
html[data-concept-inventory-r62] #equipment .square42{z-index:1!important}
html[data-concept-inventory-r62] #specialStorageAccess79{overflow:visible!important;background:none!important;filter:none!important}
html[data-concept-inventory-r62] .party43-tab>svg[data-approved79]{z-index:3!important}
html[data-concept-inventory-r62] .party43-tab[aria-selected=true]{outline:1px solid #79c9e8!important;outline-offset:1px!important}
#unifiedNav44 svg.inventory-tab79{filter:none!important}
#unifiedNav44 .unified-tabs44 button:active>svg.inventory-tab79{translate:0 2px}
#unifiedNav44 .unified-tabs44 button:hover{outline:1px solid #a3a49e!important;outline-offset:-4px}
.book-background-picker,[data-book-cover-select]{display:none!important}
''';p.write_text(s)

p=N/'OuroborosConceptNavigation62.h';s=p.read_text().replace('r.w,r.h+lift','r.w,r.h')
s=block(s,'inline bool PaintReferenceTab(','inline void InventoryTab(','''inline bool PaintReferenceTab(ImDrawList*dl,const OuroborosApprovedReference79::Component&part,Rect r,float,bool,bool){return OuroborosApprovedReference79::PaintAt(dl,part,r);}''')
s=block(s,' const int first=dl->VtxBuffer.Size;',' (void)enabled;', ''' namespace A=OuroborosOriginalAssets81;
  const A::Asset* assets[]={&A::TabInventory,&A::TabMagic,&A::TabPerks,&A::TabMap,&A::TabJournal,&A::TabSystem};
  A::Paint(dl,*assets[index],dst,IM_COL32(255,255,255,enabled?255:130));
  if(selected)dl->AddLine({r.x+r.w*.25f,r.Bottom()-3*u},{r.x+r.w*.75f,r.Bottom()-3*u},IM_COL32(82,194,239,255),1.5f*u);
''')
p.write_text(s)
p=N/'OuroborosMenuFinish80.h';s=p.read_text()
s=block(s,'inline void Sprite(','inline void ActorSides(','''inline void Banner(ImDrawList*d,Rect r,bool=false){OuroborosOriginalAssets81::Paint(d,OuroborosOriginalAssets81::Banner,r);}
inline void InkSlot(ImDrawList*d,Rect r){OuroborosOriginalAssets81::Paint(d,OuroborosOriginalAssets81::EquipmentSlot,r);}
''')
s=block(s,'inline void Rule(', '\n}\n', '''inline void Rule(ImDrawList*d,Rect r,float unit=1.f,bool knot=false){
 if(!d||r.w<=0)return;
 if(!knot){d->AddLine({r.x,r.y},{r.Right(),r.y},IM_COL32(115,117,108,180),unit);return;}
 OuroborosOriginalAssets81::Paint(d,OuroborosOriginalAssets81::NordicDivider,{r.x,r.y-5*unit,r.w,14*unit});
}''')
# block replaces up to closing function delimiter, which is now redundant.
s=s.replace('}\n\n}\n\n}', '}\n\n}')
p.write_text(s)
p=N/'OuroborosStatsPanel.cpp';s=p.read_text().replace('Screen(l,R::IdentityPortrait.target)','Screen(l,{A::Portrait.x,A::Portrait.y,A::Portrait.w,A::Portrait.h})');p.write_text(s)
p=N/'OuroborosConceptInventory62.h';s=p.read_text();s=s.replace('// The inventory\'s sculpted silverwork is sampled directly from the approved\n// illustration. Only measured static chrome is drawn: no baked content/model.', '// R81 complete original assets; approved geometry and live content owners retained.')
s=s.replace('Approved(draw,l,R::IdentityPortrait);Approved(draw,l,R::IdentityXP);','''Approved(draw,l,R::IdentityPortrait);Approved(draw,l,R::IdentityXP);
 for(const auto& r:std::array<Rect,6>{{{1124,537,115,8},{1453,537,115,8},{1145,674,412,8},{1145,718,412,3},{1145,752,412,3},{1145,792,412,8}}})OuroborosOriginalAssets81::Paint(draw,OuroborosOriginalAssets81::NordicDivider,Screen(l,r));''')
p.write_text(s)

# Every menu material owner now resolves one fixed original. Legacy config values cannot restore retired choices.
(N/'OuroborosConceptMaterial62.h').write_text('''#pragma once
namespace FUI::OuroborosConceptMaterial62 {
inline const char* Asset(){return "r81/menu-leather.png";}
}
''')
p=N/'OuroborosBookCoverSettings.h';s=p.read_text();s=block(s,'inline const OuroborosBookCoverStyles::Style& Selected() {','inline const char* ImagePath()', '''inline const OuroborosBookCoverStyles::Style& Selected(){return OuroborosBookCoverStyles::Styles[0];}
''');p.write_text(s)

# Load registry before all menu rendering modules in the two complete file:// previews.
for edition in ['Silver','Crimson']:
 p=P/f'Ouroboros_{edition}_Fix62_PC_Preview.html';s=p.read_text()
 if 'data-preview-source="original-assets-r81.js"' not in s:
  at=s.find('<script');s=s[:at]+'<script data-preview-source="original-assets-r81.js">'+(P/'original-assets-r81.js').read_text()+'</script>\n'+s[at:]
 p.write_text(s)
p=R/'authoring/sync_approved_r80.py';s=p.read_text().replace("modules={'preview-core-r45.js'", "modules={'original-assets-r81.js','book-cover-backgrounds.js','preview-core-r45.js'");s=s.replace("html=html.replace('R79 Weathered Silver','R80 Approved Menu Source')", "html=html.replace('R79 Weathered Silver','R81 Original Menu Assets').replace('R80 Approved Menu Source','R81 Original Menu Assets')");p.write_text(s)
print('R81 preview/native asset references installed. Input callbacks preserved.')
