/* Browser/runtime boundary for real item models. A provider must render geometry
   from the exact selected item identity. An icon or a 2D image is not a provider. */
(()=>{'use strict';
 let provider=null;const wells=new Map();
 function placeholder(host,message=''){host.dataset.modelState='offline';host.replaceChildren();if(message){const box=document.createElement('div');box.className='inspect-model-placeholder';box.textContent=message;host.append(box);}host.setAttribute('aria-label','Actual item 3D model requires the Skyrim runtime');}
 function clear(host){const previous=wells.get(host);if(previous){previous.cancelled=true;previous.session?.destroy?.();previous.resize?.disconnect();wells.delete(host);}host.replaceChildren();}
 async function show(host,item){
  clear(host);const active={item:{...item},cancelled:false,session:null,resize:null};wells.set(host,active);placeholder(host);
  if(!provider)return false;
  const selected=provider;
  try{
   const session=await selected.mount(host,{identity:active.item,readOnly:true});
   if(active.cancelled||selected!==provider){session?.destroy?.();return false;}
   if(!session||typeof session.setItem!=='function'||typeof session.destroy!=='function')throw new TypeError('The model provider must return setItem and destroy');
   active.session=session;await session.setItem(active.item);session.setRotationRate?.(Math.max(0,Math.min(20,Number(item.rotationRate)||8)));
   if(active.cancelled)return false;
   host.querySelector('.inspect-model-placeholder')?.remove();host.dataset.modelState='live-3d';host.setAttribute('aria-label','3D model of '+(item.name||'selected item'));
   active.resize=new ResizeObserver(()=>session.resize?.({width:host.clientWidth,height:host.clientHeight,pixelRatio:window.devicePixelRatio||1}));active.resize.observe(host);return true;
  }catch(e){if(!active.cancelled){active.session?.destroy?.();active.session=null;placeholder(host,'Model unavailable');host.dataset.modelState='unavailable';host.dataset.modelError=e.message;}return false;}
 }
 function registerProvider(next){
  if(next!==null&&(next.kind!=='item-geometry-3d'||typeof next.mount!=='function'))throw new TypeError('Expected an item-geometry-3d renderer with mount()');
  provider=next;for(const[host,entry]of [...wells])show(host,entry.item);
  window.dispatchEvent(new CustomEvent('ouroboros-item-model-provider-changed',{detail:{available:!!provider}}));
 }
 // Optional geometry-provider camera controls. Missing/offline providers never
 // animate a substitute image; selection and destroy semantics are unchanged.
 function control(host,operation,value){const session=wells.get(host)?.session;if(!['orbit','zoom','reset'].includes(operation)||typeof session?.[operation]!=='function')return false;session[operation](value);return true;}
 window.OuroborosItemModels={show,clear,control,registerProvider,get available(){return !!provider;},state:()=>({provider:provider?.id||null,available:!!provider,models:[...wells].map(([host,entry])=>({identity:entry.item,state:host.dataset.modelState,connected:host.isConnected}))})};
})();
