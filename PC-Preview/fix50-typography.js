/* Same custom font bytes as the game; enlarged display roles, stable body copy. */
(()=>{'use strict';
const style=document.createElement('style');style.id='typography50';
style.textContent=`@font-face{font-family:OuroborosIronbound;src:url("${asset('Ouroboros-Ironbound-Regular.ttf')}");font-weight:100 900;font-display:block}
*{font-family:OuroborosIronbound,serif!important;font-synthesis:none}
#screen button{line-height:1.2}
.pause-foot{bottom:20px}
.cno42-plate{background-color:#080708}
.cno42-plate>svg{display:block}
`;
document.head.append(style);
// R38: semantic screen styles own type sizes. A blanket 1.4 multiplier
// made metadata, headings and nested controls compete with each other.
document.fonts.load('24px OuroborosIronbound').then(()=>{window.OuroborosQuestPreview42?.renderHUD();window.OuroborosQuestPreview42?.fitTitles();});
})();
