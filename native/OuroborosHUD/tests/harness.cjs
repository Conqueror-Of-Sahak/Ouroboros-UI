const fs=require('fs'),path=require('path'),vm=require('vm');
module.exports=function(web){
 const ids=new Map(),timers=new Map();let mutations=0,clock=1000,nextTimer=1;
 const track=o=>new Proxy(o,{set(t,k,v){mutations++;t[k]=v;return true;}});
 const document={};
 function element(tag='div'){
  const classes=new Set(),queries=new Map();
  return track({tagName:tag.toUpperCase(),style:track({}),dataset:track({}),hidden:false,children:[],ownerDocument:document,
   classList:{add(...xs){mutations++;xs.forEach(x=>classes.add(x));},remove(...xs){mutations++;xs.forEach(x=>classes.delete(x));},contains:x=>classes.has(x),toggle(x,on){mutations++;on?classes.add(x):classes.delete(x);}},
   remove(){this.parent.children=this.parent.children.filter(x=>x!==this);},appendChild(e){e.parent=this;this.children.push(e);},querySelectorAll(){return [];},matches(){return false;},querySelector(s){if(!queries.has(s))queries.set(s,element());return queries.get(s);},setAttribute(k,v){mutations++;this[k]=v;},getAttribute(k){return this[k];}
  });
 }
 const resources=[element(),element(),element()];
 document.createElement=element;document.createElementNS=(_namespace,tag)=>element(tag);document.getElementById=id=>{if(!ids.has(id))ids.set(id,element());return ids.get(id);};document.querySelectorAll=()=>resources;
 document.body=element('body');
 const ctx={document,console:{warn(){},log(){}},innerWidth:1920,innerHeight:1080,performance:{now:()=>clock},setTimeout(fn){const id=nextTimer++;timers.set(id,fn);return id;},clearTimeout(id){timers.delete(id);},addEventListener(){},Image:class{set src(s){this._src=s;if(s!=='assets/character-face.png'){this.naturalWidth=1254;this.naturalHeight=1254;this.onload();}}get src(){return this._src;}}};const frames=new Map();
 ctx.requestAnimationFrame=fn=>{const id=nextTimer++;frames.set(id,fn);return id;};
 ctx.cancelAnimationFrame=id=>frames.delete(id);
 ctx.window=ctx;vm.createContext(ctx);
 ctx.MutationObserver=class {observe(){}};ctx.getComputedStyle=()=>({fontSize:'16px'});
 const html=fs.readFileSync(path.join(web,'index.html'),'utf8');
 for(const [,file] of html.matchAll(/<script src="([^"]+)"/g))vm.runInContext(fs.readFileSync(path.join(web,file),'utf8'),ctx,{filename:file});
 if(ctx.OuroborosNavigation.prepare)ctx.OuroborosNavigation.prepare();
 return {ctx,ids,resources,mutations:()=>mutations,clear(){mutations=0;},advance(ms=33){clock+=ms;const pendingFrames=[...frames.values()];frames.clear();pendingFrames.forEach(fn=>fn(clock));const copy=[...timers.values()];timers.clear();copy.forEach(fn=>fn());},pending:()=>timers.size};
};
