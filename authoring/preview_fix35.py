"""Bring the retained eight-scene PC simulation up to the Fix35 artwork.

Native input/Skyrim execution is deliberately not emulated or claimed here.
The baked label layers and frame exports are the production asset bytes.
"""
from pathlib import Path
import base64,re
from build_movies import Art

KEYS=('backpack','spells','skills','effects','continue','new_game','load','quit',
      'journal','general_stats','system')

STYLE=r'''
<style id="fix35-pc-preview">
.top-actions .material-picker{display:flex;gap:6px;align-items:center;font-size:12px}
.material-picker select{color:white;background:#201a21;border:1px solid #754052;border-radius:5px;padding:7px}
#scene-main .main-actions{display:block;inset:0;pointer-events:none}
#scene-main .main-actions button{position:absolute;top:622px;width:253.44px;height:55.04px;pointer-events:auto;padding:0}
#scene-main .main-actions button:nth-child(1){left:81.3px}
#scene-main .main-actions button:nth-child(2){left:369.3px}
#scene-main .main-actions button:nth-child(3){left:657.3px}
#scene-main .main-actions button:nth-child(4){left:945.3px}
#scene-main #mainLoad{top:310px}
#scene-main .game-version{bottom:15px}
#screen .engraved-button{position:relative;isolation:isolate;background:none!important;border:0!important;box-shadow:none!important;color:transparent!important;text-shadow:none!important;overflow:visible}
#screen .engraved-button:before,#screen .engraved-button:after{display:none!important}
#screen .engraved-button>img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
#screen .engraved-button>.engraved-pressed{visibility:hidden}
#screen .engraved-button>.engraved-glow{opacity:0;transition:opacity .12s linear}
#screen .engraved-button.active>.engraved-glow{opacity:.72}
#screen .engraved-button:focus-visible>.engraved-glow{opacity:.72}
#screen .engraved-button:hover>.engraved-glow{opacity:.38;transform:translateY(var(--press-shift))}
#screen .engraved-button.active:hover>.engraved-glow{opacity:.72}
#screen .engraved-button:hover>.engraved-normal,#screen .engraved-button.held>.engraved-normal{visibility:hidden}
#screen .engraved-button:hover>.engraved-pressed,#screen .engraved-button.held>.engraved-pressed{visibility:visible}
#screen .engraved-button.held>.engraved-glow{transform:translateY(var(--press-shift))}
#scene-main .main-actions .engraved-button{position:absolute}
#scene-questart .quest-card h2{left:32%;width:36%;font-size:17px;line-height:1.2;top:50%;transform:translateY(-50%)}
#scene-pause .pause-right .quest-heading h2{left:32%;width:36%;top:50%;transform:translateY(-50%);white-space:normal;font-size:20px}
#scene-pause .pause-sidebar{overflow-y:auto;overscroll-behavior:contain}
#scene-questart .quest-card{cursor:pointer}
#scene-questart .quest-card:focus-visible{outline:1px solid #c1a29f;outline-offset:2px}
#scene-inventory .bag-item:after,#scene-inventory .bag-item:focus-visible:after{display:none}
#scene-inventory .bag-item>.selection-outline{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:none;pointer-events:none}
#scene-inventory .bag-item:hover>.selection-outline,#scene-inventory .bag-item.active>.selection-outline,#scene-inventory .bag-item:focus-visible>.selection-outline{display:block}
#scene-inventory .equip-slot:not([data-kind=ring]) .equip-visual:after{border:0;filter:brightness(.8);background:var(--equipment-housing) center/100% 100% no-repeat}
#scene-inventory .equip-slot .equip-visual img{opacity:.4;width:78%;height:82%}
#scene-inventory .side-stats:before{background:var(--equipment) center/cover;opacity:.4}
/* These are the same slim rails and their source aspect, including at 4K. */
#scene-inventory .stat-content>.rule,#scene-inventory .stat-content>.gold-row:before{background:var(--divider-vine) left center/125.230769px 8px repeat-x}
</style>
'''

