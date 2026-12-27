/* Production Load sizing and route-state regression; no browser rendering. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const system=read('PC-Preview/concept-system-r62.js'),portal=read('PC-Preview/load-portal-r51.js');
const loadOuter=JSON.parse(/^const loadOuter=(.+);$/m.exec(system)[1]),loadMetal79=JSON.parse(/^const loadMetal79=(.+);$/m.exec(system)[1]);
assert(portal.includes('${q}>:not(.load-content):not(.keyline):not(.concept-load-frame69)'), 'legacy portal no longer hides the live frame');
const code=system.slice(system.indexOf('function resizeMainLoad69('),system.indexOf('function controllerGlyphs('));
const nodes=new Map(),make=id=>{const n={id,style:{display:'none'},dataset:{},children:[],scrollHeight:1000,clientHeight:603,scrollTop:0};nodes.set(id,n);return n;},panel=make('mainLoad'),list=make('mainSaves'),footer=make('footer'),owner=make('owner');
let surfaces=0;const artwork=[];const env={S:720/941,$:id=>nodes.get(id),node:(p,id,cls)=>{const n=nodes.get(id)||make(id);n.className=cls;p.children.push(n);return n;},box:(n,r)=>{n.rect=r;},set:(n,k,v)=>{if(n)n.style[k]=v;},qa:()=>[],q:s=>s==='.keyline'?footer:s==='.load-content>div:first-child'?owner:null,C:{surface:()=>surfaces++,art:(host,spec)=>artwork.push({host,spec})},referencePlate:()=>{},loadOuter,loadMetal79,samples63:{main:[]},gh:()=>[],gw:()=>[]};
const resize=new Function('with(this){return '+code+'}').call(env);resize(panel,null,true);
assert.deepEqual(panel.rect,[535,90,935,785]);const frame=nodes.get('conceptLoadFrame69');assert.equal(frame.style.display,'block');assert.deepEqual(frame.rect,[0,0,935,785]);assert.equal(frame.style['pointer-events'],'none');assert.equal(surfaces,1);assert.deepEqual(nodes.get('conceptLoadGround69').rect,[0,0,935,785]);assert.equal(list.style.height,603*env.S+'px');assert.deepEqual(footer.rect,[235,737,496,35]);
assert(panel.style['clip-path'].startsWith('polygon('));assert(loadOuter.length>4&&loadMetal79.length>0);
assert.deepEqual(artwork.map(p=>p.spec.rect),[[535,170,935,528],[535,420,22,200],[1448,420,22,200],[535,698,935,57]]);
for(const piece of artwork){assert.equal(piece.spec.scene,'silver-main-load-r79');assert.equal(piece.spec.keep,loadMetal79);assert.equal(piece.spec.remove,undefined);}
frame.style.display='none';resize(panel,null,true);assert.equal(frame.style.display,'block','repeat layout restores frame visibility');
// The same positive metal polygons feed preview and Scaleform. No opaque RGB
// screenshot or old baked heading owns the live Load/Character title.
const runtime=read('authoring/theme/OuroborosMainLayout61.as');
assert.deepEqual(JSON.parse(/function loadChrome79\(\):Array\s*\{\s*return\s*(\[.+?\]);/.exec(runtime)[1]),loadMetal79);
const saveSource=runtime.slice(runtime.indexOf('function savePanel('),runtime.indexOf('function settingsPanel('));
const saveCode=saveSource.replace(/:(?:MovieClip|TextField|Number|Object|Boolean|String|Array|Void)(?=[,;)=\s])/g,'');
const heading={text:'LOAD GAME',_alpha:0},nativePanel={ListHeading_mc:{heading},List_mc:{}};
const calls=[];const native={SCALE:env.S,owner:{},OuroborosTheme:{clip:n=>!!n,text:n=>!!n&&typeof n.text==='string'},
 move(){},contain(){},metadata(){},textIn:n=>n?.heading,R:(x,y,w,h)=>({x,y,w,h}),
 loadSurface(){heading._alpha=100;},prepareSaveList:n=>calls.push(['prepare',n]),saveRows:n=>calls.push(['rows',n]),saveScrollbar:(p,n)=>calls.push(['scroll',n])};
const savePanel=new Function('with(this){return '+saveCode+'}').call(native);
for(const text of ['LOAD GAME','CHARACTER','SELECT CHARACTER']){
 heading.text=text;heading._alpha=0;calls.length=0;savePanel({SaveLoadPanel_mc:nativePanel});
 assert.equal(heading._alpha,100,text+' remains a live heading after the complete native panel layout');
 assert.deepEqual(calls.map(p=>p[0]),['prepare','rows','scroll']);assert(calls.every(p=>p[1]===nativePanel.List_mc));
}
const outer=JSON.parse(/const plaqueOuter=(\[[^;]+\]);/.exec(system)[1]),titleOuter=JSON.parse(/const plaque=(\[[^;]+\]);/.exec(portal)[1]),runtimeOuter=JSON.parse(/function plaqueOuter\(\):Array\{return(\[.+?\]);/.exec(read('authoring/theme/OuroborosMainLayout61.as'))[1]),builtOuter=JSON.parse(/^OUTER = (.+)$/m.exec(read('authoring/build_intro_r71.py'))[1]);
assert.deepEqual(outer,titleOuter);assert.deepEqual(outer,runtimeOuter);assert.deepEqual(outer,builtOuter);assert.deepEqual(outer,JSON.parse(/^MAIN_OUTER=(.+)$/m.exec(read('authoring/restore_water_r70.py'))[1]));assert(outer.filter(([x])=>x<50).every(([,y])=>y<=922),'retired lower-left plinth lies outside all four masks');
for(const search of ['', '?backdrop=grey']){
 const listeners={},stateRoot={dataset:{}},main={hidden:false};
 const document={documentElement:stateRoot,body:{},getElementById:id=>id==='scene-main'?main:null,querySelectorAll:()=>[]};
 const window={addEventListener:(key,fn)=>listeners[key]=fn};
 vm.runInNewContext(read('PC-Preview/edge-review-r64.js'),{document,window,location:{search},URLSearchParams,Map,queueMicrotask:fn=>fn(),MutationObserver:class{observe(){}}});
 assert.equal(window.OuroborosEdgeReview64.state().mode,search?'grey':'world');window.OuroborosEdgeReview64.set(true);listeners['ouroboros-route-changed']();assert.equal(window.OuroborosEdgeReview64.state().mode,search?'grey':'world','normal Main visit restores scenery; explicit QA mode preserved');
}
assert(fs.existsSync(path.join(root,'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/main-world-r62.png')));
console.log(JSON.stringify({status:'passed',loadFrame:'visible 935x785 source pixels',rows:6,plaqueMasks:5,recoveredMetalCrops:4,continuousGround:true,liveNativeHeadings:3,reviewModes:['normal world','explicit grey'],scope:'production methods and asset/crop parity; no renderer screenshot'}));
