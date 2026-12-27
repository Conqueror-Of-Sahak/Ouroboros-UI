/* Production geometry and pure interaction policies; no browser rendering is implied. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const L=JSON.parse(read('authoring/approved-inventory-layout-r79.json'));
function segment(file,start,end){const s=read(file),a=s.indexOf(start),b=s.indexOf(end,a);assert(a>=0&&b>a);return s.slice(a,b);}
function func(file,name){const s=read(file),a=s.indexOf('function '+name+'('),b=s.indexOf('\nfunction ',a+1);assert(a>=0);return s.slice(a,b<0?s.length:b);}
function run(source,context){vm.createContext(context);vm.runInContext(source,context);return context;}
const capacity=run(read('PC-Preview/preview-core-r45.js').match(/const inventoryCapacity=Object\.freeze\([\s\S]*?\);/)[0]+'\nglobalThis.capacity=inventoryCapacity;',{}).capacity;

test('hover size and position follow the fitted character area across aspect ratios and content lengths',()=>{
 const source=func('PC-Preview/concept-tooltip-r63.js','hover');
 const fit=run(func('PC-Preview/concept-art-r62.js','fitInventory79'),{INVENTORY_FIT79:JSON.parse(read('authoring/inventory-fit-r79.json'))}).fitInventory79;
 for(const [vw,vh]of [[1280,720],[1920,1080],[3840,2160],[3440,1440],[1024,768]])for(const contentHeight of [95,220,1800]){
  const {scale:s,offset:[left,top]}=fit(vw,vh),[bx,by,bw,bh]=L.tooltip.bounds;
  const bay={x:left+bx*s,y:top+by*s,w:bw*s,h:bh*s};
  const vx=37,vy=23;
  const host={hidden:false,dataset:{rarity:'rare'},style:{}},viewport={getBoundingClientRect:()=>({left:vx,top:vy,width:vw,height:vh})};
  const equipment={getBoundingClientRect:()=>({left:vx+left,top:vy+top,width:1672*s,height:941*s})};
  const nodes={inventoryInspect57:host,viewport,equipment,'scene-inventory':{hidden:false,getClientRects:()=>[1]},popup:{hidden:true}};
  let anchorX=vx+left+95*s,unit;
  const ctx=run(source,{$:id=>nodes[id],window:{OuroborosConceptInventory62:{active:true,approvedLayout:L}},invTab:'INVENTORY',
   document:{querySelector:()=>({getBoundingClientRect:()=>({left:anchorX,right:anchorX+40*s,top:vy+top+240*s})})},
   fitCard:(n,maxWidth,o)=>{unit=o.unit;n.width=Math.min(maxWidth,contentHeight<100?160*o.unit:maxWidth);n.height=Math.min(contentHeight*o.unit,o.maxHeight);return {width:n.width,height:n.height};},set:(n,k,v)=>n.style[k]=v});
  ctx.hover();const first={x:parseFloat(host.style.left),y:parseFloat(host.style.top)};
  assert(Math.abs(unit-.78*s*1672/1536)<1e-8,'font, padding and frame unit must follow the actual fitted stage');
  assert(first.x>=bay.x&&first.x+host.width<=bay.x+bay.w+.01);assert(first.y>=bay.y&&first.y+host.height<=bay.y+bay.h+.01);
  assert(Math.abs(first.x+host.width/2-(bay.x+bay.w/2))<.01);assert.equal(host.dataset.hoverAnchor,'character-preview');
  anchorX=vx+left+1460*s;ctx.hover();assert.equal(parseFloat(host.style.left),first.x);assert.equal(parseFloat(host.style.top),first.y);
 }
});

test('hover without a fitted inventory stage retains its viewport reading scale',()=>{
 const host={hidden:false,dataset:{},style:{}},viewport={getBoundingClientRect:()=>({left:0,top:0,width:1920,height:1080})};
 const nodes={inventoryInspect57:host,viewport,'scene-inventory':{hidden:false,getClientRects:()=>[1]},popup:{hidden:true}};
 let unit;
 const ctx=run(func('PC-Preview/concept-tooltip-r63.js','hover'),{$:id=>nodes[id],window:{OuroborosConceptInventory62:{active:false}},invTab:'INVENTORY',
  document:{querySelector:()=>null},fitCard:(_,__,o)=>{unit=o.unit;return {width:200,height:240};},set:(n,k,v)=>n.style[k]=v});
 ctx.hover();assert.equal(unit,.78*1.25);assert.equal(host.dataset.hoverAnchor,'source');
});

test('153 total slots preserve cell size with77 usable and76 padlocked',()=>{
 assert.equal(capacity.columns,17);assert.equal(capacity.visibleRows,9);assert.equal(capacity.baseCells,77);assert.equal(capacity.totalCells,153);assert.equal(capacity.totalRows,9);assert.equal(L.grid.cell,36.60172294117647);
 const source=read('PC-Preview/concept-inventory-r62.js'),embedded=JSON.parse(source.split('/* APPROVED_INVENTORY79_BEGIN */')[1].split('/* APPROVED_INVENTORY79_END */')[0]);assert.deepEqual(embedded,L);
 const ctx=run(func('PC-Preview/reference-layout-r34.js','validGridCell79'),{inventoryTotalCells:153,inventoryCapacity:capacity});let count=0;for(let y=0;y<9;y++)for(let x=0;x<17;x++)count+=ctx.validGridCell79('main',x,y,17,9);assert.equal(count,153);assert(!ctx.validGridCell79('main',0,9,17,9));assert(ctx.validGridCell79('quest',5,2,6,3));
});
test('item counts cannot grow or resize the fixed board',()=>{
 const board={dataset:{rows:'30'}},ctx=run(func('PC-Preview/reference-layout-r34.js','contentRows79'),{$:()=>board,inventoryCapacity:capacity});assert.equal(ctx.contentRows79(),9);delete board.dataset.rows;assert.equal(ctx.contentRows79(),9);
});

