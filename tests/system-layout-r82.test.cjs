'use strict';
// Execute edited AS2 methods against display-list doubles. These checks cover
// native data/selection ownership and asynchronous image recycling, not Skyrim.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),theme=path.join(root,'authoring/theme');
const layout=JSON.parse(fs.readFileSync(path.join(root,'authoring/system-stats-layout-r82.json'),'utf8'));
function method(file,name){
 const src=fs.readFileSync(path.join(theme,file+'.as'),'utf8'),m=new RegExp('function '+name+'\\(([^]*?)\\)\\s*(?::\\w+)?\\s*\\{').exec(src);assert(m,name);
 let i=m.index+m[0].length,end=i,depth=1,quote='',comment='';
 for(;end<src.length&&depth;end++){const c=src[end],n=src[end+1];if(comment==='line'){if(c==='\n')comment='';continue;}if(comment==='block'){if(c==='*'&&n==='/'){comment='';end++;}continue;}if(quote){if(c==='\\')end++;else if(c===quote)quote='';continue;}if(c==='/'&&n==='/'){comment='line';end++;continue;}if(c==='/'&&n==='*'){comment='block';end++;continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='{')depth++;else if(c==='}')depth--;}
 const strip=s=>s.replace(/(?<=[A-Za-z0-9_)\]])\s*:\s*(?:Number|String|Boolean|Object|Array|MovieClipLoader|MovieClip|TextField|TextFormat|Function|Void|Ouroboros\w+)\b(?=\s*(?:[,);={\n]|$))/g,'');
 return new Function(strip(m[1]),'with(this){'+strip(src.slice(i,end-1))+'}');
}
class Field{constructor(parent,text=''){this._parent=parent;this.text=text;this._alpha=100;}}
class Clip{
 constructor(parent=null,name='clip'){this._parent=parent;this._name=name;this._visible=true;this._alpha=100;this.depth=0;}
 createEmptyMovieClip(name){return this[name]=new Clip(this,name);}createTextField(name){return this[name]=new Field(this);}getNextHighestDepth(){return ++this.depth;}
 removeMovieClip(){this.removed=true;if(this._parent?.[this._name]===this)delete this._parent[this._name];}getBounds(){return{xMin:0,yMin:0,xMax:400,yMax:200};}
 clear(){this.lines=[];}lineStyle(){}beginFill(){}moveTo(x,y){this.pen=[x,y];}lineTo(x,y){(this.lines||=[]).push({from:this.pen,to:[x,y]});this.pen=[x,y];}endFill(){}hitTest(){return false;}
}
const requests=[];
class Loader{addListener(listener){this.listener=listener;}loadClip(url,target){requests.push({url,target,listener:this.listener});}}
global.MovieClipLoader=Loader;global.OuroborosTheme={clip:x=>x instanceof Clip,text:x=>x instanceof Field};global.OuroborosConceptArt62={passive(){}};
global.OuroborosSystemLayout82={SaveList:layout.saveList,SaveRowHeight:layout.saveRowHeight,SaveBody:layout.saveBody,SaveThumbnail:layout.saveThumbnail,SaveName:layout.saveName,SaveRace:layout.saveRace,SaveLocationHeading:layout.saveLocationHeading,SaveFactRows:layout.saveFactRows,PrimaryHeading:layout.primaryHeading,Identity:layout.identity,StatsColumns:layout.statsColumns,StatsSectionY:layout.statsSectionY,StatsWidth:layout.statsWidth,StatsRowHeight:layout.statsRowHeight};
function fit(){return {S:1,first(p,names){return names.map(n=>p?.[n]).find(x=>x!==undefined);},fieldOf(n){return n?.textField;},hideOld(){},R:r=>({x:r[0],y:r[1],w:r[2],h:r[3]}),rectangle:r=>({x:r[0],y:r[1],w:r[2],h:r[3]}),field(f,r,size,align){if(f instanceof Field){f.rect=r;f.size=size;f.align=align;}},move(n,r){n.rect=r;},mainFit:{contain(target,rect){target.destination=rect;}}};}
function bind(o,file,names){for(const n of names)o[n]=method(file,n).bind(o);return o;}
test('six native save rows retain the exact list, selected save and scroll position',()=>{
 const f=bind(fit(),'OuroborosConceptSystem62',['configureList']),list=new Clip();let updates=0;
 const entries=Array.from({length:30},(_,i)=>({text:'Actual Save '+i}));Object.assign(list,{entryList:entries,maxEntries:12,listHeight:1,listWidth:1,entryHeight:1,rowHeight:1,selectedIndex:17,scrollPosition:12,UpdateList(){updates++;}});
 f.configureList(list,layout.saveList,layout.saveRowHeight);assert.equal(list.maxEntries,6);assert.equal(list.listHeight,layout.saveRowHeight*6);assert.equal(list.entryList,entries);assert.equal(list.selectedIndex,17);assert.equal(list.scrollPosition,12);assert.equal(updates,1);
 f.configureList(list,layout.saveList,layout.saveRowHeight);assert.equal(updates,1,'refresh does not rebuild unchanged native list');
});
test('six complete save rows leave stroke-inclusive footer clearance without shrinking type or captures',()=>{
 const list=new Clip();list.entryList=Array.from({length:16},(_,i)=>({text:'Live save '+i}));list.maxEntries=6;list.selectedIndex=0;list.scrollPosition=0;
 const rows=Array.from({length:6},(_,i)=>{const row=new Clip(list,'Entry'+i);row.itemIndex=i;row.textField=new Field(row,'Live save '+i);row.SaveNumber=new Field(row,String(100+i));return row;});
 const f=fit();Object.assign(f,{listOf:x=>x,rows:()=>rows,selected:()=>false,rowHit(row,w,h){row.hitSize=[w,h];},selection(){}});f.mainFit.scrollLine=()=>{};
 bind(f,'OuroborosConceptSystem62',['configureList','saveRecord82','saveThumbnail82','layoutList']);
 f.layoutList(list,layout.saveList,layout.saveRowHeight,24,'save');
 assert.equal(rows.length,6);assert.equal(layout.saveBody[3],90);assert.equal(layout.saveThumbnail[3],90);
 for(const row of rows){assert.equal(row.textField.size,24);assert.equal(row.SaveNumber.size,24);assert.equal(row.hitSize[1],layout.saveRowHeight);}
 const lastRule=Math.max(...rows.flatMap(row=>row.__Rule82.lines.flatMap(line=>[line.from[1],line.to[1]])));
 const footerStrokeTop=layout.footer[1]-.5/(720/941);
 assert.equal(lastRule,818,'actual final native save-row rule stays above the footer'); // R84: list [470,192,530,627] from the approved System reference
 assert(footerStrokeTop-(lastRule+.325/(720/941))>=6,'native rule and full controller key have at least six design pixels clearance');
 assert(footerStrokeTop-(layout.saveList[1]+layout.saveList[3])>=6,'the complete preview list border also clears the full controller key');
});
test('row metadata comes from the actual renderer entry or its explicit native item index',()=>{
 const f=bind(fit(),'OuroborosConceptSystem62',['saveRecord82']),entries=[{text:'first'},{text:'second'}],row=new Clip();row.entry={text:'renderer-owned'};row.itemIndex=1;
 assert.equal(f.saveRecord82({entryList:entries},row),row.entry);delete row.entry;assert.equal(f.saveRecord82({entryList:entries},row),entries[1]);delete row.itemIndex;assert.equal(f.saveRecord82({entryList:entries},row),undefined);
});
test('missing row thumbnail stays empty and recycled asynchronous captures cannot cross saves',()=>{
 requests.length=0;const f=bind(fit(),'OuroborosConceptSystem62',['saveThumbnail82']),row=new Clip(),r=[483,206,166,92];
 f.saveThumbnail82(row,{text:'No provider'},r);assert.equal(requests.length,0);assert.equal(row.__SaveThumbnail82,undefined);
 f.saveThumbnail82(row,{ouroborosThumbnail:'img://actual-save-a'},r);const a=requests[0];
 f.saveThumbnail82(row,{ouroborosThumbnail:'img://actual-save-b'},r);const b=requests[1];assert(a.target.removed);
 a.listener.onLoadInit(a.target);assert.equal(a.target._visible,false);b.listener.onLoadInit(b.target);assert.equal(b.target._visible,true);assert.equal(row.__SaveThumbnail82,b.target);assert.deepEqual(b.target.destination,{x:483,y:206,w:166,h:92});
 f.saveThumbnail82(row,{text:'No provider'},r);assert(b.target.removed);assert.equal(row.__SaveThumbnail82,undefined);assert.equal(requests.length,2);
});
test('selected-save details use native fields and preserve their original values',()=>{
 const f=bind(fit(),'OuroborosConceptSystem62',['saveDetails82']),save=new Clip(),info=save.PlayerInfoText=new Clip(save);
 const values={textField:'Mara',RaceText:'Breton',LevelValueText:'49',LabelLEVEL:'Level',LabelRACE:'Race',LabelPLAYTIME:'Play time',LabelLOCATION:'Location',LabelDATE:'Date',PlayTimeText:'99:05:12',LocationText:'Markarth',DateText:'3rd of Sun’s Dawn, 4E 202'};
 for(const[k,v]of Object.entries(values))info[k]=new Field(info,v);f.saveDetails82(save);
 for(const[k,v]of Object.entries(values))assert.equal(info[k].text,v);
 assert.equal(info.__RaceLevel82.text,'Breton · Level 49');assert.equal(info.__LocationHeading82.text,'Markarth');assert.deepEqual(info.textField.rect,layout.saveName);assert.equal(info.LocationText._alpha,100);assert.equal(info.LevelValueText._alpha,0);
});
test('all six native ledger categories retain real records and additional entries remain reachable',()=>{
 const f=fit(),page=new Clip();page.CategoryList={entryList:layout.categories.map((name,i)=>({text:name,stats:Array.from({length:i===0?7:4},(_,j)=>({text:'Live '+i+'/'+j,value:100*i+j}))})),selectedIndex:2};page.CategoryList_mc=new Clip(page);page._StatsList=new Clip(page);let highlights=0;page.onCategoryHighlight=()=>highlights++;
 const ledger=bind({fit:f,page,layer:new Clip(page),cards:[],offsets:[0,0,0,0,0,0]},'OuroborosLedger80',['label','render','scroll']);ledger.render();
 assert.equal(ledger.layer.Heading.rect[0],layout.statsColumns[0]);assert.equal(ledger.layer.Heading.rect[1],layout.primaryHeading[1],'native heading follows the shared current layout');
 assert.equal(ledger.cards.length,6);assert.equal(page.CategoryList.selectedIndex,2);
 for(let i=0;i<6;i++){const c=ledger.cards[i];assert.equal(c.Title.text,layout.categories[i]);assert.equal(c.Name0.text,'Live '+i+'/0');assert.equal(c.Value0.text,String(100*i));assert.equal(c.Title.rect[0],layout.statsColumns[i<3?0:1]);assert.equal(c.Title.rect[1],layout.statsSectionY[i%3]);assert.equal(c.Next._visible,i===0);}
 for(const c of ledger.cards){for(let j=0;j<4;j++){assert.equal(c['Name'+j].size,23,'spacing does not shrink the live labels');assert.equal(c['Value'+j].size,23);if(j)assert.equal(c['Name'+j].rect[1]-c['Name'+(j-1)].rect[1],layout.statsRowHeight);}}
 const lastRule=Math.max(...ledger.cards[2].lines.flatMap(line=>[line.from[1],line.to[1]]));
 assert.equal(lastRule,794,'actual native drawn rule stays above the footer'); // R84: third section y610, 36px rows from the approved Stats reference
 assert(layout.footer[1]-.5/(720/941)-(lastRule+.325/(720/941))>=6,'full footer and rule strokes have at least six design pixels of clearance');
 ledger.scroll(0,4);assert.equal(ledger.offsets[0],3);assert.equal(ledger.cards[0].Name0.text,'Live 0/3');assert.equal(highlights,1);assert.equal(page.CategoryList.entryList[0].stats.length,7);
});