SCRIPT=r'''
// Fix35: accessible native-label stand-ins retain their original click handlers;
// visible lettering comes only from the three production baked image layers.
function engraveButton(b,key){
 if(b.dataset.engraved===key)return;
 b.dataset.engraved=key;b.classList.add('engraved-button');
 b.setAttribute('aria-label',b.textContent.trim());b.textContent='';
 for(const [kind,suffix] of [['normal',''],['pressed','_hover'],['glow','_glow']]){
  const img=document.createElement('img');img.className='engraved-'+kind;
  img.src=asset('ouroboros_label_'+key+suffix+'_v035.png');img.alt='';img.setAttribute('aria-hidden','true');b.append(img);
 }
 const fitPress=()=>b.style.setProperty('--press-shift',Math.min(b.clientWidth/800,b.clientHeight/200)*4+'px');
 new ResizeObserver(fitPress).observe(b);fitPress();
 b.addEventListener('pointerdown',()=>b.classList.add('held'));
 b.addEventListener('pointerup',()=>b.classList.remove('held'));
 b.addEventListener('pointerleave',()=>b.classList.remove('held'));
 b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')b.classList.add('held')});
 b.addEventListener('keyup',()=>b.classList.remove('held'));
 b.addEventListener('blur',()=>b.classList.remove('held'));
 b.addEventListener('click',()=>{
  const glow=b.querySelector('.engraved-glow'),alpha=Number(getComputedStyle(glow).opacity);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)glow.animate([{opacity:Math.min(1,alpha+.28)},{opacity:alpha}],{duration:240});
 });
}
function refreshEngravings(){
 document.querySelectorAll('.main-actions button').forEach(b=>engraveButton(b,b.dataset.main==='new'?'new_game':b.dataset.main));
 for(const id of ['inventoryTabs','pauseTabs'])$(id).querySelectorAll('button').forEach(b=>engraveButton(b,b.textContent.trim().toLowerCase().replaceAll(' ','_')));
}
const questSamples=[
 ['Main','Before the Storm','Talk to the Jarl of Whiterun','Riverwood is in danger. The Jarl needs to hear what happened at Helgen.'],
 ['Main','Bleak Falls Barrow','Retrieve the Dragonstone','Farengar has asked for an ancient stone tablet from Bleak Falls Barrow.'],
 ['MagesGuild','Good Intentions','Speak with Quaranir','Ancano interrupted my conversation with Tolfdir to insist that I speak with someone claiming to be from the Psijic Order, who is waiting in the Arch-Mage’s quarters in the College.'],
 ['ThievesGuild','Loud and Clear','Speak to Brynjolf','Sample journal entry for the Thieves Guild.'],
 ['DarkBrotherhood','Innocence Lost','Speak to Aventus Aretino','Sample journal entry for the Dark Brotherhood.'],
 ['Companion','Take Up Arms','Speak to Kodlak Whitemane','Sample journal entry for the Companions.'],
 ['Favor','A Few Words with You','Speak to the quest giver','Sample favor entry.'],
 ['Daedric','The Black Star','Visit the Shrine of Azura','Sample Daedric journal entry.'],
 ['Misc','The Golden Claw','Find the owner of the Golden Claw','A strange claw may be the key to a forgotten door.'],
 ['Misc','Miscellaneous','Speak to the people of Whiterun','Explore the holds and discover work along the road.'],
 ['CivilWar','Joining the Legion','Speak to General Tullius','Sample Civil War entry; both original faction ornaments are retained.'],
 ['DLC01','Awakening','Investigate Dimhollow Crypt','Sample Dawnguard entry; the two distinct original ornaments are retained.'],
 ['DLC02','Dragonborn','Read the cultists’ orders','Sample Dragonborn journal entry.']
];
function questSample(){return questSamples.find(q=>q[1]===pausePage)||questSamples[0]}
'''

END_SCRIPT=r'''
refreshEngravings();
for(const id of ['inventoryTabs','pauseTabs'])new MutationObserver(()=>{
 $(id).querySelectorAll('button:not([data-engraved])').forEach(b=>engraveButton(b,b.textContent.trim().toLowerCase().replaceAll(' ','_')));
}).observe($(id),{childList:true});
document.querySelectorAll('.quest-card').forEach(card=>{
 card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label','Open '+card.querySelector('h2').textContent+' journal sample');
 const open=()=>{pauseTab='JOURNAL';pausePage=(questSamples.find(q=>q[0]===card.dataset.quest)||questSamples[0])[1];renderPause();showScene('pause')};
 card.onclick=open;card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}};
});
$('materialMode').value=DATA.previewBuild.material;
$('materialMode').onchange=()=>{
 const name=$('materialMode').value,label=name==='silver'?'Silver':'Crimson';
 location.href='Ouroboros_'+label+'_Fix35_PC_Preview.html#'+current;
};
const requested=location.hash.slice(1);if(screens.some(([key])=>key===requested))showScene(requested);
'''


