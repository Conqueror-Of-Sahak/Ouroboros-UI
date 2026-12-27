// Compatibility API for live stat owners. Retired styles, URL parameters and saved choices are ignored.
(()=>{'use strict';
const rows=window.OuroborosInventoryCatalog50||[],values=()=>Object.fromEntries(rows.map(r=>[r.key,'approved']));
let lighting='off';const notify=()=>window.dispatchEvent(new Event('ouroboros-art-changed'));
window.OuroborosInventoryArt50={rows,styles:['approved'],supports:(_,s)=>s==='approved',file:()=>null,
 light:()=>lighting,setLight(v){if(!['off','soft','deep'].includes(v))return false;lighting=v;notify();return true;},
 set:()=>false,loadINI:()=>false,serialize:()=>'; R81 uses the approved originals; legacy artwork overrides are retired.\n',
 get:()=> 'approved',values,preset(){notify();},link(url){const u=new URL(url,location.href);u.searchParams.delete('art');u.searchParams.delete('contact');u.searchParams.set('scene','inventory');return u.href;}};
})();
