const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
async function fixture(crimson=false){
 const events={},calls=[],clears=[];let doc;
 class Element{
  constructor(tag='div'){this.tag=tag;this.children=[];this.hidden=false;this.attributes={};this.style={};this.dataset={};this.isConnected=true;this.inert=false;}
  append(...nodes){for(const n of nodes){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=this;this.children.push(n);}}
  get parentNode(){return this.parent;}
  setAttribute(k,v){this.attributes[k]=v;}getAttribute(k){return this.attributes[k]??null;}removeAttribute(k){delete this.attributes[k];}toggleAttribute(k,on){if(on)this.attributes[k]='';else delete this.attributes[k];}
  querySelector(s){return s==='.side-stats'?this.children.find(n=>n.className==='side-stats'):null;}
  querySelectorAll(){return [];}matches(){return false;}focus(){doc.activeElement=this;}
  getContext(){return new CanvasContext();}
 }
 class CanvasContext{setTransform(){}save(){}restore(){}beginPath(){}moveTo(){}lineTo(){}closePath(){}clip(){}clearRect(...args){clears.push(args)}drawImage(...args){args.filter=this.filter||'none';calls.push(args)}}
 const body=new Element('body'),html=new Element('html');html.append(body);
 const add=(id,parent=body)=>{const n=new Element();n.id=id;parent.append(n);return n};
 const screen=add('screen'),stage=add('invCanvas',screen),bag=add('backpack',stage),popup=add('popup');popup.hidden=true;
 for(const id of ['forgedHousing','forgedCard','board','sideStorage65','forgedFilters','equipment','characterPanel46'])add(id,bag);
 const side=new Element();side.className='side-stats';bag.append(side);add('scene-inventory');add('menuFrame48').tag='div';
 function find(n,id){return n.id===id?n:n.children.map(x=>find(x,id)).find(Boolean);}
 doc={baseURI:'https://preview.invalid/PC-Preview/index.html',body,documentElement:html,readyState:'complete',activeElement:body,hidden:false,createElement:t=>new Element(t),getElementById:id=>find(html,id)};
 const image=class{
  width=2266;height=1196;
  get naturalWidth(){return /-material\.png$/.test(this.src)?bookGeometry.contracts['carved-walnut'].material.width:/-wide\.png$/.test(this.src)?1728:/-bindings\.png$/.test(this.src)?2120:2266;}get naturalHeight(){return /-material\.png$/.test(this.src)?bookGeometry.contracts['carved-walnut'].material.height:/-wide\.png$/.test(this.src)?910:/-bindings\.png$/.test(this.src)?742:1196;}
  set src(value){this._src=new URL(value,doc.baseURI).href;}get src(){return this._src;}
  decode(){return Promise.resolve()}
 };
 const win={addEventListener:(name,fn)=>{(events[name]??=[]).push(fn)},OuroborosReference34:{state:{focus:{holding:null}},refresh(){}},__previewFailure:m=>{throw Error(m)}};
 const sandbox={window:win,document:doc,Image:image,HTMLImageElement:image,CanvasRenderingContext2D:CanvasContext,URL,MutationObserver:class{observe(){}},getComputedStyle:()=>({getPropertyValue:key=>crimson?'url("../installer/options/material-crimson/SKSE/Plugins/GridInventory_ink/r60/'+(key==='--fitted-book-rim'?'window-inventory-2k':'housing')+'.png")':''}),Promise,Math};
 const bookGeometry=require('../../PC-Preview/book-cover-backgrounds.js'),cover=new image();cover.src='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/book-covers/carved-walnut-material.png';
 win.OuroborosBookCovers={...bookGeometry,get:()=>bookGeometry.defaults.theme,load:async()=>cover,subscribe(){},drawMaterial(ctx,im,rect){const m=bookGeometry.contracts['carved-walnut'].material,r=bookGeometry.materialSource(im.naturalWidth,im.naturalHeight,rect,m.sourceRect,m.referenceSize);ctx.filter='none';ctx.drawImage(im,...r,rect.x,rect.y,rect.w,rect.h);}};
 vm.createContext(sandbox);
 vm.runInContext(fs.readFileSync(path.join(root,'PC-Preview/coordinate-sources-2k.js'),'utf8'),sandbox);
 vm.runInContext(fs.readFileSync(path.join(root,'PC-Preview/character-stats-overlay.js'),'utf8'),sandbox);
 await win.OuroborosStatsOverlay.ready;
 return {api:win.OuroborosStatsOverlay,doc,win,calls,clears,events,send:key=>{let consumed=false;const e={key,target:body,repeat:false,preventDefault(){consumed=true},stopImmediatePropagation(){}};events.keydown[0](e);return consumed;}};
}
function idStyle(element){
 const css=fs.readFileSync(path.join(root,'PC-Preview/character-stats-overlay.css'),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
 const style={};
 for(const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))for(const selector of rule[1].split(',')){
  const ids=selector.trim().split(/\s+/);if(!ids.every(id=>/^#[\w-]+$/.test(id)))continue;
  let node=element;if(ids.at(-1)!=='#'+node.id)continue;
  let matches=true;for(let i=ids.length-2;i>=0;i--){node=node.parentNode;while(node&&ids[i]!=='#'+node.id)node=node.parentNode;if(!node){matches=false;break;}}
  if(matches)for(const declaration of rule[2].split(';')){const [key,...value]=declaration.split(':');if(value.length)style[key.trim()]=value.join(':').replace(/!important/g,'').trim();}
 }
 return style;
}
module.exports.idStyle=idStyle;
module.exports.fixture=fixture;