def update(html,data,art,variant):
    from build_preview import uri,as_svg
    assets=data['assets']
    # Every new bitmap is read from the selected installed material folder.
    for key in KEYS:
        for suffix in ('','_hover','_glow'):
            name=f'ouroboros_label_{key}{suffix}_v035.png'
            assets[name]=uri((art/name).read_bytes(),'image/png')
    data['previewBuild']={'version':35,'material':variant}
    assets['CAROLING.TTF']=uri((Path(__file__).parent/'fonts/OuroborosCrimson-Engraved-v0.2.ttf').read_bytes(),'font/ttf')
    # Original rectangular sample footprints; real native masks remain in C++.
    bitmap=uri((art/'ouroboros_housing_rail_v035.png').read_bytes(),'image/png')
    for w in range(1,7):
        for h in range(1,7):
            width,height=w*42.75,h*42.75;t=3.0;step=t*814/52
            # Same per-rail compositing as native RasterRail, at 153/255.
            svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}"><defs><pattern id="h" width="{step}" height="{t}" patternUnits="userSpaceOnUse"><image href="{bitmap}" width="{step}" height="{t}"/></pattern><pattern id="v" width="{t}" height="{step}" patternUnits="userSpaceOnUse"><image href="{bitmap}" width="{step}" height="{t}" transform="translate({t} 0) rotate(90)"/></pattern></defs><rect width="{width}" height="{t}" fill="url(#h)" opacity=".6"/><rect y="{height-t}" width="{width}" height="{t}" fill="url(#h)" opacity=".6"/><rect width="{t}" height="{height}" fill="url(#v)" opacity=".6"/><rect x="{width-t}" width="{t}" height="{height}" fill="url(#v)" opacity=".6"/></svg>'''
            assets[f'fix35_selection_{w}x{h}.svg']=uri(svg)
    for kind,w,h in [('amulet',55.39,69.68),('head',80.4,85.76),('weapon',64.32,143.48),('body',85.76,149.59),('shield',78.61,140.43),('gaunt',73.25,52.76),('boots',80.4,71.94)]:
        a=Art();assets['fix35_equipment_'+kind+'.svg']=uri(as_svg(a,w,h,a.frame((0,w,0,h),min(12,w*.23,h*.23)/1.55)))
    # A Fix35 preview already has these handlers. Refresh only its assets so
    # rebuilding Fix36 cannot register duplicate controls or declarations.
    if '<style id="fix35-pc-preview">' in html:
        return html
    # Install the exact source layers and retain each existing event handler.
    html=html.replace('</head>',STYLE+'</head>',1)
    html=html.replace('<div class="top-actions">','<div class="top-actions"><label class="material-picker">Material <select id="materialMode" aria-label="Material"><option value="crimson">Crimson</option><option value="silver">Silver</option></select></label>',1)
    html=html.replace("let current='main'",SCRIPT+"\nlet current='main'",1)
    html=html.replace("showScene('inventory');updatePrompts();fit();installXPValues();", "showScene('inventory');updatePrompts();fit();installXPValues();\n"+END_SCRIPT,1)
    html=html.replace("img.alt=q.name+' translucent crimson watermark'", "img.alt=q.name+' original quest knotwork'")
    html=html.replace('11 native category insignia · Centered translucent pointed-arch watermarks.','11 original quest ornament pairs · Select a pair to open its journal sample.')
    html=html.replace("['Before the Storm','Bleak Falls Barrow','The Golden Claw','Miscellaneous']",'questSamples.map(q=>q[1])')
    html=html.replace("(pausePage==='Before the Storm'||pausePage==='Bleak Falls Barrow'?'Main':'Misc')",'questSample()[0]')
    html=re.sub(r"const details=\{'Before the Storm':.*?\}\[pausePage\];",'const details=questSample().slice(2);',html,count=1,flags=re.S)
    html=html.replace("const im=document.createElement('img');im.src=asset(img);", "const selection=document.createElement('img');selection.className='selection-outline';selection.src=asset('fix35_selection_'+w+'x'+h+'.svg');selection.alt='';b.append(selection);\n const im=document.createElement('img');im.src=asset(img);",1)
    html=html.replace("visual.style.cssText='--equip-width:'", "visual.style.setProperty('--equipment-housing','url(\"'+asset('fix35_equipment_'+kind+'.svg')+'\")');\n visual.style.cssText+='--equip-width:'",1)
    html=html.replace('CRIMSON RELIC <b>FIX 33</b>',f'OUROBOROS {variant.upper()} <b>FIX 35 PC</b>')
    html=html.replace('Ouroboros UI · Fix 33 preview',f'Ouroboros {variant.title()} · Fix 35 PC preview')
    return html
