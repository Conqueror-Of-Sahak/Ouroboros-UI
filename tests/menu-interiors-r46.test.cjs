'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),preview=path.join(root,'PC-Preview');
const read=(p)=>fs.readFileSync(path.join(preview,p),'utf8');
const magic=read('fix61-magic.js'),core=read('preview-core-r45.js');
const evaluate=(src,scope={})=>vm.runInNewContext(src,scope);
const segment=(s,start,end)=>{const i=s.indexOf(start),j=s.indexOf(end,i);assert(i>=0&&j>i);return s.slice(i,j);};

test('each production material opens all four interiors and embeds the source with its published text palette',()=>{
 const start=read('START.html');
 for(const m of ['Crimson','Silver']){
  const file='Ouroboros_'+m+'_Fix62_PC_Preview.html',html=read(file);
  for(const [scene,tab] of [['inventory','magic'],['pause','journal'],['pause','stats'],['pause','system']])
   assert(start.includes(file+'?scene='+scene+'&amp;tab='+tab));
  for(const js of ['fix61-magic.js','reference-art-r37.js','reference-screens-r37.js','preview-core-r45.js','menu-interiors-r46.js']){
   const block=[...html.matchAll(/<script data-preview-source="([^"]+)" data-sha256="([^"]+)">([\s\S]*?)<\/script>/g)].filter(x=>x[1]===js);
   assert.equal(block.length,1);assert.equal(block[0][2],crypto.createHash('sha256').update(read(js)).digest('hex'));
   const colours={'#908f86':'#8f8f8f','#c1bdb1':'#bdbdbd','#d8d3cf':'#d4d4d4','#eae5dd':'#e5e5e5','#e2e1d6':'#e0e0e0','#a4a294':'#a1a1a1'};
   const source=read(js).replaceAll('</script','<\\/script');
   const published=source.replace(/#[a-f0-9]{6}/gi,m=>colours[m]??m);
   assert.equal(block[0][3],published);
  }
 }
});

test('Magic atlas resolves nine different category cells, spell school fallbacks and distinct voice entries',()=>{
 const src=segment(magic,'function categoryIcon46','const keyOf=');const ctx={state:{tab:0},categories61:evaluate(segment(magic,'const categories61=','state.onlyFavourites')+';categories61')};
 const which=(id)=>evaluate(src+'categoryIcon46('+id+',"sample")',ctx);
 assert.equal(new Set(Array.from({length:9},(_,i)=>which(i))).size,9);
 for(const [school,index] of [['DESTRUCTION',0],['ALTERATION',1],['ILLUSION',3],['UNCLASSIFIED',8]]){
  const result=evaluate(src+'thumbnail34({school:'+JSON.stringify(school)+'})',ctx);
  assert.equal(result,which(index).replace('sample','magic34-icon'));
 }
 for(const [tab,index] of [[1,6],[2,5],[3,7]]){
  ctx.state.tab=tab;assert.equal(evaluate(src+'thumbnail34({})',ctx),which(index).replace('sample','magic34-icon'));
 }
});

test('favourite-only spells can be empty without hiding timed or passive active effects',()=>{
 const sample={name:'Spark',school:'DESTRUCTION'},timed={name:'Fortify',passive:false},passive={name:'Blessing',passive:true};
 const ctx={state:{tab:0,school:'ALL',search:'',onlyFavourites:true,favourites:new Set(),effectFilter:'ALL'},all:[[sample],[],[],[timed,passive]],forgotten62:new Set(),archiveKey62:(tab,e)=>tab+e.name};
 const src='(()=>{'+segment(magic,'const keyOf=','function pager(')+'return filtered()})()';
 assert.equal(evaluate(src,ctx).length,0);
 ctx.state.tab=3;assert.equal(evaluate(src,ctx).length,2);ctx.state.effectFilter='PASSIVE';assert.equal(evaluate(src,ctx)[0].name,'Blessing');
 ctx.state.effectFilter='TIMED';assert.equal(evaluate(src,ctx)[0].name,'Fortify');
});

test('a pager click selects a visible record in either direction and resets its prose',()=>{
 const click=segment(magic,"b.onclick=()=>{const pages=Math.max(1,Math.ceil(list.length/capacity));","$('nativePage').querySelectorAll('[data-description]')");
 const body=click.slice(click.indexOf('()=>')+4,click.lastIndexOf('});')+1);
 const list=Array.from({length:14},(_,i)=>({name:String(i)}));
 const ctx={b:{dataset:{page:'1'}},state:{page:0,tab:0,description:4,selected:[0]},list,all:[list],capacity:6,drawMagic(){}};
 evaluate(body,ctx);assert.equal(ctx.state.page,1);assert.equal(ctx.state.selected[0],6);assert.equal(ctx.state.description,0);
 evaluate(body,ctx);assert.equal(ctx.state.selected[0],12);evaluate(body,ctx);assert.equal(ctx.state.selected[0],0);
 ctx.b.dataset.page='-1';evaluate(body,ctx);assert.equal(ctx.state.selected[0],12);
});

test('actual pause renderer changes quest artwork, statistics and System control owners',()=>{
 class Node{
  constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.style={};this.classList={toggle(){}};this.attrs={};this.textContent='';}
  append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}setAttribute(k,v){this.attrs[k]=v;}
 }
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id);};
 const ctx={$:get,document:{createElement:t=>new Node(t)},button:(label,onclick)=>Object.assign(new Node('button'),{textContent:label,onclick}),asset:x=>x,requestAnimationFrame(){},populateSaves:n=>n.append(new Node('save')),promptDevice:'keyboard',notify(){},showScene(){},pauseTab:'JOURNAL',pausePage:'Before the Storm'};
 const quests=segment(core,'const questSamples=[','function questSample()');
 const impl=segment(core,'const pauseStatSamples46=','renderPause();$(\'pauseExit\')');
 vm.createContext(ctx);vm.runInContext(quests+'function questSample(){return questSamples.find(q=>q[1]===pausePage)||questSamples[0]}\n'+impl,ctx);
 const render=(tab,page)=>{ctx.pauseTab=tab;ctx.pausePage=page;vm.runInContext('renderPause()',ctx);return get('pauseRight').children;};
 assert.equal(render('JOURNAL','Before the Storm')[0].children[0].src,'quest_Main.svg');
 assert.equal(render('JOURNAL','The Black Star')[0].children[0].src,'quest_Daedric.svg');
 const first=[];for(const cat of ['General','Quest','Combat','Magic','Crafting','Crime']){
  const r=render('GENERAL STATS',cat);assert.equal(r[0].tag,'h2');first.push(r[1].textContent);assert(r[1].children[0].textContent);
 }
 assert.equal(new Set(first).size,6);
 assert.equal(render('SYSTEM','Save')[1].children[0].tag,'save');assert.equal(render('SYSTEM','Load')[1].children[0].tag,'save');
 assert.equal(render('SYSTEM','Settings')[1].children[0].type,'checkbox');assert.equal(render('SYSTEM','Mod Configuration')[1].children[0].type,'checkbox');
 assert.equal(render('SYSTEM','Controls')[1].children[0].dataset.keyboard,'E');assert.equal(render('SYSTEM','Quit')[1].tag,'button');
});

