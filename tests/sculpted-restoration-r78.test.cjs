'use strict';
// Executes production layout functions against small DOM fixtures. This is a
// content/geometry regression check, not a browser render or visual sign-off.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const inventory=JSON.parse(read('authoring/concept-inventory-r62.json'));
class Node{
 constructor(tag='div',text=''){this.tag=tag;this.textContent=text;this.style={};this.dataset={};this.attrs={};this.children=[];this.selectors=new Map();this.classList={contains:x=>this.active&&x==='active'};}
 setAttribute(k,v){this.attrs[k]=String(v)} getAttribute(k){return this.attrs[k]}
 append(...n){for(const a of n){a.parent=this;this.children.push(a)}} prepend(...n){this.children.unshift(...n)}
 replaceChildren(...n){this.children=n} remove(){this.removed=true;if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this)}
 bind(s,...n){this.selectors.set(s,n);return this}
 querySelectorAll(s){if(this.selectors.has(s))return this.selectors.get(s);const m=s.match(/^\[data-original-stat78="([^"]+)"\]$/);return m?this.children.filter(n=>n.dataset.originalStat78===m[1]):[]}
 querySelector(s){return this.querySelectorAll(s)[0]||null} get childNodes(){return this.children}
}
const set=(n,p,v)=>{if(n)n.style[p]=String(v)},box=(n,r)=>{if(n)n.rect=Array.from(r)},type=(n,p)=>{if(n)n.font=p};
function production(file,start,end,context){const source=read(file);const a=source.indexOf(start),b=source.indexOf(end,a);assert(a>=0&&b>a);vm.createContext(context);vm.runInContext(source.slice(a,b),context);return context;}
test('identity refresh keeps sculpted metal and all fourteen original emblems with full live captions',()=>{
 const nodes=new Map(),add=(id,value='')=>{const n=new Node('span',value);nodes.set(id,n);return n};
 const host=add('characterIdentity'),legacy=new Node();host.bind('[data-stat-icon77]',legacy);
 const keys=['health','magicka','stamina','armor','damage','carry','fire','frost','shock','poison','regen_health','regen_magicka','regen_stamina','gold'];
 for(const k of keys){const pool=keys.indexOf(k)<3;add('characterIdentity'+(pool?'Label-':'StatLabel-')+k);add('characterIdentity'+(pool?'Value-':'Stat-')+k,k==='gold'?'2,864':'100');}
 for(const k of ['Name','Race','Level','XPText','PortraitFrame','XP'])add('characterIdentity'+k,'Dovahkiin');
 const calls=[],A={art(host,o){calls.push(o);return new Node().bind('mask',new Node('mask'))}};
 const ctx=production('PC-Preview/concept-inventory-r62.js','function identity(){','function party(){',{
  $:id=>nodes.get(id),D:inventory,A,F:1,rect:box,write:set,element:()=>new Node(),document:{createElement:t=>new Node(t)},
  text(n,r,parent,size){if(n){n.rect=Array.from(r);n.font=size;}}
 });ctx.identity();ctx.identity();
 assert.equal(calls.filter(c=>c.key==='protected-stats78').length,2);
 assert.equal(host.children.filter(n=>n.dataset.originalStat78).length,14,'no glyph duplication after refresh');
 for(const k of keys){const n=nodes.get('characterIdentity'+(keys.indexOf(k)<3?'Label-':'StatLabel-')+k);assert.equal(n.style.opacity,'1');assert(n.rect[2]>=69);assert(!n.textContent.includes('…'));assert(!n.textContent.includes('...'));}
 assert.equal(nodes.get('characterIdentityStatLabel-carry').textContent,'CARRY SLOTS');
 assert.equal(nodes.get('characterIdentityStatLabel-gold').textContent,'SEPTIMS');
 assert.notEqual(nodes.get('characterIdentityValue-health').style.color,nodes.get('characterIdentityValue-magicka').style.color);
});
test('first Magic school remains highlighted; unchecked favourites and the single archive count remain visible',()=>{
 const page=new Node(),categories=new Node(),names=new Node(),info=new Node(),filter=new Node(),input=new Node(),span=new Node('span','Favourites only'),archive=new Node('button','Forgotten (0)(0)'),first=new Node();
 first.dataset.magicCategory='0';first.active=true;first.bind(':scope>span,:scope>.category-icon62',new Node('span'));
 page.bind('.magic61-categories',categories).bind('.magic42-names',names).bind('.magic42-info',info);
 categories.bind('.magic61-category',first);names.bind('.magic61-filter',filter).bind('.magic62-archive',archive);filter.bind('input',input).bind('span',span);
 const api={spellManager:{forgotten:new Set()},state:{tab:0},records:[[]]},calls=[];
 const ctx=production('PC-Preview/concept-world-r62.js','function fidelityMagic63(effect){','function footerMagic(effect){',{
  $:()=>page,window:{OuroborosMagic61:api},q:(s,n)=>n?.querySelector(s),qa:(s,n)=>n?.querySelectorAll(s)||[],set,box,type,K:1,
  text(n,v){if(n){n.textContent=v;n.replaceChildren();}},art(...args){calls.push(args);return new Node()},referenceWell63:()=>new Node(),magicContours71:{schools:[],names:[],info:[]},magicPreview73:[],D:{createElement:()=>new Node()}
 });ctx.fidelityMagic63(false);
 assert.equal(input.style.opacity,'1');assert.equal(span.style.opacity,'1');assert.equal(archive.textContent,'Forgotten (0)');
 assert(calls.some(a=>a[0]===first&&a[5]==='reference63-selected'));
 api.spellManager.forgotten=new Set([1,2,3,4]);ctx.fidelityMagic63(false);assert.equal(archive.textContent,'Forgotten (4)');assert.equal(archive.children.length,0);
});
test('perk refresh restores readable headings, values and original badges without hiding live content',()=>{
 const host=new Node(),rail=new Node(),tree=new Node(),detail=new Node(),row=new Node(),label=new Node('span','ONE-HANDED'),level=new Node('b','56'),title=new Node('span','ONE-HANDED 56'),h2=new Node('h2'),node=new Node('button'),nodeLabel=new Node('span','Savage Strike'),icon=new Node('i'),description=new Node('p','Standing power attacks do 25% bonus damage.');
 row.dataset.skillName='One-Handed';row.bind('span',label).bind('b',level);rail.bind('button',row);h2.bind('.perk62-title-text',title);tree.bind('h2',h2).bind('.concept62-perk-node',node);node.dataset.perkName='Savage Strike';node.bind('span',nodeLabel).bind('.perk62-node-icon',icon);detail.bind('.perk62-description',description);
 host.bind('h2,h3,h4,p,button,span,b,i',row,label,level,title,node,nodeLabel,description);
 const calls=[],ctx=production('PC-Preview/concept-world-r62.js','function fidelityPerks63(host,rail,tree,detail){','// R64 offline preview',{
  q:(s,n)=>n?.querySelector(s),qa:(s,n)=>n?.querySelectorAll(s)||[],set,type,box,K:1,perkSelection:'One-Handed',perkNode:'Savage Strike',make:()=>new Node(),socketContour63:r=>r,
  art(...a){calls.push(a);return new Node()}
 });ctx.fidelityPerks63(host,rail,tree,detail);
 for(const n of [label,level,title,nodeLabel,description])assert.equal(n.style.opacity,'1');
 assert(calls.some(a=>a[5]==='protected-constellation78'));assert(calls.some(a=>a[0]===node&&a[5]==='protected-perk-node78'));
 assert.equal(icon.style.display,'none','source badge owns its original icon exactly once');
 assert(nodeLabel.rect[1]>=node.rect[3],'caption is below the badge');
});
test('all school emblems and skill glyphs retain a complete useful silhouette, not just a stray highlight',()=>{
 const data=JSON.parse(read('authoring/glyph-masks-r78.json'));
 assert.equal(data.schools.length,9);assert.equal(data.skills.length,18);
 for(const [kind,items]of Object.entries(data))for(const [i,g]of items.entries()){
  const pts=g.keep.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const area=g.keep.reduce((sum,p)=>sum+Math.abs(p.reduce((s,a,j)=>{const b=p[(j+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0))/2,0);
  assert(area>(kind==='schools'?400:180),kind+' '+i+' missing emblem');
  assert(Math.max(...xs)-Math.min(...xs)>g.rect[2]*.45);assert(Math.max(...ys)-Math.min(...ys)>g.rect[3]*.40);
 }
});
test('generic frame replacement never captures stat sculpture, badges, icons or main-menu artwork',()=>{
 const c={window:{},document:{documentElement:{dataset:{}},createElementNS:(_,t)=>new Node(t)}};vm.createContext(c);vm.runInContext(read('PC-Preview/nordic-frame-r71.js'),c);const api=c.window.OuroborosNordicFrame71;
 for(const [scene,key,r]of [['02_Inventory','protected-stats78',inventory.stats.rect],['02_Inventory','protected-party78',[182,89,635,146]],['04_Perk_Tree','protected-perk-node78',[948,443,112,111]],['03_Magic','world-icon',[101,439,73,54]],['01_Main_Menu_Load','chrome',[0,0,1672,941]]])assert.equal(api.chrome(new Node(),{scene,key,rect:r}),null);
});
