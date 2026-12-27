/* Crop transparent margins in geometry; original artwork bytes are unchanged. */
(()=>{
const profiles={"necklace":{"asset":"ouroboros_empty_amulet.png","width":1590,"height":2048,"crop":[47,24,1488,2000]},"head":{"asset":"ouroboros_empty_head.png","width":2048,"height":1342,"crop":[435,31,1170,1272]},"ringR":{"asset":"ouroboros_empty_ring.png","width":2048,"height":1604,"crop":[32,214,1984,1166]},"weapon":{"asset":"ouroboros_empty_weapon.png","width":931,"height":2048,"crop":[179,24,573,2000]},"body":{"asset":"ouroboros_empty_body.png","width":1901,"height":2048,"crop":[94,24,1713,2000]},"shieldL":{"asset":"ouroboros_empty_shield.png","width":1420,"height":2048,"crop":[78,24,1256,2000]},"gaunt":{"asset":"ouroboros_empty_gaunt.png","width":2001,"height":2048,"crop":[24,125,1953,1798]},"boots":{"asset":"ouroboros_empty_boots.png","width":1846,"height":2048,"crop":[225,24,1396,2000]},"ringL":{"asset":"ouroboros_empty_ring.png","width":2048,"height":1604,"crop":[32,214,1984,1166]},"circlet":{"asset":"ouroboros_empty_circlet.png","width":2048,"height":939,"crop":[24,225,2000,481]},"ammo":{"asset":"ouroboros_empty_ammo.png","width":830,"height":2048,"crop":[148,24,527,2000]},"acc2":{"asset":"ouroboros_empty_belt.png","width":2048,"height":923,"crop":[24,202,2000,511]},"accM":{"asset":"ouroboros_empty_belt.png","width":2048,"height":923,"crop":[24,202,2000,511]},"accessory":{"asset":"ouroboros_empty_accessory.png","width":2048,"height":1789,"crop":[460,27,1129,1735]}};
const watched=new WeakSet();
function fit(image){
 const wrap=image.parentElement;if(!wrap?.classList.contains('equipment-symbol-r31')||!wrap.clientWidth||!wrap.clientHeight)return;
 const empty=image.dataset.emptySlot,p=empty?(profiles[empty]||(['cape','pauldron'].includes(empty)?null:profiles.accessory)):null;
 const iw=p?.width||image.naturalWidth,ih=p?.height||image.naturalHeight;if(!iw||!ih)return;
 const [x,y,w,h]=p?p.crop:[0,0,iw,ih],scale=Math.min(wrap.clientWidth/w,wrap.clientHeight/h);
 image.style.left=((wrap.clientWidth-w*scale)/2-x*scale)+'px';image.style.top=((wrap.clientHeight-h*scale)/2-y*scale)+'px';
 image.style.width=(iw*scale)+'px';image.style.height=(ih*scale)+'px';
 image.dataset.fitWidth=String(w*scale);image.dataset.fitHeight=String(h*scale);
}
const resize=new ResizeObserver(entries=>{for(const e of entries){const image=e.target.querySelector('img');if(image)fit(image)}});
function scan(){for(const image of document.querySelectorAll('#equipment .equipment-symbol-r31>img')){if(!watched.has(image)){watched.add(image);resize.observe(image.parentElement);image.addEventListener('load',()=>fit(image));}fit(image);}}
new MutationObserver(scan).observe(document.getElementById('equipment'),{childList:true,subtree:true});
window.OuroborosEquipmentArt31={profiles,fit,scan};scan();
})();
