// Production layout and callback checks; this does not emulate Skyrim rendering.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
function body(source,name){const start=source.indexOf('function '+name+'(');assert(start>=0);let end=source.indexOf('{',start)+1,depth=1;while(depth){depth+=(source[end]==='{')-(source[end]==='}');end++;}return source.slice(start,end);}
const L=JSON.parse(read('authoring/approved-inventory-layout-r79.json'));
test('17 by 9 grid has no ornamental frame or empty lower panel; original cells stay fixed',()=>{
 assert.equal(L.grid.columns,17);assert.equal(L.grid.visibleRows,9);assert.equal(L.grid.totalCells,153);assert.equal(L.grid.baseCells,77);
 assert.equal(L.grid.cell,36.60172294117647);assert.equal(L.grid.ornamentalFrame,false);
 const [x,y,w,h]=L.grid.rect;assert(Math.abs(w/17-L.grid.cell)<1e-6&&Math.abs(h/9-L.grid.cell)<1e-6);
 assert(Math.abs(L.rects.outerFrame[1]+L.rects.outerFrame[3]-y-h-22)<1e-6);
 let removed=0,updated=0;const c={$:()=>({remove(){removed++;}}),updateRange(){updated++;}};
 vm.createContext(c);vm.runInContext(body(read('PC-Preview/concept-inventory-r62.js'),'frame'),c);c.frame();assert.equal(removed,1);assert.equal(updated,1);
});
test('selection raises portrait without resizing its photo',()=>{
 for(const p of L.party.cells){assert.equal(p.photoRect[2],p.selectedPhotoRect[2]);assert.equal(p.photoRect[3],p.selectedPhotoRect[3]);assert(p.selectedPhotoRect[1]<p.photoRect[1]);}
});
test('System option and Back execute the existing native tab callback, including keyboard focus',()=>{
 const source=body(read('authoring/theme/OuroborosConceptSystem62.as'),'statsOption79').replace(/:\s*(Number|String|Boolean|MovieClip|TextField|TextFormat|Function|Array|Object|Void|OuroborosConceptSystem62)\b/g,'');
 let focus=null,originalCalls=0;const calls=[],menu={StatsTab:{name:'stats'},SystemTab:{name:'system'},onTabClick:e=>calls.push(e.item.name),TabButtonGroup:{setSelectedButton:t=>calls.push('selected:'+t.name)}};
 const ctx={Array,host:{QuestJournalFader:{Menu_mc:menu}},S:1,OuroborosTheme:{clip:n=>!!n},Selection:{getFocus:()=>focus,setFocus:n=>focus=n},TextFormat:function(){}};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 const owner={host:ctx.host,first:page=>page.list,rectangle:r=>({x:r[0],y:r[1],w:r[2],h:r[3]})};
 function page(){return{list:{entryList:[1,2,3],selectedIndex:2},getNextHighestDepth:()=>1,handleInput(){originalCalls++;return false;},createEmptyMovieClip(name){return this[name]={getNextHighestDepth:()=>1,clear(){},lineStyle(){},beginFill(){},moveTo(){},lineTo(){},endFill(){},createTextField(){this.label={setNewTextFormat(){},setTextFormat(){}};}};}};}
 ctx.rectangle=owner.rectangle;const system=page(),stats=page();ctx.statsOption79.call(owner,system,false);ctx.statsOption79.call(owner,stats,true);
 system.GeneralStats79.onRelease();stats.BackToSystem79.onRelease();assert.deepEqual(calls,['stats','selected:stats','system','selected:system']);calls.length=0;
 system.handleInput({navEquivalent:'down',value:'keyDown'});system.handleInput({navEquivalent:'enter',value:'keyDown'});assert.deepEqual(calls,['stats','selected:stats']);
 stats.handleInput({navEquivalent:'gamepad_b',value:'keyDown'});assert.equal(calls.at(-1),'selected:system');
 system.__StatsOptionFocus79=false;focus=null;system.handleInput({navEquivalent:'left',value:'keyDown'});assert.equal(originalCalls,1);
});
test('both fog paths leave framed ancestors and stationary artwork out of their animation targets',()=>{
 const source=read('PC-Preview/fix62-fog-morph.js');const c={visible:()=>true,excluded:'art',Node:{TEXT_NODE:3},document:{},current:'pause',outermost:n=>n};
 function node(id,art=false,children=[]){return{id,tagName:'DIV',className:'',dataset:{},textContent:id,children,childNodes:children,matches:s=>s==='art'?art:false,querySelector:s=>children.find(n=>n.matches(s)||n.querySelector(s)),closest:()=>null,getAttribute:()=>null,getBoundingClientRect:()=>({x:0,y:0,width:200,height:80})};}
 const frame=node('frame',true),text=node('quest-description'),panel=node('panel',false,[frame,text]);c.document.getElementById=()=>({querySelectorAll:()=>[panel]});
 vm.createContext(c);vm.runInContext(body(source,'contentLeaves')+'\n'+body(source,'contentPaint'),c);const out=[];c.contentLeaves(panel,out);assert.deepEqual(out,[text]);assert.deepEqual(Array.from(c.contentPaint('journal-detail').values()),[text]);
});