test('Quest/Keys opens only for player browsing and closes to the saved main-grid focus',()=>{
 let selected='quest',open=false,owner='player',blocked=false,painted=0;const focus={board:'main',column:7,row:12,equipment:null,holding:null};
 const tray={get selected(){return selected},get open(){return open},show(name){selected=name;open=true},close(){open=false}};
 const source=func('PC-Preview/reference-layout-r34.js','openSpecial79')+func('PC-Preview/reference-layout-r34.js','closeSpecial79');
 const ctx=run(source,{window:{OuroborosSpecialTray:tray},focus,returnMain79:{column:0,row:0},blocked:()=>blocked,actor:()=>owner,$:()=>({focus(){}}),paintFocus:()=>painted++,footerSync(){},clampGridFocus79(){}});
 assert(ctx.openSpecial79('keys'));assert(open);assert.equal(focus.equipment,'tray-keys');assert.equal(focus.board,'keys');assert(ctx.closeSpecial79());
 assert(!open);assert.equal(focus.board,'main');assert.equal(focus.column,7);assert.equal(focus.row,12);assert.equal(focus.equipment,null);assert.equal(painted,2);
 focus.holding='item';assert(!ctx.openSpecial79());focus.holding=null;owner='follower';assert(!ctx.openSpecial79());owner='player';blocked=true;assert(!ctx.openSpecial79());
});

