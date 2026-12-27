/* Execute production AS2 handler bodies with engine display/native-call doubles.
   MTASC separately verifies the actual AVM1 bytecode compilation. */
const fs=require('fs'),assert=require('assert'),vm=require('vm');
const source=fs.readFileSync('authoring/theme/OuroborosFogReveal.as','utf8');
const fields=[...source.matchAll(/^    var (\w+):\w+;/gm)].map(m=>m[1]);
const sections=[...source.matchAll(/^    function (\w+)\(([^\n]*)\)(?::\w+)?\s*\{/gm)];
let now=0,calls=[];
const movie=(properties={})=>Object.assign({_movie:true,_name:'Menu',_visible:true,_alpha:100,setMask(){},getBounds(){return{xMin:0,yMin:0,xMax:1280,yMax:720}}},properties);
const ctx=vm.createContext({Math,Number,String,Array,isNaN,OuroborosMenuLayout:{interiorMotion59:true},getTimer:()=>now,TextField:function(){},OuroborosTheme:{clip:v=>v?._movie===true,text:()=>false},_global:{gfx:{io:{GameDelegate:{call:function(command){calls.push(command)}}}}}});
function clean(s){return s.replace(/:(?:Boolean|Number|String|Void|MovieClip|TextField|Function|Object|Array|Ouroboros\w+)\b/g,'');}
const methods={};
sections.forEach((m,i)=>{const end=i+1<sections.length?sections[i+1].index:source.lastIndexOf('}');let body=source.slice(m.index+m[0].length,end).trim();body=body.slice(0,body.lastIndexOf('}'));methods[m[1]]=vm.runInContext('(function('+clean(m[2])+'){with(this){'+clean(body)+'}})',ctx);});
const entry=target=>({target,mask:{removeMovieClip(){}},edge:{removeMovieClip(){}}});
function fixture(kind='startmenu',realCollector=false){
 now=0;calls=[];ctx._global.__OuroborosActionOwner=undefined;
 const system=movie({currentState:0,iCurrentState:0}),journal=movie({iCurrentTab:0,SystemFader:{Page_mc:system}}),menu=movie({currentState:'Main'});
 const host=movie({__OuroborosFogDurationMs:1075,Menu_mc:menu,QuestJournalFader:{Menu_mc:journal},ConfigPanelFader:{_visible:false,configPanel:{_visible:false}}});
 menu._parent=host;
 const owner={kind,host,journal:()=>kind==='journalmenu',ticks:12,driver:movie(),live:{passive(){}}};
 const gate={};for(const f of fields)gate[f]=undefined;Object.assign(gate,methods);gate.OuroborosFogReveal(owner);
 if(realCollector)gate.add=target=>gate.nodes.push(entry(target));
 else gate.collect=()=>{if(!gate.nodes.length)gate.nodes=[entry(movie())];};
 gate.draw=(n,p)=>n.phase=p;gate.stamp=gate.fingerprint();gate.lifecycle();
 return {gate,host,menu,journal,system};
}
function exit(gate){
 const end=gate.started+gate.span;
 now=end-1;gate.advance();assert.equal(gate.closing,true);assert.equal(gate.nodes[0].phase>0,true);
 now=end;gate.advance();assert.equal(gate.nodes[0].phase,0);assert.equal(gate.settling,-1);
 now=end+1;gate.advance();
}
function enter(gate){gate.advance();gate.advance();assert(gate.active&&!gate.closing);now=gate.started+gate.span;gate.advance();assert(!gate.busy());}
{
 const {gate,menu}=fixture();let actual=0;
 menu.onMainButtonPress=function(){actual++;this.currentState='SaveLoad'};gate.lifecycle();
 menu.onMainButtonPress();menu.onMainButtonPress();assert.equal(actual,0);assert.equal(menu.currentState,'Main');
 exit(gate);assert.equal(actual,1);assert.equal(menu.currentState,'SaveLoad');assert.equal(gate.scopeName,'main-panel');
 assert.equal(gate.settling,2);gate.advance();gate.advance();assert(gate.active&&!gate.closing);assert.equal(gate.nodes[0].phase,0);
 menu.onMainButtonPress();assert.equal(actual,1,'entry blocks duplicate activation');now+=1075;gate.advance();assert(!gate.busy());
}
{
 // Real collector, verified upstream clip names: only the save/confirmation
 // panel is masked. Opening it from Home has no artificial empty-menu exit.
 const {gate,menu,host}=fixture('startmenu',true);
 for(const name of ['MainListHolder','MainRowBackground_mc','Logo_mc','GameLogo_mc','HVersionText'])menu[name]=movie({_name:name,_parent:menu,__OuroborosComponent:true});
 host.ambient=movie({_name:'main_mist',_parent:host,__OuroborosComponent:true});
 let opens=0;
 menu.onMainButtonPress=function(){opens++;this.currentState='SaveLoad';this.SaveLoadPanel_mc=movie({_name:'SaveLoadPanel_mc',_parent:this,__OuroborosComponent:true});};
 gate.lifecycle();menu.onMainButtonPress();assert.equal(opens,1);assert.equal(gate.nodes.length,1);assert.strictEqual(gate.nodes[0].target,menu.SaveLoadPanel_mc);assert.equal(gate.nodes[0].phase,0,'incoming panel is masked synchronously');
 enter(gate);menu.OnSaveLoadPanelBackClicked=function(){this.SaveLoadPanel_mc._visible=false;this.currentState='Main'};gate.lifecycle();menu.OnSaveLoadPanelBackClicked();
 assert.equal(gate.nodes.length,1);assert.strictEqual(gate.nodes[0].target,menu.SaveLoadPanel_mc);exit(gate);assert.equal(menu.currentState,'Main');gate.advance();gate.advance();assert(!gate.busy());
 // Initial and committed full exits still include the main controls, but
 // permanent ambient mist stays outside the menu-pixel masks.
 gate.scopeName='all';gate.collect(host,0);assert(gate.nodes.some(n=>n.target===menu.MainListHolder));assert(!gate.nodes.some(n=>n.target===host.ambient));
}
for(const command of ['LoadGame','ContinueLastSavedGame','StartNewGame','QuitToMainMenu','QuitToDesktop']){
 const {gate,menu}=fixture();menu.onAcceptPress=function(){ctx._global.gfx.io.GameDelegate.call(command,[])};gate.lifecycle();
 menu.onAcceptPress();assert.deepEqual(calls,[]);exit(gate);
 assert.deepEqual(calls,[],'confirmation exit must not bypass the committed full-menu exit');assert.equal(gate.scopeName,'all');exit(gate);
 assert.deepEqual(calls,[command]);assert(gate.host.__OuroborosFogClosed);menu.onAcceptPress();ctx._global.gfx.io.GameDelegate.call(command,[]);assert.deepEqual(calls,[command]);
}
{
 // Delayed native save and CloseMenu callbacks are a sequence, not duplicate
 // activations. Both survive the scoped action and only one save is dispatched.
 const {gate,system}=fixture('quest_journal');system.onAcceptPress=function(){this.bMenuClosing=true;};gate.lifecycle();
 system.onAcceptPress();exit(gate);
 ctx._global.gfx.io.GameDelegate.call('SaveGame',[0]);ctx._global.gfx.io.GameDelegate.call('CloseMenu',[]);ctx._global.gfx.io.GameDelegate.call('SaveGame',[0]);
 assert.deepEqual(calls,[]);gate.advance();assert(gate.closing);assert.equal(gate.scopeName,'all');exit(gate);
 assert.deepEqual(calls,['SaveGame','CloseMenu']);ctx._global.gfx.io.GameDelegate.call('SaveGame',[0]);assert.deepEqual(calls,['SaveGame','CloseMenu']);
}
{
 // Native save UI can wait in TRANSITIONING until the delayed callback runs.
 // Waiting for the panel's settling state here would deadlock the save.
 const {gate,system}=fixture('quest_journal');system.TRANSITIONING_STATE=99;
 system.onAcceptPress=function(){this.bMenuClosing=true;this.iCurrentState=99;};gate.lifecycle();
 system.onAcceptPress();exit(gate);assert.equal(gate.settling,2);
 ctx._global.gfx.io.GameDelegate.call('SaveGame',[0]);ctx._global.gfx.io.GameDelegate.call('CloseMenu',[]);
 assert(gate.busy());gate.advance();assert(gate.closing&&gate.active);assert.equal(gate.scopeName,'all');
 exit(gate);assert.deepEqual(calls,['SaveGame','CloseMenu']);assert(gate.host.__OuroborosFogClosed);
}
{
 const {gate,journal}=fixture('quest_journal');let pages=0;const item={};
 journal.onTabClick=function(){this.iCurrentTab=1};journal.onTabChange=function(){pages++};gate.lifecycle();
 journal.onTabClick({item});journal.onTabChange({item});assert.equal(journal.iCurrentTab,0);assert.equal(pages,0);exit(gate);assert.equal(journal.iCurrentTab,1);assert.equal(pages,1);assert.equal(gate.scopeName,'journal-content');
}
{
 const {gate,host}=fixture('quest_journal');gate.begin(false);host.__OuroborosBeginExternalExit();gate.advance();assert(gate.externalExit);
 now=1075;gate.advance();gate.advance();assert(!gate.externalExit&&gate.closing);assert.equal(gate.scopeName,'all');exit(gate);assert(host.__OuroborosExitFinished);
}
{
 const {gate,host}=fixture('quest_journal');host.__OuroborosExitScope48='journal-content';
 host.__OuroborosBeginExternalExit();gate.advance();assert.equal(gate.scopeName,'journal-content');
 assert(!gate.nodes.some(n=>['__OuroborosEdging','__OuroborosPanel','__OuroborosFooter'].includes(n.target._name)));
 exit(gate);assert(host.__OuroborosExitFinished);
}
{
 const {gate,menu}=fixture();menu.onMainButtonPress=function(){this.currentState='SaveLoad'};gate.lifecycle();menu.onMainButtonPress();exit(gate);gate.advance();gate.advance();
 ctx._global.gfx.io.GameDelegate.call('LoadGame',[0]);assert.deepEqual(calls,[]);assert(gate.terminalPending);
 now+=1075;gate.advance();gate.advance();assert(gate.closing);exit(gate);assert.deepEqual(calls,['LoadGame']);
}
{
 const {gate,system}=fixture('quest_journal');system.handleInput=function(){this.currentState=1;return true;};gate.lifecycle();
 system.handleInput({navEquivalent:'tab',value:'keyDown'},[]);exit(gate);assert.equal(system.currentState,1);assert(!gate.host.__OuroborosFogClosed,'Back inside settings must form the parent panel');
}
{
 // Tab Back is deferred. Its physical release can arrive while the old
 // panel is still dissolving; native held-key latches must see down then up.
 const {gate,menu}=fixture();let backs=0;const events=[];menu.held=false;
 menu.handleInput=function(event){events.push(event.value);if(event.value==='keyUp'){this.held=false;return true;}if(!this.held){this.held=true;backs++;}return true;};gate.lifecycle();
 menu.handleInput({navEquivalent:'tab',value:'keyDown',code:9},[]);
 menu.handleInput({navEquivalent:'tab',value:'keyUp',code:9},[]);
 assert.deepEqual(events,[]);exit(gate);assert.deepEqual(events,['keyDown','keyUp']);assert.equal(menu.held,false);assert.equal(backs,1);enter(gate);
 menu.handleInput({navEquivalent:'tab',value:'keyDown',code:9},[]);menu.handleInput({navEquivalent:'tab',value:'keyUp',code:9},[]);exit(gate);assert.equal(backs,2);assert.equal(menu.held,false);
}
{
 // Gamepad Back dispatches its press through the native input handler first.
 // Its release must stay live while the separately gated cancel is pending.
 const {gate,menu}=fixture();let backs=0;menu.held=false;
 menu.onCancelPress=function(){backs++;};
 menu.handleInput=function(event){if(event.value==='keyUp'){this.held=false;return true;}if(!this.held){this.held=true;this.onCancelPress();}return true;};gate.lifecycle();
 menu.handleInput({navEquivalent:'gamepad_b',value:'keyDown'},[]);assert(menu.held);assert.equal(backs,0);
 menu.handleInput({navEquivalent:'gamepad_b',value:'keyUp'},[]);assert.equal(menu.held,false);exit(gate);assert.equal(backs,1);
}
for(const route of ['SmrStartSettings','SmrCancelSettings','ConfirmDefaultSettings','SmrLoadConfirmYes','SmrLoadConfirmNo']){
 const {gate,menu}=fixture();let calls=0;menu[route]=function(){calls++;};gate.lifecycle();
 menu[route]();menu[route]();assert.equal(calls,0);assert.equal(gate.scopeName,'main-panel');exit(gate);assert.equal(calls,1);
}
{
 const {gate,host}=fixture('quest_journal');host.__OuroborosGateStart=1;gate.begin(false);
 now=5000;gate.advance();assert.equal(gate.nodes[0].phase,0);assert(gate.active);
 delete host.__OuroborosGateStart;now=5538;gate.advance();assert(gate.nodes[0].phase>.4&&gate.nodes[0].phase<.6);
}
{
 // Entry is 8% faster in speed, after the same full-length exit completes.
 const {gate}=fixture();gate.begin(true);assert.equal(gate.span,1075);
 gate.begin(false);assert.equal(gate.span,1075/1.08);
 gate.begin(false,undefined,2160);assert(Math.abs(gate.span-2000)<1e-9);
}
{
 // Run production polygon/plume drawing for both colors. Only the gradient's
 // RGB colors may differ: vertex positions, masks, alpha, rim and motion must
 // agree at every phase, including narrow/tall component bounds.
 const recorder=()=>{const calls=[];return{calls,clear(){calls.length=0},
  beginFill(...a){calls.push(['fill',...a])},endFill(){calls.push(['end'])},
  moveTo(...a){calls.push(['move',...a])},lineTo(...a){calls.push(['line',...a])},
  lineStyle(...a){calls.push(['stroke',...a])},
  beginGradientFill(...a){calls.push(['gradient',...a])}}};
 let cases=0;
 for(const [w,h] of [[1280,720],[400,143],[165,30],[24,300]])
 for(const phase of [0,.1,.3,.5,.8,1]) {
  const draw=white=>{const mask=recorder(),edge=recorder();
   const state={white,triangle:methods.triangle};
   const entry={mask,edge,b:{xMin:0,yMin:0,xMax:w,yMax:h},cols:1,rows:1,
    verts:[{x:0,y:0,v:.1},{x:w,y:0,v:.65},{x:0,y:h,v:.9},{x:w,y:h,v:.3}]};
   methods.draw.call(state,entry,phase);
   return {mask:mask.calls,edge:edge.calls.map(call=>call[0]==='gradient'?[call[0],call[1],'vapor RGB',...call.slice(3)]:call)};
  };
  assert.deepEqual(draw(false),draw(true),'white changes shape/alpha at '+[w,h,phase]);cases++;
 }
 assert.equal(cases,24);
}
{
 const {gate}=fixture('startmenu');gate.begin(false);now=gate.span*.25;gate.advance();
 assert(Math.abs(gate.nodes[0].phase-.103515625)<1e-10,'Load uses the same quintic curve as Inventory');
}
for(const kind of ['quest_journal','pausemenu']){
 const {gate}=fixture(kind);gate.begin(true);assert.equal(gate.span,1075);
 gate.begin(false);assert.equal(gate.span,1075);
 now=268.75;gate.advance();assert(Math.abs(gate.nodes[0].phase-.15625)<1e-10);
}
console.log('PASS: scoped AS2 gates, HUD-matched Journal duration/curve, Load timing/curve and 24 white/black parity cases');
