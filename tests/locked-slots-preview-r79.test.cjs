/* Execute shipping grid ownership and the shared live/static silver painter.
   This is a source-level check; no browser or game capture is implied. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
function segment(file,start,end){const s=read(file),a=s.indexOf(start),b=s.indexOf(end,a);assert(a>=0&&b>a);return s.slice(a,b);}
function func(file,name){const s=read(file),a=s.indexOf('function '+name+'('),b=s.indexOf('\nfunction ',a+1);assert(a>=0);return s.slice(a,b<0?s.length:b);}
function run(source,context){vm.createContext(context);vm.runInContext(source,context);return context;}
const source='PC-Preview/preview-core-r45.js';
const capacity=run(read(source).match(/const inventoryCapacity=Object\.freeze\([\s\S]*?\);/)[0]+'\nglobalThis.capacity=inventoryCapacity;',{}).capacity;
class E{
 constructor(tag){this.tag=tag;this.style={};this.dataset={};this.attrs={};this.children=[];this.className='';}
 setAttribute(key,value){this.attrs[key]=String(value)}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
}
function shippingGrid(owned){
 const boards={main:new E('div'),quest:new E('div'),keys:new E('div')},nodes={board:new E('div'),invLevel:new E('span'),invStamina:new E('span'),capacity:new E('span')};
 const ctx=run(segment(source,'function packPreviewSurface79(',"$('sortButton').onclick="),{
  unlockedBackpackSlots:()=>owned,$:id=>nodes[id],sideStorage:{},window:{},itemData:[],playerBoards:boards,
  inventoryCapacity:capacity,inventoryTotalCells:capacity.totalCells,document:{createElement:tag=>new E(tag)},
  packPreviewItems:()=>new Map(),boardSorted:()=>false,investments:0,previewStamina:()=>100
 });ctx.renderGrid();return boards;
}
function at(node){const s=node.style.cssText;return {col:+s.match(/left:(\d+)px/)[1]/33,row:+s.match(/top:(\d+)px/)[1]/33};}
test('shipping grid exposes 76 true locks among 153 slots on one fixed grid without padding',()=>{
 const boards=shippingGrid(77),locks=boards.main.children.filter(n=>n.className==='locked-cell'),padding=boards.main.children.filter(n=>n.className==='grid-padding79');
 assert.equal(locks.length,76);assert.equal(padding.length,0);
 assert.deepEqual(locks.map(n=>{const p=at(n);return p.row*9+p.col}),Array.from({length:76},(_,i)=>77+i));
 assert(locks.every(n=>at(n).row<17&&at(n).col<9),'every lock fits the approved tall 9-column × 17-row grid');
 assert.equal(+boards.main.dataset.rows,17);assert.equal(+boards.main.dataset.columns,9);assert.equal(boards.main.dataset.pages,undefined);
 assert(!boards.quest.children.length&&!boards.keys.children.length,'special boards do not inherit player capacity locks');
 assert.equal(shippingGrid(153).main.children.filter(n=>n.className==='locked-cell').length,0);
});
test('lock painter samples the complete new padlock at a uniform scale',()=>{
 const element=(tag,attrs={})=>{const n=new E(tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);return n};
 const ctx=run(read('PC-Preview/original-assets-r81.js'),{window:{},document:{createElementNS:(_,tag)=>new E(tag)}});
 vm.runInContext(segment('PC-Preview/concept-inventory-r62.js','function lockedCell79(','function grid(){'),Object.assign(ctx,{element}));
 const a=ctx.window.OuroborosOriginal81.data.assets.lock;
 for(const side of [26.4,33,77.7786612426]){
  const parent=new E('svg');ctx.lockedCell79(parent,[5,9,side,side]);assert.equal(parent.children.length,2);
  const [ground,glyph]=parent.children;
  assert.equal(ground.attrs.fill,'#0a0b0d');assert.equal(glyph.attrs['data-locked79-marker'],'silver-padlock');
  assert.equal(glyph.tag,'image');assert.equal(glyph.attrs.preserveAspectRatio,'xMidYMid meet');
  assert(Math.abs(+glyph.attrs.width/+glyph.attrs.height-a.size[0]/a.size[1])<1e-10);
  assert(glyph.attrs.href.endsWith('/r81/lock.png'));assert(!('viewBox' in glyph.attrs));
  assert(fs.existsSync(path.resolve(root,'PC-Preview',glyph.attrs.href)));
 }
});
test('shipping D-pad focus reaches every locked cell without moving the page or scrolling',()=>{
 const file='PC-Preview/reference-layout-r34.js',focus={board:'main',column:7,row:5,equipment:null,holding:null},viewport={scrollTop:0};
 const functions=['validGridCell79','clampGridFocus79','revealSpecial','moveFocus'].map(n=>func(file,n)).join('\n');
 const ctx=run(functions,{focus,inventoryTotalCells:153,inventoryCapacity:capacity,window:{OuroborosSpecialTray:{open:false},OuroborosGridPages79:{change:()=>false}},
  bounds:()=>({cols:9,rows:17,visible:17,cell:33,viewport,rect:{left:0,top:0,width:297},frame:{left:0,top:0,right:297,bottom:561}}),
  partyButtons80:()=>[],partyFocus80:null,
  blocked:()=>false,equipmentButton:()=>null,itemAtCursor:()=>null,equipmentButtons:()=>[],sideStorage:{hidden:true},paintFocus(){},footerSync(){}
 });
 const visited=new Set(),step=(dx,dy)=>{ctx.moveFocus(dx,dy);const index=focus.row*9+focus.column;assert(index<153);visited.add(index);assert.equal(viewport.scrollTop,0)};
 // Enter every locked cell from its real neighbour using the shipping handler.
 for(let index=77;index<153;index++){const col=index%9,row=Math.floor(index/9);focus.column=col?col-1:col;focus.row=col?row:row-1;step(col?1:0,col?0:1);assert.equal(focus.row*9+focus.column,index);}
 assert.equal(visited.size,76);assert.deepEqual([...visited].sort((a,b)=>a-b),Array.from({length:76},(_,i)=>77+i));
 focus.row=16;focus.column=8;step(1,0);assert.equal(focus.column,8);step(0,1);assert.equal(focus.row,16);
 assert.equal(viewport.scrollTop,0);
});
