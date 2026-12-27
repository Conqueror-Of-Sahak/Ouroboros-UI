const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const project=path.resolve(__dirname,'..'),folder=path.join(project,'PC-Preview');
function boot(storage=new Map(),search=''){
 const browser=new EventTarget(),context=vm.createContext({window:browser,URLSearchParams,URL,Event,
  location:new URL('file:///work/chooser.html'+search),
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}});
 for(const file of ['inventory-art-catalog-r50.js','inventory-art-model-r50.js'])
  vm.runInContext(fs.readFileSync(path.join(folder,file),'utf8'),context);
 return browser.OuroborosInventoryArt50;
}
function values(api){return JSON.parse(JSON.stringify(api.values()));}
test('all 53 placements are independent and every asset is installed',()=>{
 const p=boot();assert.equal(p.rows.length,53);assert.equal(new Set(p.rows.map(r=>r.key)).size,53);
 const root=path.join(project,'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink');
 for(const r of p.rows)for(const treatment of p.styles){
  const before=values(p);if(!p.supports(r.key,treatment)){assert.equal(p.set(r.key,treatment),false);assert.deepEqual(values(p),before);continue;}assert(p.set(r.key,treatment));assert.deepEqual(values(p),{...before,[r.key]:treatment});
  for(const mode of ['off','soft','deep']){assert(p.setLight(mode));const png=p.file(r.key);if(png){assert(fs.statSync(path.join(root,png)).size>0,png);assert.equal(png.includes('/'+mode+'/'),mode!=='off');}}
 }
});
test('storage, URL and exported INI round-trip the same profile and depth',()=>{
 const store=new Map(),a=boot(store);
 a.set('health.frame','nordic');a.set('armor.icon','original');a.setLight('deep');
 const text=a.serialize();assert.equal((text.match(/^[\w.]+=\w+\r?$/gm)||[]).length,55);
 for(const b of [boot(store),boot(new Map(),new URL(a.link('menu.html')).search),boot()]){
  if(b.light()!=='deep')assert(b.loadINI(text));assert.equal(b.light(),'deep');assert.deepEqual(values(b),values(a));
 }
 const old=values(a);assert.equal(a.loadINI('[Artwork]\nhealth.icon=../../bad'),false);assert.equal(a.set('__proto__','original'),false);
 assert.equal(a.setLight('xx'),false);assert.deepEqual(values(a),old);assert.equal(a.light(),'deep');
 assert(a.loadINI('\uFEFF[LIGHTING]\r\nContactShadows=OFF'));assert.equal(a.light(),'off');assert.deepEqual(values(a),old);
});

test('legacy defaults migrate and newer explicit choices take precedence without changing other slots',()=>{
 const store=new Map([['ouroboros.inventory.art.v1',JSON.stringify({'health.icon':'relic','stats.frame':'relic','armor.frame':'nordic','character.frame':'original'})]]);
 const api=boot(store);assert.equal(api.get('health.icon'),'reference');assert.equal(api.get('armor.frame'),'nordic');assert.equal(api.get('character.frame'),'original');
 assert(api.loadINI('[Artwork]\nhealth.icon=relic\narmor.frame=nordic\n[Artwork52]\nhealth.icon=original'));
 assert.equal(api.get('health.icon'),'original');assert.equal(api.get('armor.frame'),'nordic');
 assert(api.loadINI('[Artwork]\nSchemaVersion=52\nhealth.icon=relic'));assert.equal(api.get('health.icon'),'relic');
 api.preset('reference');assert.equal(api.get('health.icon'),'reference');assert.equal(api.get('character.frame'),'original');
});
