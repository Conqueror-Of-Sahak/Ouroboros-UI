/* Same texture-derived frame-light states as the native Scaleform movie. */
(()=>{'use strict';
if(window.OuroborosFrameLightR9)return;
const namespace='http://www.w3.org/2000/svg';
function install(spec){
 const bytes=Uint8Array.from(atob(spec.alphaU8Base64),c=>c.charCodeAt(0));
 if(bytes.length!==spec.frameCount*spec.stride)throw Error('Frame-light table has the wrong size');
 const records=[],durationMs=spec.durationSeconds*1000;
 let elapsedMs=0,frameIndex=-1,request=0,lastTime=null,paused=false;
 const element=(tag,attributes={})=>{const node=document.createElementNS(namespace,tag);for(const [key,value]of Object.entries(attributes))node.setAttribute(key,String(value));return node};
 function mainSource(){
  const section=document.getElementById('scene-main');
  return section.classList.contains('review-has-background-r7')?section.querySelector(':scope>.review-background-r7'):document.getElementById('mainArt');
 }
 function sourceFor(name){return name==='main'?mainSource():document.querySelector('#scene-loading>.review-background-r7')}
 function sourceURL(source){return source?.localName==='img'?source.src||source.currentSrc:source?.querySelector('image')?.getAttribute('href')}
 function makeRecord(name){
  const section=document.getElementById('scene-'+name),id='frame-light-'+name+'-texture-r9';
  const svg=element('svg',{class:'frame-light-r9',viewBox:`0 0 ${spec.stage[0]} ${spec.stage[1]}`,'aria-hidden':'true','data-scene':name});
  svg.style.cssText=`position:absolute;inset:0;width:${spec.stage[0]}px;height:${spec.stage[1]}px;pointer-events:none;z-index:0;mix-blend-mode:${spec.cssBlendMode};isolation:isolate;opacity:1;overflow:hidden`;
  const defs=element('defs'),pattern=element('pattern',{id,patternUnits:'userSpaceOnUse',x:0,y:0,width:spec.stage[0],height:spec.stage[1]});
  const image=element('image',{x:0,y:0,width:spec.stage[0],height:spec.stage[1],preserveAspectRatio:'xMidYMid meet'});
  pattern.append(image);defs.append(pattern);svg.append(defs);
  const shapes=[];
  for(const patch of spec.patches){
   const [x,y,width,height]=patch.rect,node=element('rect',{class:'frame-light-r9-patch',x,y,width,height,fill:`url(#${id})`,opacity:0});
   node.style.mixBlendMode=spec.cssBlendMode;shapes.push(node);svg.append(node);
  }
  for(const glint of spec.glints){
   const node=element('polygon',{class:'frame-light-r9-glint',points:glint.vertices.map(p=>p.join(',')).join(' '),fill:`url(#${id})`,opacity:0});
   node.style.mixBlendMode=spec.cssBlendMode;shapes.push(node);svg.append(node);
  }
  const record={name,section,svg,image,shapes,url:'',filter:''};records.push(record);return record;
 }
 function refreshSources(){
  for(const record of records){
   const source=sourceFor(record.name),url=sourceURL(source);if(!source||!url){record.svg.setAttribute('hidden','');continue}
   record.svg.removeAttribute('hidden');
   if(record.url!==url){record.url=url;record.image.setAttribute('href',url)}
   const filter=getComputedStyle(source).filter;
   if(record.filter!==filter){record.filter=filter;record.svg.style.filter=filter}
   if(source.nextElementSibling!==record.svg)source.after(record.svg);
  }
 }
 function render(ms,force=false){
  const index=((Math.floor(ms*spec.fps/1000)%spec.frameCount)+spec.frameCount)%spec.frameCount;
  if(index===frameIndex&&!force)return;frameIndex=index;
  const offset=index*spec.stride;
  for(const record of records){
   record.svg.dataset.frame=String(index);
   for(let i=0;i<record.shapes.length;i++)record.shapes[i].setAttribute('opacity',String(bytes[offset+i]/spec.alphaScale));
  }
 }
 function visible(){return !document.hidden&&records.some(record=>!record.section.hidden&&getComputedStyle(record.section).display!=='none')}
 function stop(){if(request)cancelAnimationFrame(request);request=0;lastTime=null}
 function tick(now){
  request=0;if(paused||!visible()){lastTime=null;return}
  if(lastTime!==null)elapsedMs=(elapsedMs+now-lastTime)%durationMs;
  lastTime=now;render(elapsedMs);request=requestAnimationFrame(tick);
 }
 function sync(){
  refreshSources();render(elapsedMs,true);
  if(paused||!visible()){stop();return}
  if(!request){lastTime=null;request=requestAnimationFrame(tick)}
 }
 makeRecord('main');makeRecord('loading');
 for(const record of records)new MutationObserver(sync).observe(record.section,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',sync);
 window.OuroborosFrameLightR9={
  ready:true,spec,sync,
  pause(){paused=true;stop()},
  play(){paused=false;sync()},
  seek(ms){const value=Number(ms);if(!Number.isFinite(value))return;elapsedMs=((value%durationMs)+durationMs)%durationMs;lastTime=null;render(elapsedMs,true)},
  get frameIndex(){return frameIndex},get elapsedMs(){return elapsedMs},get running(){return !!request},get paused(){return paused},
  state(){return {frameIndex,elapsedMs,running:!!request,paused,records:records.map(record=>({scene:record.name,url:record.url,filter:record.filter,patches:spec.patches.length,glints:spec.glints.length}))}}
 };
 sync();
}
function fail(error){window.__previewFailure?.('Frame-light animation could not load. Extract all preview update files together.');console.error(error)}
if(window.OuroborosFrameLightSpecR9){try{install(window.OuroborosFrameLightSpecR9)}catch(error){fail(error)}}
else{
 const script=document.createElement('script');script.src=new URL('frame-light-spec-r9.js',document.baseURI).href;
 script.onload=()=>{try{install(window.OuroborosFrameLightSpecR9)}catch(error){fail(error)}};
 script.onerror=()=>fail(Error('Frame-light animation specification is missing'));document.head.append(script);
}
})();
