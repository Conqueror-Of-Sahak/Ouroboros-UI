/* Execute the edited AS2 layout methods against display-list geometry doubles.
 * This verifies arithmetic, transformed containment and list limits; it is
 * deliberately not a Scaleform renderer or a Skyrim integration test. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const theme=path.resolve(__dirname,'../authoring/theme');
function method(file,name){
 const src=fs.readFileSync(path.join(theme,file+'.as'),'utf8'),m=new RegExp('function '+name+'\\(([^]*?)\\)\\s*(?::\\w+)?\\s*\\{').exec(src);assert(m,`${file}.${name}`);
 let i=m.index+m[0].length,depth=1,end=i,quote='',comment='';
 for(;end<src.length&&depth;end++){const c=src[end],n=src[end+1];if(comment==='line'){if(c==='\n')comment='';continue;}if(comment==='block'){if(c==='*'&&n==='/'){comment='';end++;}continue;}if(quote){if(c==='\\'){end++;continue;}if(c===quote)quote='';continue;}if(c==='/'&&n==='/'){comment='line';end++;continue;}if(c==='/'&&n==='*'){comment='block';end++;continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='{')depth++;else if(c==='}')depth--;}
 const strip=s=>s.replace(/:(?:Number|String|Boolean|Object|Array|MovieClipLoader|MovieClip|TextField|TextFormat|Function|Void|OuroborosMenuLayout)\b/g,'');
 return new Function(strip(m[1]),'with(this){'+strip(src.slice(i,end-1))+'}');
}
class Clip{
 constructor(parent=null){this._parent=parent;this._x=this._y=0;this._xscale=this._yscale=100;this._visible=true;this._alpha=100;this._name='clip';this.children={};}
 localToGlobal(p){p.x=this._x+p.x*this._xscale/100;p.y=this._y+p.y*this._yscale/100;this._parent?.localToGlobal(p);}
 globalToLocal(p){this._parent?.globalToLocal(p);p.x=(p.x-this._x)*100/this._xscale;p.y=(p.y-this._y)*100/this._yscale;}
 createEmptyMovieClip(n){return this[n]=new Clip(this);}getNextHighestDepth(){return 1;}
 createTextField(n){this[n]=new Field(this);return this[n];}
 getBounds(){return {xMin:0,yMin:0,xMax:30,yMax:30};}getInstanceAtDepth(){return new Clip(this);}
 hitTest(){return false;}clear(){}beginFill(){}moveTo(){}lineTo(){}endFill(){}setMask(){}
}
class Field{
 constructor(parent,text=''){this._parent=parent;this.text=text;this._x=this._y=0;this._width=100;this._height=30;this._alpha=100;this.format={size:20};}
 setTextFormat(...a){Object.assign(this.format,a.at(-1));}setNewTextFormat(f){this.format={...f};}getTextFormat(){return {...this.format};}
 get textWidth(){return this.text.length*(this.format.size||20)*.53;}get maxhscroll(){return Math.max(0,this.textWidth-this._width);}
}
global.TextFormat=function(font,size,color){return {font,size,color};};global.OuroborosTheme={clip:n=>n instanceof Clip,text:n=>n instanceof Field};global.OuroborosConceptArt62={attach:(p)=>new Clip(p),passive:()=>{}};global.OuroborosSystemGlyphs63={messageUnderline:()=>[]};global.Selection={getFocus:()=>null};global._root={_xmouse:0,_ymouse:0};global.getTimer=()=>0;
function bind(o,file,names){for(const n of names)o[n]=method(file,n).bind(o);return o;}
function box(n){const a={x:n._x,y:n._y},b={x:n._x+n._width,y:n._y+n._height};n._parent.localToGlobal(a);n._parent.localToGlobal(b);return {x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y};}
function inside(a,b,label){assert(a.x>=b.x-.01&&a.y>=b.y-.01&&a.x+a.w<=b.x+b.w+.01&&a.y+a.h<=b.y+b.h+.01,label+JSON.stringify({a,b}));}
const S=720/941;
// Modal choices keep their actual hit and text rectangles inside the art.
const host=new Clip(),move=bind({owner:{host}},'OuroborosMainLayout61',['move']).move;
for(const count of [1,2]){
 const node=new Clip(host);node._x=17;node._y=9;node._xscale=node._yscale=125;const label=new Field(node,'Return to the main menu?'),items=Array.from({length:count},(_,i)=>{const b=new Clip(node);b.textField=new Field(b,i?'No':'Yes');return b;});
 const owner={host,layout:{modalOwner:node,modalText:label,modalButtons:items,attached:()=>true},containsText:()=>false};
 const o={S,owner,host,mode:'',modalPlate:Object.assign(new Clip(host),{__chrome:{__ready:true}}),adaptivePlate:null,visible:()=>true,mainFit:{move},fieldOf:b=>b.textField,hideOld:()=>{}};
 bind(o,'OuroborosConceptSystem62',['rectangle','field','move','rowHit','choiceChrome','modal']);o.modal();
 const frame={x:489*S,y:284*S,w:691*S,h:308*S};inside(box(label),frame,'modal text');for(const b of items){inside(box(b.textField),frame,'choice');assert(b.textField.format.size<=26*S+.01);assert(b.hitArea,'native choice retains hit area');}
}
// Loading geometry runs actual source methods, including long-title fitting.
const menu=new Clip(),loading={SCALE:S,FIT69:.82,owner:{},host:menu,frames:[],frame(parent,space,b,source){this.frames.push({box:b,source});return new Clip(parent);},placed:p=>new Clip(p),scrollInput:()=>{}};
bind(loading,'OuroborosLoadingLayout61',['R','fit69','localBox','field','copy','location','lore']);
menu.LocationFader=new Clip(menu);menu.LocationFader.textField=new Field(menu.LocationFader,'THE THROAT OF THE WORLD');loading.location(menu);
const loc=menu.LocationFader.textField,locFrame=loading.frames.at(-1).box;inside(box(loc),locFrame,'location');assert(!loc.wordWrap&&!loc.multiline);assert.equal(loc.hscroll,0);assert(loc.textWidth<=loc._width+1,'long location fits');
menu.LoadingTextFader=new Clip(menu);const tip=menu.LoadingTextFader.LoadingText=new Clip(menu.LoadingTextFader);tip.textField=new Field(tip,'THE HOLDS OF SKYRIM\nA long lore description that wraps within the loading scene.');const framesBeforeLore=loading.frames.length;loading.lore(menu);
assert.equal(loading.frames.length,framesBeforeLore,'lore never creates a frame or background');const loreArea={x:790*S,y:410*S,w:824*S,h:340*S};inside(box(tip.__ConceptLoreTitle62),loreArea,'lore title');inside(box(tip.__ConceptLoreBody62),loreArea,'lore body');assert(box(tip.__ConceptLoreBody62).w>700*S,'lore uses wide readable lines');assert(box(tip.__ConceptLoreTitle62).y>410*S,'lore moves below its former position');assert(tip.__ConceptLoreTitle62._visible);tip.textField.text='A lore paragraph without a heading.';loading.lore(menu);assert.equal(tip.__ConceptLoreTitle62._visible,false);inside(box(tip.__ConceptLoreBody62),loreArea,'unheaded lore');
// Six rows and the selected-save scrollbar remain inside the enlarged shell.
const mainHost=new Clip(),list=new Clip(mainHost);list.maxEntries=4;list.border=new Clip(list);list.fListHeight=1;list.UpdateList=()=>{list.updates=(list.updates||0)+1;};list.entryList=Array.from({length:22},(_,i)=>({name:'Save '+i}));list.scrollPosition=16;list.selectedIndex=21;const rows=Array.from({length:6},(_,i)=>{const r=new Clip(list);r.itemIndex=16+i;r.textField=new Field(r,'Whiterun');return r;});list.GetClipByIndex=i=>rows[i];
const main={SCALE:S,owner:{host:mainHost},scrollLine:()=>{}};bind(main,'OuroborosMainLayout61',['move','field','prepareSaveList','saveRows','saveScrollbar']);main.prepareSaveList(list);main.saveRows(list);assert.equal(list.maxEntries,6);assert.equal(list.updates,1);main.prepareSaveList(list);assert.equal(list.updates,1,'unchanged list not rebuilt');
const panel=new Clip(mainHost);panel._x=535*S;panel._y=90*S;panel.__ConceptLoad62=new Clip(panel);main.saveScrollbar(panel,list);const last=box(rows[5].textField);inside(last,{x:535*S,y:90*S,w:935*S,h:785*S},'sixth save');assert(last.y+last.h<827*S,'sixth row clear of footer');const thumb=panel.__ConceptLoad62.__thumb63;assert(thumb._y>=144*S&&thumb._y<=597*S+.01,'thumb follows final scroll position');assert.equal(list.border._height,603*S,'six full 103px selection rings fit the viewport');const lastOrigin={x:0,y:0};rows[5].localToGlobal(lastOrigin);assert(lastOrigin.y+103*S<=211*S+list.border._height+.01,'sixth complete selection ring is not clipped');assert(thumb._y+106*S<=(122+603)*S,'thumb stays inside extended track');assert.equal(tip.__ConceptLoreTitle62.textAutoSize,'shrink','localized titles fit the frameless text area');
// Exercise the actual preview scroll-event closure with its production args.
const preview=fs.readFileSync(path.resolve(__dirname,'../PC-Preview/concept-system-r62.js'),'utf8');
const scrollCode=preview.slice(preview.indexOf('function scrollbar63('),preview.indexOf('function text('));
const scrollFn=new Function('with(this){return '+scrollCode+'}');
const scrollNode=()=>({children:[],setAttribute(){},addEventListener(){},append(n){this.children.push(n);}}),scrollOwner=scrollNode();
const scrollList={id:'mainSaves',scrollHeight:1800,clientHeight:603,scrollTop:0,addEventListener(k,f){this[k]=f;},removeEventListener(){}};
const env={node:()=>scrollOwner,box:(n,r)=>{n.rect=r;},referencePlate:()=>{},q:(sel,n)=>n.children[0],doc:{createElement:()=>scrollNode()},C:{art:()=>{}},Math};
const configured=/scrollbar63\(scene,'conceptMainScroll63',\$\('mainSaves'\),'01_Main_Menu_Load',(\[[\d,]+\]),(\[[\d,]+\]),(\[[\d,]+\])\)/.exec(preview);assert(configured,'production main scrollbar configuration');
const [track,thumbRect,well]=configured.slice(1).map(JSON.parse);scrollFn.call(env)(null,'test',scrollList,'01_Main_Menu_Load',track,thumbRect,well);scrollList.scrollTop=scrollList.scrollHeight-scrollList.clientHeight;scrollList.scroll();
assert.equal(track[3],603);assert.equal(scrollOwner.children[0].rect[1],475);assert(scrollOwner.children[0].rect[1]+thumbRect[3]<=track[3],'scroll event cannot revert to short track');
console.log(JSON.stringify({status:'passed',modalChoices:[1,2],longLocation:'THE THROAT OF THE WORLD',loreModes:['heading','no heading'],saveRows:6,scope:'actual AS2 layout arithmetic under display-list mocks; no browser/Scaleform rendering'}));
