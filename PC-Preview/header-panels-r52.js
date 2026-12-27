/* Shared rail remains interactive across both native-style menu roots. */
(() => {
 const css=document.createElement('style');
 css.textContent=`
 #screen #menuWindow48 #unifiedNav44 .shoulder44{padding:0 4px!important;gap:6px;outline:0!important;background:none!important;border:0!important;box-shadow:none!important;isolation:auto}
 #screen #menuWindow48 #unifiedNav44 .shoulder44.prev{justify-content:flex-end}
 #screen #menuWindow48 #unifiedNav44 .shoulder44.next{justify-content:flex-start}
 #screen #menuWindow48 #unifiedNav44 .shoulder44>span{flex:0 1 auto;white-space:nowrap;position:relative;color:#bdb6a5}
 #screen #menuWindow48 #unifiedNav44 .shoulder44:is(:hover,:focus-visible,:active)>span{color:#f1ecdf;text-shadow:0 0 4px #badce544}
 #screen #menuWindow48 #unifiedNav44 .shoulder44:is(:hover,:focus-visible,:active)>span:after{content:"";position:absolute;left:12%;right:12%;bottom:-3px;height:1px;background:linear-gradient(90deg,transparent,#c9d9df 34% 66%,transparent)}
 #screen #menuWindow48 #unifiedNav44 .shoulder44>kbd{color:#c6c0ad;border-color:#7a7566}
 #screen #menuWindow48 #unifiedNav44 .shoulder44:is(:hover,:focus-visible,:active)>kbd{color:#e5edf0;border-color:#aaa696}
 @media(forced-colors:active){#screen #menuWindow48 #unifiedNav44 .shoulder44:focus-visible>span{text-decoration:underline;text-decoration-thickness:2px}}
 `;document.head.append(css);
})();
