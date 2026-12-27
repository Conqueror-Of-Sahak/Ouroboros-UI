document.documentElement.style.setProperty("--background-opacity", String(Math.max(.7,Math.min(.9,window.OuroborosBackgroundOpacity ?? .9))));
(function(){'use strict';
 var panel=document.getElementById('dialogue'),speaker=document.getElementById('speaker'),subtitle=document.getElementById('subtitle'),portrait=document.getElementById('portrait'),missing=document.getElementById('portrait-missing');
 var timeline=new OuroborosReveal.Timeline(),frame=0,heartbeat=0,lastPortrait='',lastToken=-1,lastText='',savedPacket=null,expired=false;
 function tick(now){frame=0;if(!timeline.open)return;if(performance.now()-heartbeat>800){hide(true);return;}var next=timeline.value(now);if(next!==lastText){subtitle.textContent=next;lastText=next;subtitle.parentElement.scrollTop=subtitle.parentElement.scrollHeight;}frame=requestAnimationFrame(tick);}
 function hide(timeout){expired=timeout===true;if(!expired)savedPacket=null;timeline.close();panel.hidden=true;portrait.removeAttribute('src');lastPortrait='';lastToken=-1;lastText='';subtitle.textContent='';if(frame)cancelAnimationFrame(frame);frame=0;return true;}
 function update(raw){var data;try{data=typeof raw==='string'?JSON.parse(raw):raw;}catch(_){return false;}if(!timeline.update(data,performance.now()))return false;
  if(typeof data.bookCoverTheme==='string'){window.__OuroborosSpeechBookTheme=data.bookCoverTheme;window.OuroborosSpeechBook?.setTheme(data.bookCoverTheme);}
  savedPacket=data;expired=false;heartbeat=performance.now();panel.hidden=false;panel.classList.toggle("no-portrait",data.portraitEnabled===false);speaker.textContent=typeof data.speaker==='string'?data.speaker:'';panel.style.width=Math.max(40,Math.min(66,Number(data.width)||58))+'vw';panel.style.bottom=Math.max(2,Math.min(20,Number(data.bottom)||7))+'vh';
  if(data.portraitToken!==lastToken){lastToken=data.portraitToken;lastPortrait='';portrait.removeAttribute('src');portrait.hidden=true;missing.hidden=false;}
  if(typeof data.portrait==='string'&&data.portrait!==lastPortrait&&data.portrait.indexOf('data:image/png;base64,')===0&&data.portrait.length<6000000){lastPortrait=data.portrait;portrait.onload=function(){portrait.hidden=false;missing.hidden=true;};portrait.onerror=function(){portrait.hidden=true;missing.hidden=false;};portrait.src=data.portrait;}
  if(!frame)frame=requestAnimationFrame(tick);return true;
 }
 window.ouroborosDialogueUpdate=update;window.ouroborosDialogueHide=hide;window.ouroborosDialogueHeartbeat=function(){if(expired&&savedPacket)return update(savedPacket);heartbeat=performance.now();};window.RelicDialogue={update:update,hide:hide,finish:function(){timeline.finish();},version:'0.1.0-source'};
 hide();
})();
