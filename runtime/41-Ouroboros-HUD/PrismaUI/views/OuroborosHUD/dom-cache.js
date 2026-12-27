(function(){
'use strict';
// Avoid invalidating Ultralight's layout/paint tree for unchanged values.
function set(e,key,value){if(e[key]!==value)e[key]=value;}
function style(e,key,value){if(e.style[key]!==value)e.style[key]=value;}
function attr(e,key,value){const cache=e._ouroborosAttrs||(e._ouroborosAttrs={});if(cache[key]!==value){e.setAttribute(key,value);cache[key]=value;}}
function toggle(e,key,on){if(e.classList.contains(key)!==!!on)e.classList.toggle(key,!!on);}
window.OuroborosDOM={set:set,style:style,attr:attr,toggle:toggle};
}());
