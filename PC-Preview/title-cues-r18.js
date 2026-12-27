/* Generated from authoring/audio/title-cues-r20.json. */
window.OuroborosTitleCues=(()=>{
function ease(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
function ready(){return 6000;}
function pose(ms){return {y:360,scale:1,alpha:100,gain:100,
            fog:ease(ms/4000),
            prompt:72+28*(.5+.5*Math.cos((ms-6000)*Math.PI*2/5000))};}
return {ease,ready,pose};})();
