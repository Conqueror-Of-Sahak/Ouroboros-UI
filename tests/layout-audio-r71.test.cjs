const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const fixture=require('./as2-title-harness-r17.cjs');
test('actual title entry fades the five rows without mist and consumes held input through the full reveal',()=>{
 const f=fixture();
 for(let i=0;i<4;i++)f.host.createEmptyMovieClip('__OuroborosPortalRow'+i,50+i);
 f.host.createEmptyMovieClip('__OuroborosPortalSettingsRow49',54);
 f.advance(6500);f.title.press('key:13');f.advance(600);f.title.release('key:13');f.advance(33);
 assert.equal(f.title.phase,'entering');assert.equal(f.title.entryMorph.nodes.length,5);
 assert(f.title.entryMorph.nodes.every(n=>!n.target.mask&&n.target._alpha<100));assert.equal(f.owner.fog.active,false);
 f.advance(500);assert.equal(f.title.blocked(),true);assert.equal(f.title.phase,'entering');
 f.title.press('key:13');f.advance(1000);assert.equal(f.title.blocked(),true);
 f.title.release('key:13');f.advance(33);assert.equal(f.title.phase,'menu');
 assert(!f.host.__OuroborosPortalSettingsRow49.mask);
});
function audioFixture(){
 const objects=[],controls=new Map(),nodes=new Map();let phase=true;
 class Audio{constructor(src=''){this.src=src;this.paused=true;this.ended=false;this.currentTime=0;this.duration=60;this.readyState=4;this.starts=0;this.pauses=0;objects.push(this)}addEventListener(){}play(){this.paused=false;this.starts++;return Promise.resolve()}pause(){this.paused=true;this.pauses++}}
 const node=()=>({onclick(){},append(){},style:{},addEventListener(){},click(){}});
 for(const id of ['loadSelected','pauseSelect','soundStatus'])nodes.set(id,node());
 const continuing=node(),context={Audio,current:'main',pausePage:'Load',URL:{createObjectURL:()=> 'blob:custom-press',revokeObjectURL(){}},performance:{now:()=>500},localStorage:{getItem:()=>null,setItem(){}},
 document:{hidden:false,getElementById:id=>nodes.get(id),createElement:node,body:node(),querySelector:()=>continuing,addEventListener(){}},
 showScene(){},drawTools(){},toolsButton:(label,run)=>controls.set(label,run),window:{addEventListener(){},OuroborosTitle17:{state:{loaded:true},musicPhase:()=>phase,replay(){}}}};
 vm.createContext(context);const code=fs.readFileSync(path.join(root,'PC-Preview/fix42-audio.js'),'utf8').split('/* Optional quest cues')[0];vm.runInContext(code,context);
 return{objects,controls,api:context.window.OuroborosAudioPreview,setPhase:v=>phase=v};
}
test('intro audio continues in the menu with no second voice, reset or late-promise pause',async()=>{
 const f=audioFixture();f.controls.get('Enable supplied audio')();f.api.sync();
 const track=f.objects[0];assert(track.src.endsWith('title_screen.wav'));track.currentTime=17.4;
 f.setPhase(false);f.api.sync();await Promise.resolve();await Promise.resolve();
 assert.equal(track.currentTime,17.4);assert.equal(track.paused,false);assert.equal(track.starts,1);assert.equal(track.loop,true);
 assert.equal(f.objects.filter(a=>a.src.includes('main_menu')).length,0);
});
test('button sounds stay silent until enabled and supplied; disabling stops active clicks',async()=>{
 const f=audioFixture();f.controls.get('Enable supplied audio')();assert.equal(f.api.state().buttonSounds,false);
 assert.equal(f.api.click('main/load'),false);f.api.setButtonSounds(true);assert.equal(f.api.click('main/load'),false);
 f.api.chooseButtonSound({name:'my-press.wav'});assert.equal(f.api.click('main/load'),true);
 f.api.setButtonSounds(false);assert.equal(f.api.state().clickPlaying,false);
 assert.equal(f.objects.filter(a=>a.src.includes('default.wav')).length,0);
});
test('repeated tab changes discard outgoing captions before the next word appears',()=>{
 const src=fs.readFileSync(path.join(root,'PC-Preview/unified-menu-r44.js'),'utf8');
 const start=src.indexOf('function replacePaint('),next=src.indexOf('\nconst id=',start+10);
 const fn=src.slice(start,next<0?src.length:next);
 const ghosts=[{removed:false,remove(){this.removed=true}},{removed:false,remove(){this.removed=true}}];
 const cancelled=[],attrs={};const target={textContent:'INVENTORY',parentElement:{querySelectorAll:()=>ghosts},getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v};const effects=new Map([[target,{cancel(){cancelled.push(true)}}]]);
 const context={headerEffects:effects,fade:n=>effects.set(n,{cancel(){cancelled.push(true)}})};vm.createContext(context);
 vm.runInContext(fn+';this.replacePaint=replacePaint',context);
 context.replacePaint(target,'textContent','MAGIC',true);context.replacePaint(target,'textContent','PERK TREE',true);
 assert.equal(target.textContent,'PERK TREE');assert(ghosts.every(g=>g.removed));assert(cancelled.length>=2);
});
