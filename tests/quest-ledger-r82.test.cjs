// Execute the shipped AS2 accordion with display-list/native-list doubles.
// This checks data preservation, focus, overflow and hit areas, not rendering.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {compileClass,types:{MovieClip,TextField}}=require('./as2-title-harness-r17.cjs');
const source=fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosQuestLedger80.as'),'utf8');
const prefix=source.slice(0,source.indexOf('    function OuroborosQuestLedger80('));
const initial=[...prefix.matchAll(/var (\w+):\w+=([^;]+);/g)].map(m=>`this.${m[1]}=${m[2]};`).join('');
const normalized=source.replace(/:Ouroboros(?:ConceptWorld62|QuestLedger80)\b/g,':Object')
 .replace(/^(\s{4}var \w+:\w+)=[^;]+;/gm,'$1;');
const code=compileClass(normalized,'OuroborosQuestLedger80').replace('with(this){',initial+'with(this){');
const root=new MovieClip(null,'root',0),page=root.createEmptyMovieClip('Page',1),list=page.TitleList=page.createEmptyMovieClip('TitleList',1);
const listeners=new Set();let highlights=0,activations=0;
const context={MovieClip,TextField,Math,Number,String,Array,isNaN,
 Mouse:{addListener:l=>listeners.add(l),removeListener:l=>listeners.delete(l)},
 _root:root,_global:{gfx:{managers:{FocusHandler:{instance:{getFocus:()=>list}}}}}};
vm.createContext(context);vm.runInContext(code,context,{filename:'OuroborosQuestLedger80.as (transpiled)'});
const fit={
 visible:()=>true,
 rect(parent,r){const p={x:r[0],y:r[1]};parent.globalToLocal(p);return{x:p.x,y:p.y,w:r[2],h:r[3]};},
 text(field,r,size){const b=this.rect(field._parent,r);Object.assign(field,{_x:b.x,_y:b.y,_width:b.w,_height:b.h,fontSize:size});},
 original(parent,name,key,r){let art=parent[name];if(!art)art=parent.createEmptyMovieClip(name,parent.getNextHighestDepth());art.key=key;art.sourceRect=r;return art;}
};
page.handleInput=()=>false;page.onQuestHighlight=()=>{++highlights;};page.onTitleListSelect=()=>{++activations;};
// The production preview's 13 records provide the reference data set.
const core=fs.readFileSync(path.join(__dirname,'../PC-Preview/preview-core-r45.js'),'utf8');
const samples=vm.runInNewContext(core.slice(core.indexOf('const questSamples='),core.indexOf('function questSample'))+'questSamples;');
const type={Main:1,MagesGuild:2,Companion:5,ThievesGuild:3,DarkBrotherhood:4,Daedric:7,CivilWar:9,DLC01:10,DLC02:11,Misc:0,Favor:6};
list.entryList=Array.from(samples,(row,i)=>({formID:i+1,type:type[row[0]],text:row[1],active:i<2,completed:false}));
const originalEntries=list.entryList;
list.RestoreScrollPosition=(index)=>{list.selectedIndex=index;};
list.UpdateList=()=>{list.selectedEntry=list.centeredEntry=list.entryList[list.selectedIndex];};
list.selectedIndex=0;list.UpdateList();
const ledger=new context.OuroborosQuestLedger80(fit,page);ledger.render();
assert.equal(ledger.rows.filter(r=>r.header).length,10);
assert.equal(ledger.rows.filter(r=>!r.header).length,2);
assert.equal(ledger.rows.at(-1).y+ledger.rows.at(-1).h,535);
assert.equal(ledger.offset,0);assert.equal(page.__ApprovedQuestCount80,13);
assert.equal(list.entryList,originalEntries,'The view must retain the native list and record identities');
assert.equal(list._alpha,0);assert.equal(listeners.size,1);
assert.deepEqual(Array.from(ledger.rows.filter(r=>r.header),r=>ledger.familyKeys[r.family]),['main','college','companions','thieves','brotherhood','daedric','civilwar','dawnguard','dragonborn','side']);

// Repeated group changes must never accumulate hidden expanded groups.
for(const family of [1,4,7,0,9,2]){
 ledger.cursor=ledger.findHeader(family);ledger.choose(true);
 assert.equal(Object.keys(ledger.opened).length,1);
 assert.ok(ledger.opened[family]);
 assert.ok(ledger.rows.filter(r=>!r.header).every(r=>r.family===family));
}
const chosen=ledger.rows.findIndex(r=>!r.header);const chosenIndex=ledger.rows[chosen].index;
ledger.cursor=chosen;ledger.choose(true);
assert.equal(list.selectedEntry,list.entryList[chosenIndex]);assert.equal(highlights,1);assert.equal(activations,1);

// A large real quest family stays fully represented and the focused record is
// scrolled inside the fixed mask instead of drawing over the footer.
for(let i=0;i<80;++i)list.entryList.push({formID:1000+i,type:0,text:'Mod quest '+i,active:false,completed:false});
list.selectedIndex=list.entryList.length-1;list.UpdateList();ledger.render();
assert.equal(page.__ApprovedQuestCount80,93);
assert.equal(ledger.rows.filter(r=>!r.header).length,83);
const last=ledger.rows.find(r=>!r.header&&r.index===list.selectedIndex);
assert.ok(last.y>=ledger.offset&&last.y+last.h<=ledger.offset+ledger.viewportHeight);
assert.equal(ledger.rows[ledger.cursor].index,list.selectedIndex);
ledger.offset=1e6;ledger.render();
assert.equal(ledger.offset,ledger.rows.at(-1).y+ledger.rows.at(-1).h-ledger.viewportHeight);
for(let i=0;i<ledger.rows.length;++i){
 const row=ledger.rows[i],control=ledger.controls[i];if(!control._visible)continue;
 assert.ok(control.hitArea,'Transparent padding must not enlarge a row input target');
 assert.ok(control.hitArea.commands.some(c=>c[0]==='to'&&c[1]===527&&c[2]===row.h));
}
const prior=list.selectedIndex;
assert.equal(page.handleInput({navEquivalent:'up',value:'keyDown'},null),true);
assert.equal(list.selectedIndex,prior-1);assert.equal(highlights,2);assert.equal(activations,1);
ledger.layer.onUnload();assert.equal(listeners.size,0);
console.log('R82 Journal: 13-record reference fits; one-open groups; 93 records preserved; native highlight/activate/input callbacks; bounded overflow; padded artwork cannot enlarge hit targets.');
