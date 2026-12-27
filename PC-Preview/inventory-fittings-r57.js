/* Inventory-only fittings. The board and sockets share the same silver plate. */
(()=>{
 'use strict';
 const root='#screen #menuWindow48 #scene-inventory #invCanvas.concept43';
 const socket=root+' #equipment .slot42';
 const css=document.createElement('style');css.id='inventory-fittings-r57';
 css.textContent=`
 ${socket} .square42{background:none!important;overflow:visible!important}
 ${socket} .square42:before{content:"";display:block!important;position:absolute;inset:0;pointer-events:none;z-index:-1;
   mask-image:linear-gradient(to right,transparent,#000 7px,#000 calc(100% - 7px),transparent),linear-gradient(to bottom,transparent,#000 7px,#000 calc(100% - 7px),transparent);
   mask-composite:intersect}
 ${socket} .square42>.concept-frame43{visibility:hidden!important}
 ${socket} .square42:after{content:"";display:block!important;position:absolute;inset:2px;pointer-events:none;z-index:3;color:#adaba285;
   background:linear-gradient(currentColor,currentColor) left top/10px 1px,
              linear-gradient(currentColor,currentColor) left top/1px 9px,
              linear-gradient(currentColor,currentColor) right bottom/10px 1px,
              linear-gradient(currentColor,currentColor) right bottom/1px 9px;
   background-repeat:no-repeat}
 ${socket} .square42:has(>.oa50-art[data-kind=rim][data-ready="1"][data-original="0"]):after{display:none!important}
 ${socket}:is(:hover,:focus-visible) .square42:after{color:#c7e3e8}
 ${socket}:focus-visible{outline:1px solid #abd5df!important;outline-offset:1px}
 ${root} #boardInner .bag-item.held57>img:not(.selection-outline){opacity:.54}
 ${root} .r55-heading{border:0!important;border-bottom:1px solid #827d6e8c!important;border-radius:0!important;
   background:linear-gradient(90deg,#141412c9,#0b0c0bb8 67%,#10100fbf)!important;box-shadow:inset 0 -1px #090a09!important;
   padding:0 10px!important;font-size:21px!important;letter-spacing:.35px}
 ${root} .r55-heading span:last-child{font-size:17px!important;letter-spacing:0;color:#d0c9b5}
 `;
 document.head.append(css);
})();
