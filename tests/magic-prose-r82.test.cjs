// Exercise the shipping preview's measured pagination and its existing draw
// callback. DOM doubles verify bounds/data, not browser or Scaleform rendering.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {Element,document:makeDocument}=require('../authoring/source_dom_r82.cjs');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const source=read('PC-Preview/concept-world-r62.js'),generator=read('PC-Preview/fix61-magic.js');
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j);};
const doc=makeDocument(),makeElement=doc.createElement.bind(doc),K=1536/1672;
// Nonuniform advances ensure wrapping is measured rather than character-counted.
const measure=s=>Array.from(s).reduce((w,c)=>w+(c==='W'?22:c==='i'?6:c===' '?7:12),0);
doc.createElement=tag=>{const n=makeElement(tag);if(tag==='canvas')n.getContext=()=>({measureText:s=>({width:measure(s)*K})});return n;};
const context={document:doc,window:{},getComputedStyle:()=>({fontFamily:'Test Serif'}),Set,Map,WeakMap,Math,Number,String,Array,Object,
 esc:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')};
vm.createContext(context);
vm.runInContext(slice(source,'const D=','const legacy=')+slice(source,'let proseCanvas82;','function approvedMagic80('),context);
context.window.OuroborosConceptWorld62={descriptionPages82:context.descriptionPages82};
vm.runInContext(generator.split('\n').find(l=>l.startsWith('function description(')),context);

const long='Wide Wards resist frost and shock while nearby allies recover. '.repeat(40)+'Last sentence remains reachable.';
for(const tab of [0,1,2,3]){
 const pages=context.descriptionPages82(long,tab,measure),height=tab===3?150:110;
 assert.ok(pages.length>2);
 assert.equal(pages.join(' ').replace(/\s+/g,' '),long.replace(/\s+/g,' '));
 for(const page of pages){assert.ok(page.split('\n').length*22*1.4<=height-28);for(const line of page.split('\n'))assert.ok(measure(line)<=477);}
}
const longWord='W'.repeat(130)+'界😀'.repeat(80),wordPages=context.descriptionPages82(longWord,0,measure);
assert.equal(wordPages.join('').replace(/\n/g,''),longWord,'Long unbroken Unicode text must keep every code point');
for(const page of wordPages)for(const line of page.split('\n'))assert.ok(measure(line)<=477);
assert.equal(context.descriptionPages82('Short description.',0,measure).length,1);

const info=new Element('div');doc.body.append(info);
const api={state:{tab:0,selected:[0,0,0,0],description:0},records:[[{description:long}],[],[],[]],draw(){
 context.state=this.state;info.innerHTML=context.description(this.records[this.state.tab][0],0,0);context.fitMagicProse82(info,this,this.state.tab===3);
}};
api.draw();
const full=context.descriptionPages82(long,0,measure),seen=[];
for(let i=0;i<full.length;i++){
 assert.equal(api.state.description,i);seen.push(info.querySelector('.magic42-prose').textContent);
 const prose=info.querySelector('.magic42-prose'),pager=info.querySelector('.magic42-prose-pages');
 const bottom=n=>(parseFloat(n.style.top)+parseFloat(n.style.height))/K;
 assert.ok(bottom(prose)<=parseFloat(pager.style.top)/K+.001);
 assert.ok(180+bottom(pager)<=800.001,'Description pager must finish before the footer at y804');
 const next=pager.querySelector('[data-description="1"]');assert.equal(next.disabled,i===full.length-1);
 if(i<full.length-1)next.onclick();
}
assert.equal(seen.join(' ').replace(/\s+/g,' '),long.replace(/\s+/g,' '));
info.querySelector('[data-description="-1"]').onclick();assert.equal(api.state.description,full.length-2);
api.records[0][0]={description:'Short description.'};api.state.description=0;api.draw();
assert.equal(info.querySelector('.magic42-prose-pages'),null);
assert.equal(info.querySelector('.magic42-prose').textContent,'Short description.');
console.log('R82 Magic prose: measured pages preserve all words and Unicode; every page reachable through the existing draw callback; pager stays above the footer; short descriptions retain full space.');
