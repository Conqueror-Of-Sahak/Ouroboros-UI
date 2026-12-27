(function(){
'use strict';
const style=document.createElement('style');
style.textContent=`
#scene-main #mainSaves::-webkit-scrollbar-button,#scene-dialogue #choiceList::-webkit-scrollbar-button{display:none;height:0;width:0;background:none}
.fix36-scrollbar .scroll-track{background:var(--spine42-track) center top/100% 100% no-repeat}
.fix36-scrollbar .scroll-thumb{background:var(--spine42-thumb) center top/100% 100% no-repeat;border:0;border-radius:0;box-shadow:0 0 2px #000}
#scene-pause .pause-sidebar::-webkit-scrollbar-track,.scroll::-webkit-scrollbar-track{background:var(--spine42-track) center top/100% 100% no-repeat}
#scene-pause .pause-sidebar::-webkit-scrollbar-thumb,.scroll::-webkit-scrollbar-thumb{background:var(--spine42-thumb) center top/100% 100% no-repeat}
`;
document.head.append(style);
for(const kind of ['track','thumb'])document.documentElement.style.setProperty('--spine42-'+kind,'url("'+asset('scroll_'+kind+'.svg')+'")');
})();
