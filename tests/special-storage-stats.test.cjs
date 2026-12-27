const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,'PC-Preview',n),'utf8');
function navigation(){
 const focus={board:'main',column:16,row:2,holding:null,equipment:null},viewports={},boards={},tiles=[];
 for(const [name,x,y,cols,rows,cell] of [['main',30-704/15,98,17,14,704/15],['quest',802,136,6,3,35],['keys',802,136,6,3,35]]){
  const viewport={scrollTop:0,clientWidth:cols*cell,getBoundingClientRect:()=>({left:x,top:y,width:cols*cell,height:(name==='main'?14:3)*cell,bottom:y+(name==='main'?14:3)*cell})};viewports[name==='main'?'board':name+'Viewport65']=viewport;
  boards[name]={dataset:{columns:String(cols),rows:String(rows)},getBoundingClientRect:()=>({left:x,top:y-viewport.scrollTop,width:cols*cell,height:rows*cell})};
 }
 viewports.board.dataset={rows:'14'};
 const slots=[['head',1045.5,158.5,78,82],['body',1036.5,259.5,96,124],['gaunt',1048.5,405.5,72,76],['boots',1047.5,516.5,74,98],['cape',1038.5,628.5,92,118],['necklace',1437.5,169.5,54,60],['ammo',1432,268.5,65,106],['shieldL',1417.5,388.5,94,110],['weapon',1419.5,502,90,127],['ringR',1443.5,666.5,42,42],['tray-quest',802,98,105,30],['tray-keys',907,98,105,30]].map(([kind,left,top,width,height])=>({id:kind==='stats'?'characterStatsButton':kind==='tray-quest'?'questHeading65':kind==='tray-keys'?'keysHeading65':kind,dataset:{kind},focus(){},blur(){},getBoundingClientRect:()=>({left,top,width,height,right:left+width,bottom:top+height})}));
 const party=[{hidden:false,focus(){this.focused=true;}}];
 const c={focus,playerBoards:boards,getComputedStyle:n=>({width:String(n.clientWidth)}),document:{documentElement:{hasAttribute:()=>false},querySelectorAll:selector=>selector==='#backpack .party43-tab'?party:slots.filter(n=>!n.id.includes('Heading')&&n.id!=='characterStatsButton')},$:id=>slots.find(n=>n.id===id)||viewports[id],inventoryTotalCells:238,inventoryCapacity:{columns:17,totalRows:14},sideStorage:{hidden:false},blocked:()=>false,gridTiles:(b=focus.board)=>tiles.filter(n=>n.board===b),paintFocus(){},footerSync(){},promptDevice:'gamepad'};
 c.pages={main:0,quest:0,keys:0};c.window={OuroborosSpecialTray:{selected:'quest',select(name){this.selected=name;},close(){this.open=false;}},OuroborosGridPages79:{change(board,delta){const next=Math.max(0,Math.min(board==='main'?0:3,c.pages[board]+delta));if(next===c.pages[board])return false;c.pages[board]=next;return true;}}};
 vm.createContext(c);const source=read('reference-layout-r34.js');vm.runInContext(source.slice(source.indexOf('function itemAtCursor('),source.indexOf('function selectedButton('))+source.slice(source.indexOf('function bounds('),source.indexOf('function positionTile(')),c);return {c,focus,viewports,tiles,slots};
}
test('shared tray headings switch fixed collections with zero scrolling',()=>{
 const {c,focus,viewports}=navigation();c.window.OuroborosSpecialTray.open=true;focus.board='quest';focus.equipment='tray-quest';
 c.moveFocus(1,0);assert.equal(focus.equipment,'tray-keys');assert.equal(c.window.OuroborosSpecialTray.selected,'keys');c.moveFocus(0,1);assert.equal(focus.board,'keys');assert.equal(focus.equipment,null);assert.equal(focus.row,0);
 assert.equal(viewports.keysViewport65.scrollTop,0);focus.row=0;c.moveFocus(0,-1);assert.equal(focus.equipment,'tray-keys');
});
test('right stick continues rotating the character while a special grid has focus; it never scrolls a grid',()=>{
 const source=read('fix46-controls.js');let turns=0;
 const c={window:{OuroborosReference34:{state:{focus:{board:'quest'}}}},last:0,sync(){},active:()=>true,$:()=>({value:'gamepad'}),navigator:{getGamepads:()=>[{connected:true,axes:[0,0,1,1]}]},step(){turns++},requestAnimationFrame(){}};
 vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function frame(now)'),source.indexOf('const notice=',source.indexOf('function frame(now)'))),c);
 c.frame(1000);c.frame(1020);assert.equal(turns,2);
 const {c:n,focus,viewports}=navigation();focus.board='quest';const no=()=>0,code=read('reference-layout-r34.js');
 const h={...n,window:{},document:{hidden:false},lastPad:null,current:'inventory',invTab:'INVENTORY',promptDevice:'gamepad',performance:{now:()=>1},$:id=>id==='popup'?{hidden:true}:n.$(id),stepRepeat:(key,d)=>d,partyStep:no,undress:no,pose:no,invoke:no,OuroborosMorph62:{state:{active:false}},moveFocus:n.moveFocus,scrollSpecial(){throw Error('Right stick scrolled a tray')}};
 vm.createContext(h);vm.runInContext(code.slice(code.indexOf('function dispatchPad('),code.indexOf('\nfunction poll(')),h);
 h.dispatchPad({buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0,1,1]},1);assert.equal(viewports.questViewport65.scrollTop,0);
 h.dispatchPad({buttons:Array.from({length:16},(_,i)=>({pressed:i===13})),axes:[0,0,0,0]},2);assert.equal(focus.row,2);assert.equal(viewports.questViewport65.scrollTop,0);
});
test('one D-pad route reaches all equipment slots and returns to every storage area',()=>{
 const {c,focus}=navigation(),seen=new Set();
 const step=(dx,dy,want)=>{c.moveFocus(dx,dy);const at=focus.equipment||focus.board;seen.add(at);assert.equal(at,want);};
 focus.row=1;step(1,0,'quest');focus.column=5;step(1,0,'head');
 step(1,0,'necklace');for(const slot of ['ammo','shieldL','weapon','ringR'])step(0,1,slot);
 step(-1,0,'cape');for(const slot of ['boots','gaunt','body','head'])step(0,-1,slot);
 focus.equipment='tray-quest';step(1,0,'tray-keys');step(0,1,'keys');focus.column=0;step(-1,0,'main');
 for(const key of ['main','quest','keys','head','necklace','ammo','shieldL','weapon','ringR','cape','boots','gaunt','body'])assert(seen.has(key),key);
});
test('browsing skips the current item; empty cells and held-item placement advance one cell',()=>{
 const {c,focus,tiles}=navigation();focus.column=focus.row=0;
 const item=(col,row,w,h)=>({board:'main',dataset:{col,row,w,h},click(){},classList:{remove(){}}});
 tiles.push(item(0,0,5,5),item(5,0,2,4));
 c.moveFocus(1,0);assert.equal(focus.column,5);c.moveFocus(1,0);assert.equal(focus.column,7);c.moveFocus(1,0);assert.equal(focus.column,8);
 focus.column=2;focus.row=2;c.moveFocus(0,1);assert.equal(focus.row,5);
 focus.column=focus.row=0;focus.holding=0;c.moveFocus(1,0);assert.equal(focus.column,1);c.moveFocus(0,1);assert.equal(focus.row,1);
 focus.equipment='head';c.moveFocus(0,-1);assert.notEqual(focus.equipment,'stats');
});
test('equipment actions use the focused socket, and placement can return to the backpack',()=>{
 const {c,focus}=navigation(),source=read('reference-layout-r34.js'),worn={head:0};
 Object.assign(c,{actor:()=> 'player',equipped:new Map([['player',worn]]),applyEquipment(next){for(const key of Object.keys(worn))delete worn[key];Object.assign(worn,next);focus.holding=null;return true;},syncEquipment(){},itemData:[['Iron Helmet']],notify(){},selectedIndex:()=>worn[focus.equipment]??null,equipmentSlot:()=> 'head',window:{OuroborosStatsOverlay:{open(){c.opened=true;}}}});
 vm.runInContext(source.slice(source.indexOf('function equipSelected('),source.indexOf('function pose(')),c);
 focus.equipment='head';c.equipSelected();assert.equal(worn.head,undefined);
 focus.holding=0;c.equipSelected();assert.equal(worn.head,0);assert.equal(focus.holding,null);

 focus.equipment='cape';focus.holding=0;c.moveFocus(-1,0);assert.equal(focus.equipment,null);assert.equal(focus.board,'main');assert.equal(focus.holding,0);
});
test('large collections keep fixed cells and expose a retained excess count',()=>{
 class E{constructor(){this.children=[];this.style={};this.dataset={};this.classList={remove(){},add(){}};}append(...nodes){this.children.push(...nodes)}replaceChildren(){this.children=[]}setAttribute(){}querySelectorAll(){return []}}
 const ids=new Map(),get=id=>{if(!ids.has(id))ids.set(id,new E());return ids.get(id)};const h={$:get,document:{createElement:()=>new E()},button:()=>new E(),asset:s=>s,investments:0};h.window=h;vm.createContext(h);const s=read('preview-core-r45.js');vm.runInContext(s.slice(s.indexOf('const inventoryCapacity='),s.indexOf('const assetURLs='))+s.slice(s.indexOf('const coinPouchBands='),s.indexOf("$('sortButton').onclick")),h);
 vm.runInContext("for(let i=0;i<90;i++){itemData.push(['Test key','r60/key.png',1,1,0,'key','keys']);itemData.push(['Test quest item','r60/book.png',1,2,0,'quest','quest']);}renderGrid()",h);
 const boards=vm.runInContext('playerBoards',h);for(const name of ['quest','keys']){const board=boards[name];assert.equal(+board.dataset.columns,6);assert.equal(+board.dataset.rows,3);assert.equal(board.dataset.pages,undefined);assert(+board.dataset.unplacedCount>0);assert.equal(board.children.length+ +board.dataset.unplacedCount,91);}
 assert.equal(+boards.main.dataset.columns,9);assert.equal(+boards.main.dataset.rows,17);
});
test('added stats follow the selected actor, preserving zero values and clearing absent data',async()=>{
 const {fixture}=require('./fixtures/character-stats-fixture.cjs'),f=await fixture(),q=id=>f.doc.getElementById(id);
 const data={name:'Dovahkiin',level:24,armor:365,damage:74,carry:'126 / 144',fire:'45%',frost:'30%',shock:'25%',poison:'15%',regen_health:'1.2%',regen_magicka:'3.0%',regen_stamina:'5.0%'};
 f.api.paintIdentity(data);for(const k of ['armor','damage','carry','fire','frost','shock','poison','regen_health','regen_magicka','regen_stamina'])assert.equal(q('characterIdentityStat-'+k).textContent,k==='carry'?String(data[k]).replace(/\s+/g,''):String(data[k]));
 f.api.paintIdentity({name:'Companion',level:10,armor:0,damage:0,carry:'0 used',fire:'0%'});assert.equal(q('characterIdentityStat-armor').textContent,'0');assert.equal(q('characterIdentityStat-fire').textContent,'0%');assert.equal(q('characterIdentityStat-regen_health').textContent,'—');assert.equal(q('characterIdentityEquipment').parent.id,'characterIdentity');
});
