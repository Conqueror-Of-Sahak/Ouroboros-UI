/* Exercise the actual preview controller with DOM/event doubles and its real
   Skia renderer. This checks integration logic, not browser layout/rendering. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..'),spec=JSON.parse(fs.readFileSync(path.join(root,'authoring/dynamic_sunlight_r10.json')));
const render=require('../PC-Preview/dynamic-sunlight-renderer-r10.js');
const loadingSpec=JSON.parse(fs.readFileSync(path.join(root,'authoring/loading_sunlight_r11.json')));
const loadingModule=require('../PC-Preview/loading-sunlight-renderer-r11.js');const lightingCalls=[],fogCalls=[],claims=[];
const buttonModule=require('../PC-Preview/main-buttons-renderer-r14.js');const buttonConfig=JSON.parse(fs.readFileSync(path.join(root,'PC-Preview/main-buttons-config-r14.js'),'utf8').split('window.OuroborosMainButtonsConfigR14=')[1].trim().replace(/;$/,''));const buttonCalls=[];
const fogModule=require('../PC-Preview/main-sunlight-renderer-r13.js');const fogConfig=JSON.parse(fs.readFileSync(path.join(root,'PC-Preview/main-sunlight-config-r13.js'),'utf8').split('window.OuroborosMainSunlightConfigR13=')[1].trim().replace(/;$/,''));
const assets={silver:'loading-main-nologo-r7.png',crimson:'loading-main-crimson-r7.png',ultraSilver:'loading-main-ultra-silver-r7.png'};
const events={},observers=[],resize=[],canvases=[],callbacks=new Map(),errors=[];let sequence=0,now=0;
class ImageDouble{
 constructor(){this.complete=false;this.naturalWidth=0;}
 set src(url){this._src=url;loadImage(url).then(image=>{this.decoded=image;this.naturalWidth=image.width;this.naturalHeight=image.height;this.complete=true;this.onload?.();}).catch(error=>this.onerror?.(error));}
 get src(){return this._src;}
}
function canvasNode(){
 const inner=createCanvas(300,150),context=inner.getContext('2d');
 const proxy=new Proxy(context,{get(target,key){if(key==='drawImage')return (image,...args)=>target.drawImage(image.decoded||image,...args);const value=target[key];return typeof value==='function'?value.bind(target):value;},set(target,key,value){target[key]=value;return true;}});
 const node={style:{},dataset:{},hidden:false,setAttribute(){},getContext(){return proxy},inner,
  get width(){return inner.width},set width(v){inner.width=v},get height(){return inner.height},set height(v){inner.height=v}};
 canvases.push(node);return node;
}
function section(name){
 const source={localName:'img',src:path.join(root,'PC-Preview/review-art',assets.silver),currentSrc:'',nextElementSibling:null,after(node){this.nextElementSibling=node;}};
 return {name,hidden:name!=='loading',source,classList:{contains(){return true;},add(name){this[name]=true;}},querySelector(){return source;},hasAttribute(){return false;}};
}
const scenes={main:section('main'),loading:section('loading')},screen={width:1280,getBoundingClientRect(){return {width:this.width}}};
const buttons=buttonConfig.buttons.map((b,index)=>({disabled:false,active:false,hover:false,events:{},classList:{add(name){this[name]=true;}},children:[],append(node){this.children.push(node);},addEventListener(name,fn){this.events[name]=fn;},matches(selector){return selector===':hover'?this.hover:this.active;}}));
const document={querySelectorAll(){return buttons;},hidden:false,baseURI:'file://'+root+'/PC-Preview/',documentElement:{dataset:{reviewEdition:'silver'}},
 getElementById(id){if(id==='screen')return screen;return scenes[id.replace('scene-','')];},
 createElement(tag){if(tag==='style')return {tagName:'STYLE',textContent:''};assert.equal(tag,'canvas');return canvasNode();},
 addEventListener(name,fn){events[name]=fn;},head:{append(node){assert.equal(node.tagName,'STYLE')}}};
const window={document,devicePixelRatio:1,OuroborosSunlightSpecR10:spec,OuroborosSunlightRendererR10:render,OuroborosLoadingSunlightSpecR11:loadingSpec,OuroborosLoadingSunlightRendererR11:{create:s=>loadingModule.create(s,createCanvas)},OuroborosLoading48:{driveLighting:(ms,gains,scatter)=>lightingCalls.push({ms,gains,scatter})},__previewFailure:e=>errors.push(e)};
window.OuroborosMainButtonsConfigR14=buttonConfig;window.OuroborosMainButtonsRendererR14={create:(s,c,l)=>{const r=buttonModule.create(s,c,l,createCanvas);return {paintButton:(ctx,bg,label,...args)=>{buttonCalls.push(args);return r.paintButton(ctx,bg.decoded||bg,label.decoded||label,...args)}}}};window.OuroborosMainSunlightConfigR13=fogConfig;window.OuroborosMainSunlightRendererR13={create:(s,c,l)=>{const r=fogModule.create(s,c,l,createCanvas);return {paintFog:(ctx,img,ms,w,h)=>{fogCalls.push(ms);return r.paintFog(ctx,img.decoded||img,ms,w,h)}}}};window.OuroborosMain50={setExternalLighting:v=>claims.push(v)};
const context=vm.createContext({window,document,asset:name=>path.join(root,name.startsWith('ouroboros_main_button')?'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink':'authoring/approved-art-source',name),console:{error:e=>errors.push(String(e))},URL,Image:ImageDouble,
 MutationObserver:class{constructor(fn){observers.push(fn)}observe(){}},ResizeObserver:class{constructor(fn){resize.push(fn)}observe(){}},
 getComputedStyle:node=>({display:node.hidden?'none':'block'}),
 requestAnimationFrame:fn=>{const id=++sequence;callbacks.set(id,fn);return id},cancelAnimationFrame:id=>callbacks.delete(id)});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function settle(){for(let i=0;i<100;i++){if(window.OuroborosSunlightR10&&canvases.length===6&&canvases.every(c=>!c.hidden))return;await delay(20);}throw Error('Preview images did not settle');}
function tick(ms=34){now+=ms;const pending=[...callbacks.values()];callbacks.clear();for(const fn of pending)fn(now);}
(async()=>{
 vm.runInContext(fs.readFileSync(path.join(root,'PC-Preview/main-sunlight-r14.js'),'utf8'),context);await settle();
 const api=window.OuroborosSunlightR10;assert.equal(canvases.length,6);assert(api.running);
 tick();tick();const active=api.elapsedMs;assert(active>0);
 api.pause();tick();assert.equal(api.elapsedMs,active);assert(!api.running);
 api.seek(12000);assert.equal(api.frameIndex,0);api.seek(NaN);assert.equal(api.frameIndex,0);
 api.play();document.hidden=true;events.visibilitychange();assert(!api.running);tick();assert.equal(api.frameIndex,0);
 document.hidden=false;events.visibilitychange();assert(api.running);
 scenes.loading.hidden=true;for(const fn of observers)fn();assert(!api.running);
 scenes.main.hidden=false;for(const fn of observers)fn();assert(api.running);
 for(const edition of ['ultraSilver','crimson','silver']){
  document.documentElement.dataset.reviewEdition=edition;
  for(const scene of Object.values(scenes))scene.source.src=path.join(root,'PC-Preview/review-art',assets[edition]);
  api.sync();await settle();api.pause();api.seek(7000);
  assert.equal(api.state().edition,edition);assert(canvases.slice(0,2).every(c=>c.dataset.edition===edition));assert.equal(canvases.length,6);
  api.play();
 }
 api.pause();screen.width=3840;for(const fn of resize)fn();assert(canvases.slice(0,2).every(c=>c.width===3840&&c.height===2160));assert(canvases.slice(2).every(c=>c.width===800&&c.height===200));
 assert.deepEqual(errors,[]);assert.equal(callbacks.size,0);assert(fogCalls.length>0&&claims.includes(true));assert(scenes.main.classList['main-fog-r13-ready']);
 api.seek(120001);assert.equal(api.elapsedMs,120001,'Main fog must not jump at the old two-minute wrap');api.seek(4092000);assert.equal(api.elapsedMs,0);
 const report={result:'passed',method:'Production controller + renderer with DOM/event doubles',actualBrowserExecuted:false,checks:['one canvas per scene','loaded source visibility','real frame progression','pause/play/seek/wrap','hidden-document pause','hidden-scenes pause','main/loading resume','all material/source switches','no duplicate overlays','4K viewport sizing','no controller errors']};
 assert(lightingCalls.length>0,'Real indicator lighting must be driven');
 assert(lightingCalls.some(c=>Object.keys(c.gains).length===9&&Object.keys(c.scatter).length===2));
 report.checks.push('shared backdrop/indicator clock','all nine foreground lighting gains','spatial main-fog renderer driven','duplicate CSS mist suppressed only when replacement is ready','fog continuity beyond two minutes','complete 4092-second light/fog wrap');
 assert(buttonCalls.length>0);assert(buttons.every(b=>b.classList['main-button-r14-ready']));
 buttons[0].active=true;buttons[0].events.focus();assert.equal(buttonCalls.at(-4).at(-1).glow,.72);
 buttons[0].hover=true;buttons[0].events.pointerenter();assert(buttonCalls.at(-4).at(-1).pressed);
 buttons[0].disabled=true;buttons[0].events.focus();assert.equal(buttonCalls.at(-4).at(-1).glow,0);
 assert(buttons.every(b=>b.children.length===1));
 report.checks.push('four native-size button canvases','loaded-only replacement of legacy frames','button/backdrop/fog share one clock','hover and keyboard selection','disabled buttons do not highlight','no duplicate button canvases');
 const output=process.argv[2];if(output)fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
