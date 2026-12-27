/* Exercise the actual AVM1 controller body and its shared browser light data. */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {compileClass,types:{MovieClip}}=require('./as2-title-harness-r17.cjs');
const root=path.join(__dirname,'..'),spec=JSON.parse(fs.readFileSync(path.join(root,'authoring/loading_sunlight_r11.json')));
const light=require('../PC-Preview/loading-sunlight-renderer-r11.js').create(spec);
const browser={window:{},document:{getElementById(){return {}}},ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}},Uint8Array,Math,parseInt};
vm.createContext(browser);for(const name of ['surface-light-config-r28.js','surface-light-r28.js'])vm.runInContext(fs.readFileSync(path.join(root,'PC-Preview',name),'utf8'),browser);
const config=browser.window.OuroborosSurfaceLightConfigR28;
class Color {constructor(n){this.n=n}getTransform(){return this.n.transform||{ra:100,ga:100,ba:100,aa:100,rb:0,gb:0,bb:0,ab:0}}setTransform(v){this.n.transform=v}}
let now=0;const as={Math,Number,String,Array,parseInt,getTimer:()=>now,Color,MovieClip,OuroborosTheme:{clip:n=>n instanceof MovieClip},OuroborosSurfaceLightDataR28:{fields:config.fieldsHex,leaves:config.leaves,stops:config.shadowStops}};
vm.createContext(as);vm.runInContext(compileClass(fs.readFileSync(path.join(root,'authoring/theme/OuroborosSurfaceLightR28.as'),'utf8'),'OuroborosSurfaceLightR28'),as);
let delta=0,centrePeak=0;
for(const [x,y]of [[174,70],[1084,77],[1024,346],[640,360]])for(let ms=0;ms<12000;ms+=100){
 const a=as.OuroborosSurfaceLightR28.gain(ms,x,y),b=browser.window.OuroborosSurfaceLightR28.gain(light,ms,x,y);
 assert(Number.isFinite(a)&&a>=.94&&a<=1.65);delta=Math.max(delta,Math.abs(a-b));if(x===640)centrePeak=Math.max(centrePeak,a);
}
assert(delta<.025,'native and preview follow the same canopy phase');assert(centrePeak>1.2,'metal in the middle catches visible sunlight');
const host=new MovieClip(null,'root',0),driver=host.createEmptyMovieClip('driver',9000),background=host.createEmptyMovieClip('wallpaper',1),metal=host.createEmptyMovieClip('metal',2);
metal.bounds={xMin:600,xMax:680,yMin:340,yMax:380};
const control=new as.OuroborosSurfaceLightR28({host,driver,kind:'loadingmenu'});control.register(metal);control.register(metal);assert.equal(control.entries.length,1);
now=2000;host.__OuroborosLightTimeR28=2000;control.tick();assert(metal.transform);assert.equal(background.transform,undefined);assert.equal(metal.transform.aa,100);
assert.equal(metal.transform.ra,metal.transform.ga);assert.equal(metal.transform.ga,metal.transform.ba);
console.log('PASS: native/browser foreground light phase, centre glint, original alpha/hue and unregistered background; max gain difference',delta);