test('pause wheel uses the hovered records or saves in the sheet coordinate system',()=>{
 const source=read('menu-interiors-r46.js');
 const handler=segment(source,'const pendingWheels=', "document.addEventListener('wheel'");
 assert(source.includes("document.addEventListener('wheel',scrollPauseRecords,{capture:true,passive:true})"));
 const pane=(height,total)=>({clientHeight:height,scrollHeight:total,scrollTop:0,getBoundingClientRect:()=>({height:height/2})});
 const right=pane(400,1000),list=pane(200,800);
 right.contains=target=>target.owner===right || target.owner===list;
 const frames=[];
 const context=vm.createContext({right,current:'pause',pauseTab:'GENERAL STATS',requestAnimationFrame:fn=>frames.push(fn),getComputedStyle:()=>({lineHeight:'24px'})});
 vm.runInContext(handler,context);
 function wheel(over,dy,mode=0,options={}){
  const event={deltaX:0,deltaY:dy,deltaMode:mode,defaultPrevented:false,
    target:{owner:over,closest:selector=>selector==='.save-list'&&over===list?list:null},
    ...options};
  context.scrollPauseRecords(event);
  return frames.length>0;
 }
 assert.equal(wheel({},40),false);
 assert(wheel(right,40));frames.shift()();assert.equal(right.scrollTop,80);
 assert(wheel(right,-.75));frames.shift()();assert.equal(right.scrollTop,78.5);
 assert(wheel(right,2,1));frames.shift()();assert.equal(right.scrollTop,126.5);
 context.pauseTab='SYSTEM';
 assert(wheel(list,1,2));frames.shift()();assert.equal(list.scrollTop,200);assert.equal(right.scrollTop,126.5);
 for(const options of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{deltaX:50}]){
  assert.equal(wheel(list,10,0,options),false);assert.equal(list.scrollTop,200);
 }
 assert(wheel(list,10));
 wheel(list,1);assert.equal(frames.length,1);frames.shift()();
 assert.equal(list.scrollTop,222);
 wheel(list,10);list.scrollTop+=20;frames.shift()();
 assert.equal(list.scrollTop,242);
 list.scrollTop=600;assert.equal(wheel(list,10),false);
 right.scrollHeight=right.clientHeight;assert.equal(wheel(right,10),false);
 context.pauseTab='JOURNAL';list.scrollTop=0;assert.equal(wheel(list,10),false);
});
