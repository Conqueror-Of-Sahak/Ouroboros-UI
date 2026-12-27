/* Execute shipping geometry, renderer and route handlers with recording DOM adapters. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const L=JSON.parse(read('authoring/approved-inventory-layout-r79.json'));
const APPROVED79=JSON.parse(read('authoring/original-assets-r81.json'));
function func(file,name){const s=read(file),a=s.indexOf('function '+name+'('),tail=s.slice(a+1).search(/\n\s*(?:async )?function /),b=tail<0?-1:a+1+tail;assert(a>=0);return s.slice(a,b<0?s.length:b);}
function run(source,context){vm.createContext(context);vm.runInContext(source,context);return context;}
const profiles=JSON.parse(read('PC-Preview/concept-art-r62.js').split('const referenceNavigationProfiles63=')[1].split(';const referencePerimeters64=')[0]);
const scenes=Object.keys(profiles),near=(a,b)=>assert(Math.abs(a-b)<.00001,`${a} != ${b}`);
class Node{
 constructor(tag='div'){this.tag=tag;this.attrs={};this.dataset={};this.children=[];this.style={getPropertyValue:k=>this.style[k]||'',setProperty:(k,v)=>this.style[k]=String(v)};this.hidden=false;this.inert=false;}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='class')this.className=v;}
 getAttribute(k){return this.attrs[k]??null;}
 removeAttribute(k){delete this.attrs[k];}
 append(...ns){for(const n of ns){n.parentElement=this;this.children.push(n);}}
 prepend(n){n.parentElement=this;this.children.unshift(n);}
 replaceChildren(...ns){this.children=[];this.append(...ns);}
 remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(n=>n!==this);this.parentElement=null;}
 querySelector(s){return this.querySelectorAll(s)[0]||null;}
 querySelectorAll(s){if(s.includes(','))return s.split(',').flatMap(x=>this.querySelectorAll(x.trim()));const direct=s.startsWith(':scope>');s=s.replace(':scope>','');const match=n=>{const [tag,...cls]=s.split('.');return (!tag||tag===n.tag)&&cls.every(c=>String(n.className||'').split(' ').includes(c));};const out=[];for(const n of this.children){if(match(n))out.push(n);if(!direct)out.push(...n.querySelectorAll(s));}return out;}
 getBoundingClientRect(){return{width:parseFloat(this.style.width)||570.724852,height:parseFloat(this.style.height)||77.952663};}
 focus(){this.focused=true;}
}
function harness(){
 const host=new Node('nav'),bar=new Node(),title=new Node('span');bar.className='unified-tabs44';title.className='menu-title45';host.append(bar,title);
 const actions=[];for(let i=0;i<6;i++){const b=new Node('button');b.onclick=()=>actions.push(i);bar.append(b);}
 for(const name of ['prev','next']){const b=new Node('button');b.className='shoulder44 '+name;const cap=new Node();cap.className='shoulder-caption';b.append(cap,new Node('kbd'));host.append(b);}
 const mode={value:'gamepad'},doc={documentElement:{dataset:{}},createElement:tag=>new Node(tag),createElementNS:(_,tag)=>new Node(tag)};
 const a={box:(n,r,scale=1)=>{for(const [i,k]of ['left','top','width','height'].entries())n.style.setProperty(k,r[i]*scale+'px');},placeScreen(n,r){this.box(n,r);},stripLegacy(){},sharedShell79(){}};
 const original=run(read('PC-Preview/original-assets-r81.js'),{window:{},document:doc}).window.OuroborosOriginal81;
 const ctx=run(['write','rect','element','approvedGeometry79','inventoryTab79','navigationLayout79','nav'].map(n=>func('PC-Preview/concept-inventory-r62.js',n)).join('\n'),{L,APPROVED79,A:a,F:1,NS:'svg',$:id=>id==='unifiedNav44'?host:id==='promptMode'?mode:null,document:doc,window:{OuroborosOriginal81:original,OuroborosUnified44:{activeIndex:()=>ctx.selected}},selected:0});
 return{ctx,host,bar,mode,actions};
}
test('all routes raise the selected tab without stretching its dimensions',()=>{
 const ctx=run(func('PC-Preview/concept-inventory-r62.js','navigationLayout79'),{L});
 const original=JSON.parse(JSON.stringify(ctx.navigationLayout79()));
 for(const [route,profile]of Object.entries(profiles))for(let active=0;active<6;active++){
  const out=JSON.parse(JSON.stringify(ctx.navigationLayout79(profile.rim.body,active)));
  assert.deepEqual(out.rect,L.nav.rect);
  for(let i=0;i<6;i++){const base=L.nav.tabs[i].rect,actual=out.tabs[i].rect;near(actual[0],base[0]);near(actual[2],base[2]);near(actual[1],base[1]-(i===active?L.nav.selectedLift:0));near(actual[3],base[3]);near(actual[1]+actual[3],base[1]+base[3]-(i===active?L.nav.selectedLift:0));const icon=L.nav.tabs[i].iconRect;assert.deepEqual(out.tabs[i].iconRect,[icon[0],icon[1]-(i===active?L.nav.selectedLift:0),icon[2],icon[3]]);}
 }
});
test('shared renderer restores visible clickable tabs, selected state and both prompt styles on every route',()=>{
 const {ctx,host,bar,mode,actions}=harness();const handlers=bar.children.map(b=>b.onclick);
 for(const b of bar.children){const stale=new Node('img');stale.className='inventory-icon79';b.append(stale);}
 for(const [scene,profile]of Object.entries(profiles))for(const device of ['gamepad','keyboard']){
  ctx.selected=Math.min(scenes.indexOf(scene),5);mode.value=device;bar.inert=true;bar.setAttribute('aria-hidden','true');
  ctx.nav({scene,rim:profile.rim});assert.equal(host.dataset.sharedIcons79,'true');assert(!bar.inert);assert.equal(bar.getAttribute('aria-hidden'),null);
  bar.children.forEach((b,i)=>{
   assert.equal(b.onclick,handlers[i]);assert.equal(b.getAttribute('aria-selected'),String(i===ctx.selected));assert.equal(b.tabIndex,i===ctx.selected?0:-1);
   assert.equal(b.querySelectorAll('svg.inventory-tab79').length,1);assert.equal(b.querySelectorAll('img.inventory-icon79').length,0);assert(parseFloat(b.style.width)>50);
   const marker=b.querySelector('line.nav-selection79');assert(marker);assert.equal(marker.getAttribute('visibility'),i===ctx.selected?'visible':'hidden');
   const paint=b.querySelector('svg.inventory-tab79'),images=paint.querySelectorAll('image');
   assert.equal(images.length,1);const image=images[0],asset=APPROVED79.assets['tab-'+L.nav.tabs[i].id];
   assert(image.getAttribute('href').endsWith('/'+asset.asset));
   assert.equal(image.getAttribute('preserveAspectRatio'),'xMidYMid meet');
   near(+image.getAttribute('width')/+image.getAttribute('height'),asset.size[0]/asset.size[1]);
   assert(fs.existsSync(path.resolve(root,'PC-Preview',image.getAttribute('href'))));
   b.onclick();
  });
  for(const [i,side]of ['prev','next'].entries()){const b=host.querySelector('.shoulder44.'+side),key=b.querySelector('kbd');assert(!key.hidden);assert.equal(key.textContent,device==='gamepad'?(i?'RB':'LB'):(i?'›':'‹'));assert(parseFloat(b.style.width)>30);assert(key.style.border.endsWith('solid #9f9d95'));}
 }
 assert.equal(actions.length,96);
});
test('selected tabs move upward with identical artwork dimensions',()=>{
 const {ctx}=harness();
 for(let i=0;i<6;i++){
  const idle=ctx.navigationLayout79(L.rects.outerFrame,i?0:1).tabs[i].rect,raised=ctx.navigationLayout79(L.rects.outerFrame,i).tabs[i].rect;
  const a=new Node('svg'),b=new Node('svg');ctx.inventoryTab79(a,idle,i);ctx.inventoryTab79(b,raised,i);
  const old=a.children[0],next=b.children[0];
  near(+old.getAttribute('width'),+next.getAttribute('width'));near(+old.getAttribute('height'),+next.getAttribute('height'));
  near(+next.getAttribute('y'),+old.getAttribute('y')-L.nav.selectedLift);
 }
});
test('reference navigation sends each route to the same renderer, including System and MCM',()=>{
 let rendered=[],visible=0,modal=0;const host={};const ctx=run(func('PC-Preview/concept-art-r62.js','referenceNavigation'),{referenceNavigationProfiles63:profiles,document:{getElementById:()=>host},window:{OuroborosConceptInventory62:{navigation79:o=>{rendered.push(o);return host;}}},navigationVisibility63:()=>visible++,queueNavigationModal63:()=>modal++});
 for(const scene of scenes)assert.equal(ctx.referenceNavigation({scene}),host);
 assert.equal(rendered.length,8);assert.equal(visible,8);assert.equal(modal,8);assert.deepEqual(rendered.map(o=>o.scene),scenes);
});
test('keyboard navigation focuses the visible destination icon, with all original handlers preserved',()=>{
 const source=read('PC-Preview/unified-menu-r44.js'),a=source.indexOf("nav.addEventListener('keydown'"),b=source.indexOf("window.addEventListener('keydown'",a);let handler,selected;
 assert(source.includes('#unifiedNav44 :focus-visible{outline:1px solid #cfc4a1;outline-offset:-1px}'));
 const buttons=Array.from({length:6},()=>new Node('button'));const ctx={nav:{dataset:{sharedIcons79:'true',concept64SourceScene:'08_System_Load'},addEventListener:(_,cb)=>handler=cb},buttons,shoulders:[{b:new Node('button')},{b:new Node('button')}],document:{activeElement:buttons[5]},activeIndex:()=>5,select:i=>selected=i};
 buttons.forEach(n=>n.closest=()=>null);run(source.slice(a,b),ctx);
 handler({key:'ArrowRight',preventDefault(){},stopPropagation(){}});assert.equal(selected,0);assert(buttons[0].focused);
 handler({key:'End',preventDefault(){},stopPropagation(){}});assert.equal(selected,5);assert(buttons[5].focused);
});
test('player portrait fallback is an actual face and capture never reinstates the old full panel',()=>{
 const ctx=run(func('PC-Preview/fix43-party.js','samplePortrait79').split('\nbook.images.set')[0],{window:{}});
 assert.equal(ctx.samplePortrait79('player'),'preview-assets/reference-r41/portrait_player_r41.png');assert(fs.existsSync(path.join(root,'PC-Preview',ctx.samplePortrait79('player'))));assert.equal(ctx.samplePortrait79('inigo'),null);
 ctx.window.OuroborosReference34={previewPortrait:id=>'valid/'+id+'.png'};assert.equal(ctx.samplePortrait79('player'),'valid/player.png');assert.equal(ctx.samplePortrait79('inigo'),'valid/inigo.png');
 const s=read('PC-Preview/fix43-party.js');assert(!s.includes('fix42_portrait_sample.png'));assert(s.includes("photo:samplePortrait79('player')"));assert(func('PC-Preview/fix43-party.js','capture').includes('samplePortrait79(m.id)'));
});
