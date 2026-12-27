(function(root){
'use strict';
function key(value){return typeof value==='string'&&value.length<=64?value:'';}
function normalise(input){
 const provided=!!input&&(input.device==='gamepad'||input.device==='keyboard');
 return {provided:provided,gamepad:provided&&input.device==='gamepad',
  left:provided?key(input.left):'',right:provided?key(input.right):'',
  favorites:provided?key(input.favorites):'',
  potionNext:provided?key(input.potionNext):'',
  potionUse:provided?key(input.potionUse):'',
  hotkeys:provided&&Array.isArray(input.hotkeys)?input.hotkeys.slice(0,8).map(key):[]};
}
function colour(label,gamepad){
 if(gamepad){
  if(label==='A')return 'rgb(100, 214, 102)';
  if(label==='B')return 'rgb(238, 80, 86)';
  if(label==='X')return 'rgb(86, 164, 244)';
  if(label==='Y')return 'rgb(201,201,201)';
 }
 return 'rgb(255, 255, 255)';
}
function potion(input,hotkey,selected){
 if(!selected)return '';
 if(!Number.isInteger(hotkey)||hotkey<1||hotkey>8)return 'FAV';
 // Old bridge packets keep their existing numeric keyboard labels. A new
 // gamepad packet only advertises a hotkey if Skyrim actually maps it.
 if(!input.provided)return String(hotkey);
 return input.hotkeys[hotkey-1]||'FAV';
}
root.OuroborosInputPrompts={normalise:normalise,colour:colour,potion:potion};
}(typeof window!=='undefined'?window:globalThis));
