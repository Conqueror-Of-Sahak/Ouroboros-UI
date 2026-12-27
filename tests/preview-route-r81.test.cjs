'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const layout=JSON.parse(fs.readFileSync(path.join(root,'authoring/approved-inventory-layout-r79.json'),'utf8'));
for(const edition of ['Silver','Crimson']){
 const html=fs.readFileSync(path.join(root,`PC-Preview/Ouroboros_${edition}_Fix62_PC_Preview.html`),'utf8');
 const body=html.match(/<script[^>]*data-preview-source="menu-interiors-r46.js"[^>]*>([\s\S]*?)<\/script>/)[1];
 const start=body.indexOf('const requested='),end=body.indexOf("document.querySelector('.brand b')",start);
 assert(start>=0&&end>start,'The shipped route owner must be present');
 const code=body.slice(start,end);
 function route(tab){
  const events=[],ctx={URLSearchParams,location:{search:'?tab='+tab},pauseTab:'SYSTEM',pausePage:'Load',
   renderPause:()=>events.push(['render']),showScene:scene=>events.push(['scene',scene]),
   window:{OuroborosUnified44:{select:index=>events.push(['select',index]),sync:()=>events.push(['sync'])}}};
  vm.runInNewContext(code,ctx);return{events,ctx};
 }
 test(edition+': delivered direct links select existing current tabs',()=>{
  for(const tab of layout.nav.tabs){const {events}=route(tab.id);assert.deepEqual(events,[['select',layout.nav.tabs.findIndex(t=>t.id===tab.id)]]);}
  assert.deepEqual(route('quests').events,[['select',layout.nav.tabs.findIndex(t=>t.id==='journal')]]);
  assert.deepEqual(route('unknown').events,[]);
 });
 test(edition+': General Stats opens its page inside the System route',()=>{
  const {events,ctx}=route('stats');assert.equal(ctx.pauseTab,'GENERAL STATS');assert.equal(ctx.pausePage,'General');
  assert.deepEqual(events,[['render'],['scene','pause'],['sync']]);
 });
}
