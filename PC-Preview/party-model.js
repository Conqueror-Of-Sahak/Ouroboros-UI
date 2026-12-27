(function(root){
 'use strict';
 class PortraitBook {
  constructor(){this.images=new Map();this.close();}
  select(id,now){this.actor=id;this.opened=now;this.open=true;}
  close(){this.open=false;this.actor=null;}
  reset(){this.images.clear();this.close();}
  due(id,level){const old=this.images.get(id);return level>0&&(!old||(id==='player'?Math.floor(level/5)>Math.floor(old.level/5):level-old.level>=7));}
  capture(id,level,now,photo){
   if(!this.open||id!==this.actor||!Number.isFinite(now)||now-this.opened<3||!photo||!this.due(id,level))return false;
   this.images.set(id,{level,photo});return true;
  }
 }
 if(typeof module==='object')module.exports={PortraitBook};else root.OuroborosPartyModel={PortraitBook};
})(typeof window==='object'?window:globalThis);
