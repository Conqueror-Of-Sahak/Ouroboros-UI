/* Execute the actual CNO fitting and shared font routing. Rendering remains
   a separate browser/Skyrim check; these cases guard live updates and scope. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {compileClass,types:{MovieClip,TextField,TextFormat}}=require('./as2-title-harness-r17.cjs');
Object.defineProperties(TextField.prototype,{
 textWidth:{get(){const natural=this.text.length*this.format.size*.55;return this.wordWrap?Math.min(natural,this._width-4):natural},configurable:true},
 textHeight:{get(){const natural=this.text.length*this.format.size*.55,lines=this.wordWrap?Math.max(1,Math.ceil(natural/(this._width-4))):1;return lines*this.format.size*1.2},configurable:true}
});
const host=new MovieClip(null,'root',0),driver=host.createEmptyMovieClip('driver',1);
const owner={host,driver,kind:'hudmenu',journal(){return false},layout:{visible(){return true}}};
const context={MovieClip,TextField,TextFormat,Math,Number,String,Array,isNaN,isFinite,
 OuroborosTypographyR38:{size(_owner,_field,size){return size}},
 OuroborosTheme:{clip:n=>n instanceof MovieClip,text:n=>n instanceof TextField,clamp:(v,a,b)=>Math.min(b,Math.max(a,v))}};
vm.createContext(context);
for(const name of ['OuroborosQuestTracking','OuroborosThemeLive'])
 vm.runInContext(compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/'+name+'.as'),'utf8').replace(/:(String|Number)\(/g,': $1('),name),context);
const live=Object.create(context.OuroborosThemeLive.prototype);live.owner=owner;live.fields=[];
live.inMCM=()=>false;live.knownField=()=>{};owner.live=live;
const tracker=new context.OuroborosQuestTracking(owner);
const item=host.createEmptyMovieClip('Quest',2),title=item.createEmptyMovieClip('Title',1);
const heading=title.createTextField('TitleTextField',2,0,0,236,31);heading.text='Before the Storm';
title.createEmptyMovieClip('EndPiece',3);
const objective=item.createEmptyMovieClip('ObjectiveRow',4);objective._y=40;
objective.Objective=objective.createEmptyMovieClip('Objective',1);
const body=objective.Objective.createTextField('textField',1,0,0,350,30);body.text='Talk to the Jarl of Whiterun';
item.ObjectiveItemList=[objective];
tracker.cnoItem(item);
const first=[heading._width,heading._height,objective._y,heading.format.size,body.format.size];
for(let i=0;i<100;i++){tracker.cnoItem(item);live.font(heading,18);live.font(body,18);}
assert.deepEqual([heading._width,heading._height,objective._y,heading.format.size,body.format.size],first,'no cumulative font/box/stack shrink during HUD refresh');
assert.equal(heading.format.font,'Ouroboros System Reference');assert.equal(body.format.font,'Ouroboros System Reference');
assert.equal(title.EndPiece._visible,false);assert.equal(heading.text,'Before the Storm');
heading.text='A much longer localized quest name that requires fitting';tracker.cnoItem(item);
assert(heading.wordWrap&&heading.multiline,'long quest titles wrap at the existing readable size');
assert(heading.textWidth<=heading._width-4);assert(heading.textHeight<=heading._height-4);
heading.text='Short';tracker.cnoItem(item);assert(heading.format.size>20,'short replacement titles recover their readable size');
const direction=host.createEmptyMovieClip('DirectionRect',5),north=direction.createTextField('North',1,0,0,30,20);north.text='N';
live.font(north,18);assert.equal(north.format.font,'Ouroboros Reference');
const meter=host.createEmptyMovieClip('HealthMeter',6),value=meter.createTextField('Value',1,0,0,40,20);value.text='100';
live.font(value,18);assert.equal(value.format.font,'Carolingia','unrelated HUD typography is preserved');
console.log('PASS: CNO repeat updates, long/short title fitting, hidden decorative tail, compass-only font scope and unchanged HUD meter face');
