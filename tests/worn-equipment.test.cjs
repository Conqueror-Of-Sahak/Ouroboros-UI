const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,'PC-Preview',n),'utf8');
function fixture(){
 class E{constructor(){this.children=[];this.style={};this.dataset={};this.classList={remove(){},add(){},toggle(){}};}append(...n){this.children.push(...n)}replaceChildren(){this.children=[]}remove(){}setAttribute(){}querySelectorAll(s){return s==='.bag-item'?this.children.filter(n=>n.className?.startsWith('bag-item')):[]}}
 const ids=new Map(),get=id=>{if(!ids.has(id))ids.set(id,new E());return ids.get(id)},notices=[];
 const h={$:get,document:{createElement:()=>new E(),querySelectorAll:()=>[]},button:()=>new E(),asset:s=>s,investments:0,actor:()=> 'player',blocked:()=>false,paintFocus(){},notify:m=>notices.push(m),current:'inventory',invTab:'INVENTORY',focusOwner:'player',equipmentGridStamp:'',focus:{board:'main',holding:null,equipment:null},equipped:new Map([['player',{}]]),dropped:new Set(),favourites:new Set()};
 h.window=h;h.OuroborosReference34={state:{equipped:h.equipped,dropped:h.dropped}};vm.createContext(h);
 const core=read('preview-core-r45.js');vm.runInContext(core.slice(core.indexOf('const inventoryCapacity='),core.indexOf('const assetURLs='))+core.slice(core.indexOf('const coinPouchBands='),core.indexOf("$('sortButton').onclick")),h);
 h.gridTiles=(board='main')=>vm.runInContext('playerBoards',h)[board].querySelectorAll('.bag-item');
 h.selectedIndex=()=>null;
 const ref=read('reference-layout-r34.js');vm.runInContext(ref.slice(ref.indexOf('function applyEquipment('),ref.indexOf('function selectedIndex('))+ref.slice(ref.indexOf('function equipmentSlot('),ref.indexOf('function pose(')),h);
 // Give this transaction fixture two carried cuirasses and one helmet,
 // independently of which catalog examples the normal player starts with.
 vm.runInContext("itemData.forEach((it,i)=>{if([0,1,8].includes(i))it[6]='main';else dropped.add(i)});",h);
 const has=i=>h.gridTiles().some(n=>+n.dataset.itemIndex===i);h.renderGrid();return {h,has,notices};
}
test('equipping removes only that item instance; unequipping restores it and repacks the freed space',()=>{
 const {h,has}=fixture();const spare=vm.runInContext("itemData.push([...itemData[8]])-1",h);h.renderGrid();assert(has(8)&&has(spare));
 h.equipSelected(8);assert.equal(h.equipped.get('player').head,8);assert(!has(8));assert(has(spare));
 h.equipSelected(8);assert.equal(h.equipped.get('player').head,undefined);assert(has(8)&&has(spare));
});
test('swapping equipment returns the previous item and removes the replacement exactly once',()=>{
 const {h,has}=fixture();h.equipSelected(0);assert(!has(0));h.equipSelected(1);assert(has(0));assert(!has(1));
 const ids=h.gridTiles().map(n=>+n.dataset.itemIndex);assert.equal(new Set(ids).size,ids.length);
 const used=new Set();for(const n of h.gridTiles()){const d=n.dataset;for(let y=+d.row;y<+d.row+ +d.h;y++)for(let x=+d.col;x<+d.col+ +d.w;x++){const cell=y*9+x;assert(!used.has(cell));used.add(cell);}}
});
test('insufficient room rejects unequip or swap without losing equipment or the held item',()=>{
 const {h,has,notices}=fixture();h.equipSelected(0);vm.runInContext('unlockedBackpackSlots=()=>1',h);
 h.focus.equipment='body';h.equipSelected();assert.equal(h.equipped.get('player').body,0);assert(!has(0));
 h.focus.holding=1;h.socketAction('body');assert.equal(h.equipped.get('player').body,0);assert.equal(h.focus.holding,1);assert.equal(notices.length,2);
});
test('follower inventory excludes worn units while preserving another identical spare',()=>{
 const {h}=fixture();const member={id:'inigo',name:'Inigo',items:[8,8,6,17]};h.active=()=>member;h.equipped.set('inigo',{head:8,boots:6,weapon:1});h.worn={};
 const source=read('fix43-party.js');vm.runInContext(source.slice(source.indexOf('function followerGrid('),source.indexOf('function gridVersion(')),h);h.followerGrid();
 const tiles=h.gridTiles(),keys=tiles.map(n=>n.dataset.itemIndex);assert.deepEqual(Array.from(keys),[1,3]);assert.equal(+h.$('boardInner').dataset.rows,17);assert.equal(+h.$('boardInner').dataset.columns,9);
 h.actor=()=> 'inigo';h.renderGrid=h.followerGrid;h.syncEquipment();for(const tile of h.gridTiles())assert.equal(tile.dataset.equipped,'false','carried spare is never marked as worn by its roster index');
});
