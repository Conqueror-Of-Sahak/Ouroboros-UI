const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../PC-Preview/concept-system-r62.js'),'utf8');
class Node{
 constructor(){this.children=[];this.style={};this.attributes={};this.handlers={};this.scrollTop=0;this.id='';}
 append(n){this.children.push(n)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attributes[k]=v}
 addEventListener(k,f){(this.handlers[k]??=new Set()).add(f)}removeEventListener(k,f){this.handlers[k]?.delete(f)}
 fire(k,e={}){for(const f of [...(this.handlers[k]||[])])f({preventDefault(){},...e})}
 getBoundingClientRect(){return {top:20,height:this.rect?.[3]||100}}setPointerCapture(){}
}
function setup(){
 const nodes=new Map();const c={S:1,doc:{createElement:()=>new Node()},Number,Math,Object,
  node(parent,id){if(!nodes.has(id)){const n=new Node();n.id=id;nodes.set(id,n);parent.append(n)}return nodes.get(id)},
  box(n,r){n.rect=r},set(n,k,v){n.style[k]=v},qa(){return []},q(selector,n){return n.children.find(x=>x.className==='concept-scroll-thumb63')}};
 vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function scrollMetrics79('),source.indexOf('\nfunction text(')),c);
 return {c,nodes};
}
test('thumb size communicates visible proportion; edges and invalid offsets stay bounded',()=>{
 const {c}=setup();for(const [view,total] of [[12,16],[1,100],[16,16],[20,16],[0,16]])for(const offset of [-100,0,2,1000,NaN]){
  const m=c.scrollMetrics79(view,total,offset,517);
  assert(m.top>=m.padding&&m.top+m.length<=517-m.padding+1e-8);
  assert.equal(m.visible,total>view&&view>0);
 }
 const top=c.scrollMetrics79(12,16,0,517),bottom=c.scrollMetrics79(12,16,4,517);
 assert.equal(top.length,509*.75);assert.equal(top.top,4);assert.equal(bottom.top+bottom.length,513);
});
test('live thumb tracks real content, hides without overflow, and keeps a single scroll subscription',()=>{
 const {c,nodes}=setup(),scene=new Node(),list=new Node();list.clientHeight=12*41.5;list.scrollHeight=16*41.5;
 const mount=()=>c.scrollbar63(scene,'test-scroll',list,'08_System_Load',[1459,207,27,517],[1466,232,13,103],[]);
 mount();const owner=nodes.get('test-scroll'),handle=owner.children[0];assert.equal(handle.rect[2],18);assert.equal(handle.rect[3],381.75);
 list.scrollTop=list.scrollHeight-list.clientHeight;list.fire('scroll');assert.equal(handle.rect[1]+handle.rect[3],513);
 mount();assert.equal(list.handlers.scroll.size,1);
 list.scrollHeight=list.clientHeight;list.fire('scroll');assert(owner.hidden);assert.equal(owner.style.display,'none');assert.equal(owner.tabIndex,-1);
});
test('dragging a handle preserves the grab offset and reaches both ends; keyboard pages',()=>{
 const {c,nodes}=setup(),scene=new Node(),list=new Node();list.clientHeight=100;list.scrollHeight=1000;
 c.scrollbar63(scene,'drag',list,'08_System_Load',[0,0,27,517],[],[]);
 const owner=nodes.get('drag');list.scrollTop=450;list.fire('scroll');const top=owner.__metrics79.top;
 owner.fire('pointerdown',{pointerId:1,clientY:20+top+10});assert(Math.abs(list.scrollTop-450)<1e-8);
 owner.fire('pointermove',{clientY:10000});assert.equal(list.scrollTop,900);
 owner.fire('pointermove',{clientY:-1000});assert.equal(list.scrollTop,0);
 owner.fire('pointerup');assert.equal(owner.handlers.pointermove.size,0);
 owner.fire('keydown',{key:'PageDown'});assert.equal(list.scrollTop,85);owner.fire('keydown',{key:'End'});assert.equal(list.scrollTop,900);
 owner.fire('keydown',{key:'Home'});assert.equal(list.scrollTop,0);
});
