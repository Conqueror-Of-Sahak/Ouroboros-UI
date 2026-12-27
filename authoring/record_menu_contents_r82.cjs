// Execute shipping menu owners with their shipped desktop fixture records.
// DOM storage + explicit geometry recording only; not a browser rendering.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const {Element,document:makeDocument,parse,plain}=require('./source_dom_r82.cjs');
const ROOT=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const piece=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<i)throw Error('Source boundary '+a);return s.slice(i,j)};
const mode=process.argv[2]||'journal',doc=makeDocument(),window={addEventListener(){},dispatchEvent(){}};
doc.documentElement.dataset.concept62='true';
const screen=new Element('div');screen.id='screen';screen.style.width='1280px';screen.style.height='720px';doc.body.append(screen);
const html=read('PC-Preview/Ouroboros_Silver_Fix62_PC_Preview.html');
parse(piece(html,'<section class="scene" id="scene-pause"','</section>')+'</section>',screen);
const scene=doc.getElementById('scene-pause');scene.hidden=false;
for(const id of ['unifiedNav44','mainSaves']){const n=new Element('div');n.id=id;screen.append(n);}
const addParent=doc.getElementById('pauseSide').parentElement;
if(!addParent.classList.contains('fix36-scroll-shell')){const wrap=new Element('div');wrap.className='fix36-scroll-shell';addParent.append(wrap);wrap.append(doc.getElementById('pauseSide'));}
const omitted=[];
window.OuroborosConcept62={
 ready:{then(){}},box(n,r,s=1){for(const[k,v]of ['left','top','width','height'].map((k,i)=>[k,r[i]*s+'px']))n.style.setProperty(k,v);},
 stripLegacy(){},surface(){},referenceSurface(){},placeScreen(){},sharedShell79(){},referenceNavigation(){},applySharedContent79(){},
 art(host,spec){const n=new Element('svg');n.setAttribute('data-unpainted-source82',spec.scene);host.append(n);omitted.push(spec.scene);return n;}
};
window.OuroborosQuestPreview42={tracked:new Set(['Before the Storm']),renderHUD(){}};
const context={window,document:doc,console,Set,Map,WeakMap,Promise,URL,Math,JSON,Number,String,Array,Object,Boolean,Node:{TEXT_NODE:3},CustomEvent:class{},MutationObserver:class{observe(){}},ResizeObserver:class{observe(){}},requestAnimationFrame(){},setTimeout(){},setInterval(){},clearTimeout(){},getComputedStyle:n=>n.style,notify(){},showScene(){},updatePrompts(){},refreshEngravings(){},engraveButton(){},renderInvTabs(){},updateFidelityNote(){},previewFidelity:{},navigator:{getGamepads:()=>[]},OuroborosFitted52:{arch:()=>'',housing:()=>''}};
vm.createContext(context);
for(const file of ['PC-Preview/original-assets-r81.js','PC-Preview/nordic-frame-r71.js'])vm.runInContext(read(file),context,{filename:file});
const core=read('PC-Preview/preview-core-r45.js');
const fixtures=piece(core,'const questSamples=','let current=')+core.split('\n').find(l=>l.startsWith('const saves='))+core.split('\n').find(l=>l.startsWith('function button('))+core.split('\n').find(l=>l.startsWith('function populateSaves('))+piece(core,'const pauseStatSamples46=','\nrenderPause();');
vm.runInContext(`const $=id=>document.getElementById(id);let current='pause',pauseTab=${JSON.stringify(mode==='stats'?'GENERAL STATS':mode==='journal'?'JOURNAL':'SYSTEM')},pausePage=${JSON.stringify(mode==='stats'?'General':mode==='journal'?'Before the Storm':'Save')},selectedSave=0,promptDevice='gamepad';function asset(){return ''};\n`+fixtures+piece(core,'function updatePrompts()','function setPromptDevice(')+'\nrenderPause();updatePrompts();',context,{filename:'shipping-pause-fixture82'});
if(mode==='magic'){
 const stage=new Element('div');stage.id='magicStage82';stage.style.width='1536px';stage.style.height=941*(1536/1672)+'px';screen.append(stage);
 for(const id of ['nativePage','referenceControls34','inventoryPrompts','popup']){const n=new Element('div');n.id=id;stage.append(n);if(id==='popup'||id==='inventoryPrompts')n.hidden=true;}
 vm.runInContext("current='inventory';let invTab='MAGIC';",context);
 vm.runInContext(read('PC-Preview/fix61-magic.js'),context,{filename:'PC-Preview/fix61-magic.js'});
 window.OuroborosMagic61.selectCategory(1,true);
 window.OuroborosMagic61.state.selected[0]=window.OuroborosMagic61.records[0].findIndex(r=>r.name==='Oakflesh');window.OuroborosMagic61.draw();
 const reference=read('PC-Preview/reference-layout-r34.js'),footer=reference.split('\n').find(l=>l.trimStart().startsWith('const rows=window.OuroborosStatsOverlay'));
 vm.runInContext('(function(){const magic=true;'+piece(reference,'function glyph35(key)','const tabPrompts35=')+footer+`;for(const [gamepad,keyboard,label,action]of rows){const b=document.createElement('button');b.dataset.action=action;b.innerHTML='<span class="key34">'+glyph35(gamepad)+'</span><span>'+label+'</span>';document.getElementById('referenceControls34').append(b);}})();`,context);
 const source=read('PC-Preview/concept-world-r62.js');
 vm.runInContext(source.replace('window.OuroborosConceptWorld62=','window.__recordWorld82={magic,approvedMagic80,journal,worldLayout82};window.OuroborosConceptWorld62='),context,{filename:'PC-Preview/concept-world-r62.js'});
 doc.documentElement.dataset.conceptWorldR62='MAGIC';window.__recordWorld82.magic();
}else if(mode==='journal'){
 const source=read('PC-Preview/concept-world-r62.js');
 vm.runInContext(source.replace('window.OuroborosConceptWorld62=','window.__recordWorld82={approvedMagic80,journal,worldLayout82};window.OuroborosConceptWorld62='),context,{filename:'PC-Preview/concept-world-r62.js'});
 doc.documentElement.dataset.conceptWorldR62='JOURNAL';window.__recordWorld82.journal();
}else{
 const source=read('PC-Preview/concept-system-r62.js');
 vm.runInContext(source.replace('window.OuroborosConceptSystem62=','window.__recordSystem82={installPause,installStats,installSystem,chrome82,systemLayout82};window.OuroborosConceptSystem62='),context,{filename:'PC-Preview/concept-system-r62.js'});
 window.__recordSystem82.installPause();
}
// Resolve the current module's static stylesheet defaults beneath its explicit
// important inline geometry. Pseudo-element/interactive paint is not evaluated.
const inline=new Map(doc.querySelectorAll('*').map(n=>[n,new Set(Object.keys(n.style.values))]));
const stylesheet=['journal','magic'].includes(mode)?'PC-Preview/concept-world-r62.css':'PC-Preview/concept-system-r62.css';
const referenceKeyCSS=mode==='magic'?read('PC-Preview/reference-layout-r34.js').split('\n').filter(l=>/^#referenceControls34 \.key34>svg\{/.test(l)).join('\n'):'';
const css=(referenceKeyCSS+'\n'+doc.head.querySelectorAll('style').map(n=>n.textContent).join('\n')+'\n'+read(stylesheet)).replace(/\/\*[^]*?\*\//g,'').replace(/@(?:-webkit-)?keyframes\s+[^{}]+\{(?:[^{}]|\{[^{}]*\})*\}/g,'');
for(const block of css.matchAll(/([^{}]+)\{([^{}]+)\}/g)){
 const selector=block[1].trim();if(selector.includes('@')||/%|^(?:from|to)$|::|:before|:after|:hover|:focus|:active|:first-line/.test(selector))continue;
 for(const n of doc.querySelectorAll(selector))for(const d of block[2].split(';')){const i=d.indexOf(':');if(i>0){const k=d.slice(0,i).trim(),v=d.slice(i+1).replace(/!important/g,'').trim(),keys=inline.get(n);const shorthand=['padding','margin','border','background','font'].some(p=>k.startsWith(p+'-')&&keys?.has(p)&&(p!=='border'||!k.endsWith('radius')));if(!keys?.has(k)&&!shorthand)n.style.setProperty(k,v);}}
}
const shell=mode==='magic'?doc.getElementById('magicStage82'):doc.querySelector('#scene-pause .pause-shell');
// Sources explicitly replace the generic header and level rail for these modes.
if(mode!=='journal')for(const n of shell.querySelectorAll('.pause-head,.pause-level'))n.style.display='none';
const sources=['PC-Preview/preview-core-r45.js','PC-Preview/concept-world-r62.js','PC-Preview/concept-world-r62.css','PC-Preview/concept-system-r62.js','PC-Preview/concept-system-r62.css','PC-Preview/original-assets-r81.js','authoring/shared-menu-layout-r79.json'];
if(mode==='magic')sources.push('PC-Preview/fix61-magic.js','PC-Preview/reference-layout-r34.js');
process.stdout.write(JSON.stringify({label:'Static source execution of actual menu functions and shipped sample records; not browser/Skyrim',mode,unit:mode==='magic'?1536/1672:mode==='journal'?1280/1672:720/941,sources,dom:plain(shell),layout:['journal','magic'].includes(mode)?window.__recordWorld82.worldLayout82[mode]:window.__recordSystem82.systemLayout82,omittedLegacyPaintCalls:[...new Set(omitted)]}));