test('tooltip shrinks for short content and grows for long content without scaling type or adding cavities',()=>{
 const ctx=run(func('PC-Preview/concept-tooltip-r63.js','meaningful79')+func('PC-Preview/concept-tooltip-r63.js','compactWidth79')+func('PC-Preview/concept-tooltip-r63.js','compactExtent79'),{referenceUnit79:1536/(1585*.78)});
 const measure=(value,size)=>value.length*size*.52;
 const short={title:'Key',rarity:'Common',category:'',facts:[],prose:[]};
 const long={title:'Ancient engraved blade of the northern watch',rarity:'Rare',category:'One-handed sword',facts:[['Damage','138'],['Weight','12.5'],['Value','1,240']],prose:['Deals additional frost damage against enemies and slows movement.']};
 for(const unit of [.8,.975,1.95]){
  const maximum=420*unit,a=ctx.compactWidth79(short,unit,maximum,measure),b=ctx.compactWidth79(long,unit,maximum,measure);assert(a<b);assert(b<=maximum);
  const small=ctx.compactExtent79(a,45*unit,unit,500*unit),large=ctx.compactExtent79(b,270*unit,unit,500*unit),overflow=ctx.compactExtent79(b,1800*unit,unit,500*unit);
  assert(small.height<large.height);assert(!small.overflow);assert(!large.overflow);assert(overflow.overflow);assert.equal(overflow.height,500*unit);assert.equal(overflow.pad,small.pad);
 }
 const fit=func('PC-Preview/concept-tooltip-r63.js','fitCard');assert(fit.includes("modelState==='live-3d'"));assert(fit.includes("dataset.dividers79='title-only'"));assert(!fit.includes('nameSize*=')&&!fit.includes('r.model'));
});

test('approved inventory leaves the stone pedestal clear and restores other-menu controls',()=>{
 function node(action){return {dataset:action?{action}:{},style:'display:flex;left:12px',getAttribute(){return this.style},setAttribute(_,v){this.style=v},removeAttribute(){this.style=null},querySelector:()=>null};}
 const actions=['equip','move','favorite','actions','navigate','rotate','pose','undress','close'];
 const buttons=actions.map(node),footer=node(),nav={dataset:{sharedIcons79:'true',inventoryIcons79:'true'}};footer.querySelectorAll=()=>buttons;
 const ctx=run(func('PC-Preview/concept-inventory-r62.js','remember')+func('PC-Preview/concept-inventory-r62.js','footer')+func('PC-Preview/concept-inventory-r62.js','restoreNav'),
  {L,managed:new Map(),$:id=>id==='referenceControls34'?footer:nav,write:(n,key,value)=>{n[key]=value;n.style='changed';}});
 ctx.footer();assert.equal(footer.display,'none');assert.equal(footer.dataset.concept63ReferenceFooter,'reference-clear-pedestal');
 assert(buttons.every(b=>b.style==='display:flex;left:12px'),'the underlying actions remain intact');
 ctx.restoreNav();assert.equal(footer.style,'display:flex;left:12px');assert(buttons.every(b=>b.style==='display:flex;left:12px'));
 assert.equal(footer.dataset.concept63ReferenceFooter,undefined);assert.equal(nav.dataset.sharedIcons79,'true');
});

test('native inventory leaves the pedestal clear while retaining guarded keyboard and controller actions',()=>{
 const source=read('native/GridInventory/src/ui/UIRoot.cpp');
 const inventory=segment('native/GridInventory/src/ui/UIRoot.cpp','if(page==OuroborosMenuTabs::Page::kBackpack&&!ReferenceModal34())','if(magic&&!ReferenceModal34())');
 assert(!/AddText|AddRect|InvisibleButton|OuroborosInventoryFeedback79/.test(inventory),'no permanent controls are painted over the pedestal');
 assert(inventory.includes('!HasBlockingWindow()&&!TransitionBusy()'));
 for(const [key,action]of [['V','CaptureForActions()'],['P','CyclePose()'],['U','RequestUndress(']]){
  assert(inventory.includes('ImGuiKey_'+key));assert(inventory.includes(action));
 }
 for(const [binding,action]of [['kActActions','CaptureForActions()'],['kActPose','CyclePose()'],['kActUndress','RequestUndress(']]){
  const start=source.indexOf('if(edge('+binding+')&&down('+binding+'))');
  assert(start>=0);assert(source.slice(start,source.indexOf('\n',start)).includes(action));
 }
});
