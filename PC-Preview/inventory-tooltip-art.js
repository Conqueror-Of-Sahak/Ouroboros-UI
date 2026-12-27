/* Authored rarity frames: one intact crown, one intact foot, and one quiet
   material sample. Only straight connecting rules grow with the reading body. */
(function(root){
 'use strict';
 const rarities=Object.freeze([
  ['common','Common','#a7a9a6','#d6d8d2'],
  ['uncommon','Uncommon','#72ca67','#c1f6a3'],
  ['rare','Rare','#59b4ed','#bbe6ff'],
  ['exquisite','Exquisite','#b18ae8','#e5c4ff'],
  ['gold','Gold','#e5b340','#ffe9a4']
 ].map(([id,label,metal,ink],band)=>Object.freeze({id,label,metal,ink,band})));
 const defaults=Object.freeze({width:360,textWidth:300,side:30,top:34,bottom:44,headerHeight:72,footerHeight:40,rail:8,joinFade:12});
 /* inventory-tooltip-contracts:start */
 const contracts=Object.freeze({"common":{"id":"common","label":"Common","band":0,"assets":{"atlas":{"asset":"runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/book-covers/inventory-tooltip-common.png","width":1536,"height":1024,"sha256":"1436ae4f03570a4922d85e6dd2a3f62d2c1b6006d9e32b639703219df8a751a7"},"material":{"asset":"runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r82/menu-leather.png","width":2048,"height":1152,"sha256":"5ee9f913bf35500cd71a13f2690e1856ab2959e3afd66f8205bc49ca88e78ade","sourceRect":[0,0,2048,1152],"textureExport":"authoring/texture-exports-r82.json"}},"surfaces":{"header":{"image":"atlas","sourceRect":[45,22,1446,296]},"footer":{"image":"atlas","sourceRect":[45,354,1446,162]},"material":{"image":"material","sourceRect":[0,0,2048,1152]}},"layout":{"width":360,"top":34,"side":30,"rail":8.2,"headerRailInset":8.2,"footerRailInset":8.2,"railColor":"#534c43","bottom":44},"exposure":{"material":1.0,"ornament":1.0}},"uncommon":{"id":"uncommon","label":"Uncommon","band":1,"assets":{"atlas":{"asset":"runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/book-covers/inventory-tooltip-uncommon.png","width":1536,"height":1024,"sha256":"7b0aead84a2f382dbb4fde63ddf0a14ee0fd5150403e68c0ffbe95882c869a8b"},"material":{"asset":"runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r82/menu-leather.png","width":2048,"height":1152,"sha256":"5ee9f913bf35500cd71a13f2690e1856ab2959e3afd66f8205bc49ca88e78ade","sourceRect":[0,0,2048,1152],"textureExport":"authoring/texture-exports-r82.json"}},"surfaces":{"header":{"image":"atlas","sourceRect":[38,14,1461,303]},"footer":{"image":"atlas","sourceRect":[38,351,1461,163]},"material":{"image":"material","sourceRect":[0,0,2048,1152]}},"layout":{"width":360,"top":34,"side":30,"rail":8.7,"headerRailInset":8.7,"footerRailInset":8.7,"railColor":"#5a4839","bottom":44},"exposure":{"material":1.0,"ornament":1.0}},"rare":{"id":"rare","label":"Rare","band":2,"assets":{"atlas":{"asset":"runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/book-covers/inventory-tooltip-rare.png","width":1536,"height":1024,"sha256":"14db32de70aca7201e4a1132648845a4e6a7ba2133150f43b3ce149650238cfc"},"material":{"asset":"runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r82/menu-leather.png","width":2048,"height":1152,"sha256":"5ee9f913bf35500cd71a13f2690e1856ab2959e3afd66f8205bc49ca88e78ade","sourceRect":[0,0,2048,1152],"textureExport":"authoring/texture-exports-r82.json"}},"surfaces":{"header":{"image":"atlas","sourceRect":[45,19,1448,298]},"footer":{"image":"atlas","sourceRect":[45,352,1448,163]},"material":{"image":"material","sourceRect":[0,0,2048,1152]}},"layout":{"width":360,"top":34,"side":30,"rail":7.8,"headerRailInset":7.8,"footerRailInset":7.8,"railColor":"#4f4a47","bottom":44},"exposure":{"material":1.0,"ornament":1.0}},"exquisite":{"id":"exquisite","label":"Exquisite","band":3,"assets":{"atlas":{"asset":"runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/book-covers/inventory-tooltip-exquisite.png","width":1536,"height":1024,"sha256":"2536d0e08c15d2ce3e0b27e42b64e4dccc4233d896e14f10c158173db4178a4e"},"material":{"asset":"runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r82/menu-leather.png","width":2048,"height":1152,"sha256":"5ee9f913bf35500cd71a13f2690e1856ab2959e3afd66f8205bc49ca88e78ade","sourceRect":[0,0,2048,1152],"textureExport":"authoring/texture-exports-r82.json"}},"surfaces":{"header":{"image":"atlas","sourceRect":[41,14,1455,301]},"footer":{"image":"atlas","sourceRect":[41,353,1455,161]},"material":{"image":"material","sourceRect":[0,0,2048,1152]}},"layout":{"width":360,"top":34,"side":30,"rail":6.15,"headerRailInset":5.5,"footerRailInset":6.8,"railColor":"#625658","bottom":44},"exposure":{"material":1.0,"ornament":1.0}},"gold":{"id":"gold","label":"Gold","band":4,"assets":{"atlas":{"asset":"runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/book-covers/inventory-tooltip-gold.png","width":1536,"height":1024,"sha256":"f1f0538e67598222c89612f6bac81b577f1d88403c6757f336fa79bb61ec8246"},"material":{"asset":"runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r82/menu-leather.png","width":2048,"height":1152,"sha256":"5ee9f913bf35500cd71a13f2690e1856ab2959e3afd66f8205bc49ca88e78ade","sourceRect":[0,0,2048,1152],"textureExport":"authoring/texture-exports-r82.json"}},"surfaces":{"header":{"image":"atlas","sourceRect":[39,2,1459,316]},"footer":{"image":"atlas","sourceRect":[39,352,1459,159]},"material":{"image":"material","sourceRect":[0,0,2048,1152]}},"layout":{"width":360,"top":38,"side":30,"rail":8.2,"headerRailInset":8.2,"footerRailInset":8.2,"railColor":"#956b3a","bottom":44},"exposure":{"material":1.0,"ornament":1.0}}});
 /* inventory-tooltip-contracts:end */
 const rarity=value=>rarities[Number.isInteger(value)?Math.max(0,Math.min(4,value)):rarities.findIndex(r=>r.id===value)]||rarities[0];
 function source(record,role){
  const surface=record?.surfaces?.[role],asset=record?.assets?.[surface?.image];
  if(!surface||!asset)return null;
  const [x,y,w,h]=surface.sourceRect||[];
  if(![x,y,w,h,asset.width,asset.height].every(Number.isFinite)||x<0||y<0||w<=0||h<=0||x+w>asset.width||y+h>asset.height)return null;
  return {surface,asset,x,y,w,h};
 }
 function intact(record,role,rect){
  const s=source(record,role);if(!s||rect.w<=0||rect.h<=0)return null;
  const scale=Math.min(rect.w/s.w,rect.h/s.h),w=s.w*scale,h=s.h*scale;
  return {kind:role,image:s.surface.image,sx:s.x,sy:s.y,sw:s.w,sh:s.h,x:rect.x+(rect.w-w)/2,y:rect.y+(rect.h-h)/2,w,h};
 }
 function material(record,rect){
  const s=source(record,'material');if(!s||rect.w<=0||rect.h<=0)return null;
  const scale=rect.w/s.w,sh=rect.h/scale;
  if(sh>s.h+.0001)return null; // Clamp the reading body; never enlarge its grain.
  return {kind:'material',image:s.surface.image,sx:s.x,sy:s.y,sw:s.w,sh,...rect};
 }
 function maxHeight(width,record){
  const head=source(record,'header'),foot=source(record,'footer'),body=source(record,'material');
  if(!head||!foot||!body)return Infinity;
  const scale=width/(record.layout?.width||defaults.width);
  const fade=(record.layout?.joinFade??defaults.joinFade)*scale;
  return width*(head.h/head.w+foot.h/foot.w+body.h/body.w)-2*fade;
 }
 function layout(width,height,record){
  if(![width,height].every(Number.isFinite)||width<=0||height<=0)return {pieces:[],rails:[]};
  const design={...defaults,...record?.layout},scale=width/design.width;
  const head=source(record,'header'),foot=source(record,'footer');
  const hh=head?width*head.h/head.w:design.headerHeight*scale,fh=foot?width*foot.h/foot.w:design.footerHeight*scale;
  const topRail=(design.headerRailInset??design.rail)*scale,bottomRail=(design.footerRailInset??design.rail)*scale;
  if(height<hh+fh)return {pieces:[],rails:[]};
  const fade=Math.min(design.joinFade*scale,hh*.25,fh*.35);
  const body={x:0,y:hh-fade,w:width,h:Math.max(0,height-hh-fh+2*fade)};
  const railBody={y:hh-1*scale,h:Math.max(0,height-hh-fh+2*scale)};
  const pieces=[
   material(record,body),
   intact(record,'header',{x:0,y:0,w:width,h:hh}),
   intact(record,'footer',{x:0,y:height-fh,w:width,h:fh})
  ].filter(Boolean);
  return {pieces,rails:[true,false].map(left=>({left,x:left?topRail:width-topRail,endX:left?bottomRail:width-bottomRail,topWidth:topRail,bottomWidth:bottomRail,...railBody})),body,fade,scale,design};
 }
 function place(size,anchor,viewport,preferredRight,margin=8,gap=12){
  const w=Math.min(size.w,Math.max(1,viewport.w-margin*2)),h=Math.min(size.h,Math.max(1,viewport.h-margin*2));
  const right=preferredRight??anchor.x+anchor.w,left=anchor.x-w-gap;
  let x=right+gap;
  if(x+w>viewport.w-margin)x=left>=margin?left:anchor.x+anchor.w+gap;
  x=Math.max(margin,Math.min(x,viewport.w-w-margin));
  const y=Math.max(margin,Math.min(anchor.y,viewport.h-h-margin));
  return {x,y,w,h};
 }
 function paint(ctx,width,height,record,images,band=0){
  const tone=rarity(band),geometry=layout(width,height,record);
  ctx.save();ctx.clearRect(0,0,width,height);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  const rail=(geometry.design?.rail??defaults.rail)*(geometry.scale||1),body=geometry.body||{x:rail,y:rail,w:width-rail*2,h:height-rail*2};
  ctx.fillStyle='#0b0c0df7';ctx.fillRect(body.x,body.y,body.w,body.h);
  for(const piece of geometry.pieces){
   if(piece.kind!=='material')continue;
   const im=images?.[piece.image];if(!im)continue;
   ctx.filter='brightness('+(record.exposure?.material??1)+')';
   ctx.drawImage(im,piece.sx,piece.sy,piece.sw,piece.sh,piece.x,piece.y,piece.w,piece.h);
  }
  ctx.filter='none';
  if(geometry.fade){
   // Blend only quiet leather at the joins. The complete metal caps stay
   // beneath this feather, with their side ornament explicitly protected.
   const fade=geometry.fade,protect=geometry.design.side*geometry.scale;
   const mask=ctx.createLinearGradient(0,body.y,0,body.y+body.h);
   mask.addColorStop(0,'transparent');mask.addColorStop(fade/body.h,'#fff');
   mask.addColorStop(1-fade/body.h,'#fff');mask.addColorStop(1,'transparent');
   ctx.globalCompositeOperation='destination-in';ctx.fillStyle=mask;ctx.fillRect(0,0,width,height);
   ctx.globalCompositeOperation='source-over';
   for(const x of [0,width-protect]){
    ctx.clearRect(x,body.y,protect,fade);
    ctx.clearRect(x,body.y+body.h-fade,protect,fade);
   }
  }
  ctx.globalCompositeOperation='destination-over';
  for(const piece of geometry.pieces){
   if(piece.kind==='material')continue;
   const im=images?.[piece.image];if(!im)continue;
   ctx.filter='brightness('+(record.exposure?.ornament??1)+')';
   ctx.drawImage(im,piece.sx,piece.sy,piece.sw,piece.sh,piece.x,piece.y,piece.w,piece.h);
  }
  ctx.filter='none';ctx.globalCompositeOperation='source-over';
  for(const line of geometry.rails){
   // Quiet antique metal continues the cap's fine rules. Leaving leather
   // visible between them avoids a flat, brightly coloured side strip.
   const unit=geometry.scale||1,metal=record?.layout?.railColor||'#6c6458';
   const outer=line.left?unit:width-unit;
   ctx.strokeStyle=metal;ctx.globalAlpha=.7;ctx.lineWidth=.8*unit;
   ctx.beginPath();ctx.moveTo(outer,line.y);ctx.lineTo(outer,line.y+line.h);ctx.stroke();
   ctx.globalAlpha=.95;ctx.lineWidth=1.1*unit;
   ctx.beginPath();ctx.moveTo(line.x,line.y);ctx.lineTo(line.endX,line.y+line.h);ctx.stroke();
  }
  ctx.restore();return geometry;
 }
 const pure={rarities,defaults,contracts,rarity,source,intact,material,maxHeight,layout,place,paint};
 if(typeof module==='object'&&module.exports)module.exports=pure;
 if(!root.document)return;
 const cache=new Map();
 function load(value){
  const tone=rarity(value),record=contracts[tone.id];if(!record)return Promise.resolve(null);
  const promises=Object.entries(record.assets).map(async([id,asset])=>{
   if(!cache.has(asset.asset)){
    const im=new Image();im.src='../'+asset.asset;
    cache.set(asset.asset,im.decode().then(()=>{
     if(im.naturalWidth!==asset.width||im.naturalHeight!==asset.height)throw new Error('Tooltip artwork dimensions changed: '+asset.asset);
     return im;
    }).catch(error=>{cache.delete(asset.asset);throw error;}));
   }
   return [id,await cache.get(asset.asset)];
  });
  return Promise.all(promises).then(entries=>({record,images:Object.fromEntries(entries),tone}));
 }
 async function render(canvas,value){
  const token=String((Number(canvas.dataset.paintToken)||0)+1);canvas.dataset.paintToken=token;
  const tone=rarity(value),loaded=await load(tone.id);
  if(canvas.dataset.paintToken!==token||!canvas.isConnected)return null;
  const host=canvas.parentElement,width=host.clientWidth,height=host.clientHeight;
  if(!width||!height)return null;
  const r=host.getBoundingClientRect(),density=Math.max(2,(root.devicePixelRatio||1)*r.width/width);
  canvas.width=Math.ceil(width*density);canvas.height=Math.ceil(height*density);
  const ctx=canvas.getContext('2d');ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
  const geometry=paint(ctx,width,height,loaded?.record,loaded?.images,tone.band);
  canvas.dataset.rarity=tone.id;canvas.dataset.artReady=String(!!loaded);canvas.dataset.framePieces=String(geometry.pieces.filter(p=>p.kind!=='material').length);
  canvas.dataset.fit='intact-header-and-footer';canvas.dataset.pixelDensity=String(density);
  return geometry;
 }
 const ready=Promise.all(Object.keys(contracts).map(load));
 ready.catch(error=>root.__previewFailure?.('Cannot load tooltip artwork: '+error.message));
 root.OuroborosTooltipArt={...pure,ready,load,render};
})(typeof window!=='undefined'?window:globalThis);
