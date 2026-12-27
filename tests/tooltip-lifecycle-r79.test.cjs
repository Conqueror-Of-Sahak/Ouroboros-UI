/* Executes production visibility and fact-flow code; no browser/GPU is implied. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
function fn(file,name){const s=read(file),a=s.indexOf('function '+name+'('),b=s.indexOf('\nfunction ',a+1);assert(a>=0);return s.slice(a,b<0?s.length:b);}
function run(code,context){vm.createContext(context);vm.runInContext(code,context);return context;}
const inspect='PC-Preview/inventory-inspect-r57.js',reference='PC-Preview/concept-tooltip-r63.js';
class Style{constructor(){this.values=new Map()}setProperty(k,v,p=''){this.values.set(k,[String(v),p])}getPropertyValue(k){return this.values.get(k)?.[0]||''}getPropertyPriority(k){return this.values.get(k)?.[1]||''}removeProperty(k){const old=this.getPropertyValue(k);this.values.delete(k);return old}}
function node(){return{style:new Style(),dataset:{},hidden:false,isConnected:true,attrs:{},children:[],textContent:'',getClientRects:()=>[1],matches:()=>true,setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]||null},hasAttribute(k){return k in this.attrs},removeAttribute(k){delete this.attrs[k]},append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},get childElementCount(){return this.children.length}}}
function fixture(){
 const tip=node(),anchor=node(),scene=node(),popup=node(),screen=node(),body=node(),header=node(),modelWell=node();tip.id='inventoryInspect57';popup.hidden=true;anchor.attrs['aria-describedby']='other inventoryInspect57';
 const loads=[],cancelled=[],positions=[],models=[];let clearCount=0;
 const record={name:'Leather Armor',baseName:'Leather Armor',id:7,owner:'player',instanceId:'instance-7',formId:'0003619e',rarity:'common',metal:'#aaa',ink:'#ddd',label:'Common',category:'Armor',score:0,facts:[['Armor','26'],['Weight','6'],['Value','125']],effects:[],description:''};
 const art={load(){return new Promise(resolve=>loads.push(resolve))}};
 const context={tip,anchor,scene,popup,screen,body,header,modelWell,art,selector:'.bag-item',pending:node(),record,revision:1,paintQueued:42,current:'inventory',invTab:'INVENTORY',
  window:{OuroborosItemModels:{clear:()=>clearCount++,show:(well,item)=>models.push({well,item})},OuroborosReference34:{state:{focus:{holding:null}}}},cancelAnimationFrame:id=>cancelled.push(id),
  document:{createElement:()=>node()},model:()=>record,position:()=>positions.push(context.record?.name),title:node(),rarity:node(),category:node(),score:node(),facts:node(),qualifiers:node(),effects:node(),effectList:node(),description:node()};
 context.tip.insertBefore=()=>{};
 run(fn(inspect,'activeInventory57')+fn(inspect,'canInspect57')+fn(inspect,'close')+fn(inspect,'show'),context);
 return{context,loads,cancelled,positions,models,get clearCount(){return clearCount}};
}
test('close clears stale inline display, pending work, model and accessibility ownership; reopening is allowed only in inventory',()=>{
 const f=fixture(),c=f.context,a=c.anchor;c.tip.style.setProperty('display','block','important');c.close();
 assert(c.tip.hidden);assert.equal(c.tip.style.getPropertyValue('display'),'');assert.equal(c.record,null);assert.equal(c.anchor,null);assert.equal(c.pending,null);assert.deepEqual(f.cancelled,[42]);assert.equal(a.attrs['aria-describedby'],'other');assert(f.clearCount>0);
 for(const route of ['pause','journal','magic']){c.current=route;c.show(a);assert(c.tip.hidden);assert.equal(c.record,null)}
 c.current='inventory';c.show(a);assert(!c.tip.hidden);assert.equal(c.record.name,'Leather Armor');assert(a.attrs['aria-describedby'].includes('inventoryInspect57'));
 c.close();c.popup.hidden=false;c.show(a);assert(c.tip.hidden);c.popup.hidden=true;c.screen.attrs['aria-busy']='true';c.show(a);assert(c.tip.hidden);
 delete c.screen.attrs['aria-busy'];c.scene.hidden=true;c.show(a);assert(c.tip.hidden);
 c.scene.hidden=false;a.isConnected=false;c.show(a);assert(c.tip.hidden);a.isConnected=true;c.show(a);assert(!c.tip.hidden);
});
test('late artwork load from a closed card cannot reposition it or interfere with a newly opened card',async()=>{
 const f=fixture(),c=f.context,a=c.anchor;c.show(a);assert.equal(f.loads.length,1);c.close();c.current='pause';const before=f.positions.length;
 f.loads.shift()();await Promise.resolve();assert.equal(f.positions.length,before);assert(c.tip.hidden);
 c.current='inventory';c.show(a);const stale=f.loads.shift();c.close();c.show(a);const latest=f.loads.shift(),afterShow=f.positions.length;
 stale();await Promise.resolve();assert.equal(f.positions.length,afterShow);
 latest();await Promise.resolve();assert.equal(f.positions.length,afterShow+1);assert(!c.tip.hidden);
});
test('the exact item instance owns the live model and Exquisite uses the faster rotation and base-name subtitle',()=>{
 const f=fixture(),c=f.context,a=c.anchor;c.show(a);
 assert.equal(f.models.at(-1).well,c.modelWell);assert.equal(f.models.at(-1).item.instanceId,'instance-7');assert.equal(f.models.at(-1).item.rotationRate,8);
 c.model=()=>({...c.record,name:'Blade of the North',baseName:'Steel Sword',rarity:'exquisite',label:'Exquisite'});c.show(a);
 assert.equal(c.title.textContent,'Blade of the North');assert.equal(c.rarity.textContent,'Exquisite Steel Sword');
 assert.equal(f.models.at(-1).item.rotationRate,13);assert.equal(f.models.at(-1).item.formId,'0003619e');
});
test('scheduled fitting exits before mutating closed or detached cards',()=>{
 const c=run(fn(reference,'fitCard'),{prepare:()=>assert.fail('closed cards must not be prepared')});
 for(const host of [{hidden:true,isConnected:true},{hidden:false,isConnected:false}])assert.equal(c.fitCard(host,160),null);
});
test('approved reference renderer exclusively owns active positioning, frame loading and painting',()=>{
 let refreshed=0;const c=run(fn(inspect,'paint')+fn(inspect,'position'),{
  window:{OuroborosTooltipReference63:{refresh:()=>refreshed++}},anchor:{},tip:{hidden:false},record:{},canInspect57:()=>true,
  viewport:{getBoundingClientRect:()=>assert.fail('legacy420px geometry must stay inactive')},paintQueued:0,
  requestAnimationFrame:()=>assert.fail('legacy frame painter must stay inactive')});
 c.position();c.paint();assert.equal(refreshed,2);
 const f=fixture(),requested=[];f.context.window.OuroborosTooltipReference63={loadFrame:rarity=>{requested.push(rarity);return Promise.resolve();}};
 f.context.show(f.context.anchor);assert.deepEqual(requested,['common']);assert.equal(f.loads.length,0);
});
test('whole short labels fit beside natural-width values; narrow/long fields stack without reducing text size',()=>{
 const c=run(fn(reference,'factFlow79'),{}),measure=(value,size)=>String(value).length*size*.55;
 for(const size of [12,15,24])for(const label of ['Weight','Armor','Value','Damage']){
  const gap=12,value='125',required=measure(label,size)+measure(value,size)+gap;
  let r=c.factFlow79(label,value,required,size,gap,measure);assert(!r.stacked);assert(!r.labelWrap);assert(!r.labelBreak);assert(!r.valueBreak);
  r=c.factFlow79(label,value,Math.max(measure(label,size),measure(value,size))+1,size,gap,measure);assert(r.stacked);assert(!r.labelWrap);assert(!r.labelBreak);
 }
 const spaced=c.factFlow79('Magicka regeneration bonus','25%',170,15,12,measure);assert(!spaced.stacked);assert(spaced.labelWrap);assert(!spaced.labelBreak,'multiword labels wrap between words');
 const lengthy=c.factFlow79('UnbrokenExceptionalMetadataName','12345678901234567890',75,15,12,measure);assert(lengthy.stacked);assert(lengthy.labelBreak);assert(lengthy.valueBreak,'genuinely oversized tokens can wrap inside the frame');
});
test('intrinsic sizing ignores empty fields, keeps zero, and wraps long content without shrinking type',()=>{
 const c=run(fn(reference,'meaningful79')+fn(reference,'compactWidth79')+fn(reference,'compactExtent79'),{}),seen=[];
 const measure=(text,size)=>{seen.push(size);return String(text).length*size*.53;};
 const short={title:'Key',rarity:'',category:'',facts:[],prose:[]};
 const empty={...short,rarity:' ',category:'N/A',facts:[['Weight',''],['Value','—'],['','150']],prose:['','  ','—','N/A']};
 for(const unit of [.5,1,1.8]){
  const small=c.compactWidth79(short,unit,500*unit,measure,20*unit);assert.equal(c.compactWidth79(empty,unit,500*unit,measure,20*unit),small);assert.equal(small,330*unit);
  const long={...short,title:'Ancient engraved sword of the northern mountain guardian',facts:[['Weight','0'],['Value','0']],prose:['A long complete description that must wrap at a readable size.']};
  const large=c.compactWidth79(long,unit,500*unit,measure,20*unit);assert(small<large);assert.equal(large,500*unit);
  assert.equal(c.compactWidth79(short,unit,300*unit,measure,20*unit),300*unit,'a narrow viewport remains the hard bound');
  const overflowing=c.compactExtent79(large,1200*unit,unit,500*unit,20*unit);assert(overflowing.overflow);assert.equal(overflowing.height,500*unit);
  assert(seen.every(size=>size===Math.max(14.4,17*unit)||size===Math.max(12,14*unit)));seen.length=0;
 }
 for(const value of ['0',0,'0.0','False'])assert(c.meaningful79(value));
 for(const value of ['',null,undefined,' ','—','-','N/A'])assert(!c.meaningful79(value));
});
test('preparation keeps one divider, removes empty rows and shows the rarity-plus-base-name without duplicate category text',()=>{
 class Element{
  constructor(tag='div',cls='',value=''){Object.assign(this,node());this.tagName=tag;this.className=cls;this._text=value;this.parentElement=null;this.classList={contains:c=>this.className.split(/\s+/).includes(c)};delete this.textContent;}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}set textContent(v){this._text=String(v);this.children=[];}
  get nextSibling(){const a=this.parentElement?.children||[];return a[a.indexOf(this)+1]||null;}
  remove(){if(this.parentElement){const a=this.parentElement.children;a.splice(a.indexOf(this),1);this.parentElement=null;}}
  append(...nodes){for(const n of nodes){n.remove();n.parentElement=this;this.children.push(n);}}
  prepend(n){this.insertBefore(n,this.children[0]||null);}
  insertBefore(n,before){n.remove();n.parentElement=this;const at=this.children.indexOf(before);this.children.splice(at<0?this.children.length:at,0,n);}
  descendants(){return this.children.flatMap(n=>[n,...n.descendants()]);}
  matchesSelector(selector){return selector.startsWith('.')?this.classList.contains(selector.slice(1)):this.tagName===selector;}
  querySelectorAll(selector){return [...new Set(selector.split(',').flatMap(s=>{s=s.trim();const direct=s.startsWith(':scope > ')||s.startsWith(':scope>');s=s.replace(/^:scope\s*>\s*/,'');if(s.includes('>')){const [a,b]=s.split('>');return this.descendants().filter(n=>n.matchesSelector(a)).flatMap(n=>n.children.filter(c=>c.matchesSelector(b)));}return(direct?this.children:this.descendants()).filter(n=>n.matchesSelector(s));}))];}
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
 }
 const e=(tag,cls,value)=>new Element(tag,cls,value),host=e('section',''),header=e('header','inspect-header'),body=e('div','inspect-body'),title=e('h2','inspect-name','Iron Key'),rarity=e('p','inspect-rarity','Common'),category=e('p','inspect-category','Body Armor'),model=e('div','inspect-model');
 // Replace the simple fixture's own append/query methods with tree behavior.
 const tree=n=>{for(const key of ['append','querySelectorAll','querySelector'])delete n[key];return n;};
 for(const n of [host,header,body,title,rarity,category,model])tree(n);
 const create=(tag,cls,value)=>tree(e(tag,cls,value));host.id='inventoryInspect57';host.dataset.rarity='common';model.dataset.modelState='live-3d';header.append(title,rarity,category,model);
 const facts=create('div','inspect-facts'),rows=[];
 for(const [label,value]of [['Weight',''],['Value','—'],['Armor','0'],['Slots','6']]){const row=create('div','inspect-fact');row.append(create('span','',label),create('b','',value));facts.append(row);rows.push(row);}
 const effects=create('section','inspect-effects'),ul=create('ul',''),blank=create('li','',' '),effect=create('li','','Resists frost.');ul.append(blank,effect);effects.append(ul);body.append(facts,effects);host.append(header,body);
 const c=run(fn(reference,'category')+fn(reference,'meaningful79')+fn(reference,'newText')+fn(reference,'prepare'),{
  D:{frames:{common:{id:'common',colour:'#ddd'}}},cards:new Map(),document:{createElement:tag=>create(tag,'','')},set:(n,k,v)=>{if(n)n.style.setProperty(k,v,'important')},text:(n,v)=>{if(n&&n.textContent!==v)n.textContent=v;}});
 const first=c.prepare(host);assert.equal(rows[0].style.getPropertyValue('display'),'none');assert.equal(rows[1].style.getPropertyValue('display'),'none');assert.equal(rows[2].style.getPropertyValue('display'),'flex');assert.equal(rows[3].style.getPropertyValue('display'),'none');assert.equal(blank.style.getPropertyValue('display'),'none');assert.equal(effect.style.getPropertyValue('display'),'block');
 assert.equal(header.children[0],title);assert.equal(header.children[1],first.divider);assert.equal(header.children[2],first.identity);assert.equal(header.children[3],model);assert.equal(rarity.style.getPropertyValue('display'),'none');assert.equal(category.style.getPropertyValue('display'),'block');
 host.id='fullDetails';const second=c.prepare(host);assert.equal(first.divider,second.divider);assert.equal(header.querySelectorAll('.tooltip79-title-divider').length,1);assert.equal(rows[3].style.getPropertyValue('display'),'flex');assert.equal(rarity.style.getPropertyValue('display'),'block');assert.equal(category.style.getPropertyValue('display'),'block');assert.equal(model.dataset.modelState,'live-3d');
 c.D.frames.exquisite={id:'exquisite',colour:'#dcc2ef'};host.id='inventoryInspect57';host.dataset.rarity='exquisite';host.dataset.baseName='Steel Sword';rarity.textContent='Exquisite Steel Sword';c.prepare(host);
 assert.equal(rarity.style.getPropertyValue('display'),'block');assert.equal(category.style.getPropertyValue('display'),'none');assert.equal(rarity.textContent,'Exquisite Steel Sword');
});
test('active card styling leaves visibility to hidden and removes fact-container divider and numeric-column shrink',()=>{
 const host=node(),body=node(),header=node(),title=node(),label=node(),value=node(),row=node(),factBox=node(),prose=node(),rarity=node(),category=node();
 host.id='inventoryInspect57';title.textContent='Leather Armor';rarity.textContent='Common';category.textContent='Armor';label.textContent='Weight';value.textContent='6';row.textContent='Weight 6';body.scrollHeight=70;
 const nodes={'.inspect-body':body,'.inspect-header':header,'.inspect-name':title,'.inspect-facts':factBox,'.inspect-model':null,'.inspect-rarity':rarity,'.inspect-category':category,'.inspect-card-kind':null};
 host.querySelector=selector=>nodes[selector]??null;host.querySelectorAll=()=>[title,rarity,category,row];factBox.querySelectorAll=()=>[row];row.querySelector=s=>s==='span'?label:value;prose.querySelectorAll=()=>[];
 const record={id:'common',colour:'#ccc',slimSlices:{logicalSize:[1536,1152],physicalSize:[1448,1086],textSafeInsets:[20,20,20,20]}},state={record,body,prose};
 const c=run(fn(reference,'meaningful79')+fn(reference,'compactWidth79')+fn(reference,'compactExtent79')+fn(reference,'factFlow79')+fn(reference,'fitCard'),{
  frameScale79:1536/(1585*.78),referenceUnit79:1536/(1585*.78),prepare:()=>state,set:(n,k,v)=>{if(n)n.style.setProperty(k,v,'important')},getComputedStyle:()=>({fontFamily:'serif'}),document:{createElement:()=>({getContext:()=>({measureText:value=>({width:value.length*7})})})},compactShell79(){},scrollIndicator79(){}});
 body.addEventListener=()=>{};factBox.style.setProperty('border-top','1px solid gray');factBox.style.setProperty('border-bottom','1px solid gray');
 c.fitCard(host,180,{unit:.6,maxHeight:400});
 assert.equal(host.style.getPropertyValue('display'),'','layout must never override the hidden attribute');assert.equal(factBox.style.getPropertyValue('border'),'0');assert.equal(label.style.getPropertyValue('white-space'),'nowrap');assert.equal(value.style.getPropertyValue('flex'),'none','short values must not reserve the old55% column');assert.equal(row.dataset.factFlow79,'inline');
});
