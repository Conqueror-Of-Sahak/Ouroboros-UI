/* R43 approved Nordic-Gothic frame family. Uniform source scale for all
   corners and rails; repeat/crop only straight rails. Live text stays live. */
(()=>{'use strict';
const urls={journal:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/reference_journal_r37.png',loading:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/reference_loading_r37.png',dialogue:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/reference_dialogue_r37.png',modal:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/reference_modal_r37.png',leather:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/ouroboros_housing_surface_v035.png',detail:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/ouroboros_leather_detail_r41.png',frame43_shared:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/ouroboros_frame_master_r43.png',frame43_control:'../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/ouroboros_selection_master_r43.png'};
urls.pause46='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/ouroboros_pause_inlay_r46.png';
urls.pauseFocus46='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/ouroboros_pause_focus_r46.png';
const specs={
 journal:['journal',12,15,1645,926,35,12],well:['journal',46,160,540,782,30,12],tab:['journal',73,43,294,104,19,10],selection:['journal',68,191,488,256,17,9],
 loading:['loading',0,0,1672,927,85,17],tip:['loading',1040,312,1618,563,40,13],banner:['loading',1220,50,1618,116,23,11],
 choices:['dialogue',1108,436,1616,709,29,13],speech:['dialogue',176,642,1057,856,29,13],modal:['modal',150,183,1287,823,62,21]
};
// Exact crop contract: authoring/generated/r43/frame_pieces_r43.json.
const detailFrames41={"shared":{"asset":"ouroboros_frame_master_r43.png","native_size":[1254,1254],"bounds":[24,35,1230,1218],"corner":370,"edge":100,"weight":22,"sha256":"53caf73ff1ac2030353b292b54491429ee828d3e9ca52383babe06b63c05f96d","left_rail_rect":[24,400,124,450],"right_rail_rect":[1130,400,1230,450]},"control":{"asset":"ouroboros_selection_master_r43.png","native_size":[2172,724],"bounds":[28,180,2144,564],"corner":224,"corner_x":224,"corner_y":160,"edge":120,"weight":20,"left_rail_rect":[28,398,148,410],"right_rail_rect":[2024,398,2144,410],"sha256":"d0d38f9c7e03a32c6c02a005d418e8018944d05a8c860804a3ca6d6f5e3b763d"}};
const arch43={"asset":"ouroboros_arch_master_r43.png","native_size":[1254,1254],"bounds":[0,0,1254,1254],"cap_rect":[0,0,1254,760],"foot_rect":[0,1030,1254,1254],"left_post_rect":[0,800,110,1030],"right_post_rect":[1144,800,1254,1030],"uniform_scale_rule":"target_width / 1254","extension_rule":"Keep cap and foot at uniform scale. Repeat/crop straight post sections to meet target height.","target_base_sizes":[[99,84],[99,94]],"sha256":"ad8afc262c41a5fe299c14eddd5415d1ea712e89ddc5cea50ea5bf018eb300d3"};
// Native Scaleform menus cap both corner width and visible rail weight.
// Inventory's1536stage has its separately agreedweight-based contract.
const weights43={journal:1.7,well:1.6,tab:1.4,selection:1.3,prompt:1.3,loading:1.7,tip:1.6,banner:1.5,choices:1.6,speech:1.6,modal:1.7};
const caps43={journal:36,well:28,tab:12,selection:9,prompt:10,loading:36,tip:25,banner:12,choices:24,speech:24,modal:28};
function frameSpec41(type,scale=.75){
 if(type==='pause-choice46')return {image:'pauseFocus46',m:detailFrames41.control,scale:9/224};
 if(type==='pause-frame46'||type==='pause-well46')return {image:'pause46',m:detailFrames41.shared,scale:type==='pause-frame46'?.0425:.04};
 const inventory=type.startsWith('inventory-'),name=inventory?type.slice(10):type;
 const kind=['tab','selection','prompt','banner'].includes(name)?'control':'shared',m=detailFrames41[kind],cx=m.corner_x||m.corner;
 const weight=inventory?({journal:2.3,tab:1.3,selection:1.25}[name]||1.25):(weights43[name]||1.4);
 return {image:'frame43_'+kind,m,scale:Math.min(weight/m.weight,inventory?Infinity:(caps43[name]||24)/cx)};
}
const images={},pending=new Set(),cache=new Map();
function imageLoaded(image){return !!image?.complete && image.naturalWidth>0;}
for(const[k,url]of Object.entries(urls)){const im=new Image();images[k]=im;im.onload=()=>{for(const f of [...pending])f();document.dispatchEvent(new Event('ouroboros-frame-art-ready43'));};im.src=url;}
function pieces(type,w,h,scale=.75){
 if(!(w>0&&h>0))return [];
 const f=frameSpec41(type,scale),m=f.m,[l,t,r,b]=m.bounds,cx=m.corner_x||m.corner,cy=m.corner_y||m.corner,e=m.edge;
 const s=Math.min(f.scale,w/(3*cx),h/(3*cy)),cw=cx*s,ch=cy*s,out=[];
 const add=(sx,sy,sw,sh,x,y,pw=sw*s,ph=sh*s)=>{if(sw>0&&sh>0&&pw>0&&ph>0)out.push({image:f.image,sx,sy,sw,sh,x,y,w:pw,h:ph});};
 add(l,t,cx,cy,0,0);add(r-cx,t,cx,cy,w-cw,0);add(l,b-cy,cx,cy,0,h-ch);add(r-cx,b-cy,cx,cy,w-cw,h-ch);
 function rail(rect,x,y,span,vertical){
  const [a,b,c,d]=rect,sw=c-a,sh=d-b,step=(vertical?sh:sw)*s;
  for(let at=0;at<span-.001;){const n=Math.min(step,span-at);if(vertical)add(a,b,sw,n/s,x,y+at);else add(a,b,n/s,sh,x+at,y);at+=n;}
 }
 rail([l+cx,t,r-cx,t+e],cw,0,w-2*cw,false);
 rail([l+cx,b-e,r-cx,b],cw,h-e*s,w-2*cw,false);
 rail(m.left_rail_rect||[l,t+cy,l+e,b-cy],0,ch,h-2*ch,true);
 rail(m.right_rail_rect||[r-e,t+cy,r,b-cy],w-e*s,ch,h-2*ch,true);
 return out;
}
function density(canvas,w,h){
 const r=canvas.getBoundingClientRect(),d=devicePixelRatio||1;
 let outer=1;
 // The production Dialogue webview is embedded in the preview scene. Its
 // own DOM rectangles omit that outer scene transform; include it explicitly.
 try{const f=window.frameElement;if(f?.clientWidth&&f?.clientHeight){const b=f.getBoundingClientRect();outer=Math.max(b.width/f.clientWidth,b.height/f.clientHeight);}}catch{}
 const scale=(r.width>0&&r.height>0?Math.max(r.width/w,r.height/h):1)*outer;
 return Math.min(4,Math.max(2,Math.ceil(d*scale*4)/4));
}
function paint(canvas,type,w,h,scale=.75,fill=false){
 if(!(w>0&&h>0))return;const dpr=density(canvas,w,h),key=[type,w,h,scale,fill,dpr].join(':');
 const draw=()=>{
  if(!canvas.isConnected){pending.delete(draw);return;}
  if(!imageLoaded(images[frameSpec41(type,scale).image])||(fill&&!imageLoaded(images.detail)))return;
  pending.delete(draw);let c=cache.get(key);
  if(!c){c=document.createElement('canvas');c.width=Math.ceil(w*dpr);c.height=Math.ceil(h*dpr);const x=c.getContext('2d');x.scale(dpr,dpr);x.imageSmoothingQuality='high';
   if(fill){
    x.fillStyle='#050608';x.fillRect(2,2,w-4,h-4);
    if(images.detail.complete&&images.detail.naturalWidth){
     // A detail pixel maps to at most one physical pixel at 3840 output.
     // Only plain seamless leather repeats; the framed book never tiles.
     const im=images.detail,s=(document.getElementById('screen')?1280:innerWidth)/3840,tw=im.naturalWidth*s,th=im.naturalHeight*s;
     x.fillStyle='#000';x.fillRect(4,4,w-8,h-8);x.globalAlpha=.52;
     for(let yy=4;yy<h-4;yy+=th)for(let xx=4;xx<w-4;xx+=tw){const dw=Math.min(tw,w-4-xx),dh=Math.min(th,h-4-yy);x.drawImage(im,0,0,dw/s,dh/s,xx,yy,dw,dh);}
     x.globalAlpha=1;
    }else{const sw=911,sh=1216,s=Math.max((w-8)/sw,(h-8)/sh),cw=(w-8)/s,ch=(h-8)/s;x.drawImage(images.leather,100+(sw-cw)/2,100+(sh-ch)/2,cw,ch,4,4,w-8,h-8);}
   }
   for(const q of pieces(type,w,h,scale))if(q.w>0&&q.h>0){x.save();if(q.flipY){x.translate(q.x,q.y+q.h);x.scale(1,-1);x.drawImage(images[q.image],q.sx,q.sy,q.sw,q.sh,0,0,q.w,q.h);}else x.drawImage(images[q.image],q.sx,q.sy,q.sw,q.sh,q.x,q.y,q.w,q.h);x.restore();}
   cache.set(key,c);
  }
  canvas.width=c.width;canvas.height=c.height;canvas.getContext('2d').drawImage(c,0,0);canvas.dataset.referenceReady='true';
 };
 pending.add(draw);draw();
}
function quest(canvas,w,h){paint(canvas,'tab',w,h,.7,false);}
window.OuroborosReferenceArt37={paint,quest,pieces,specs,urls,density,detailFrames41,arch43,weights43,image:key=>images[key],ready:(type,scale=.75)=>imageLoaded(images[frameSpec41(type,scale).image]),cacheInfo:()=>({surfaces:cache.size,pending:pending.size})};
})();
