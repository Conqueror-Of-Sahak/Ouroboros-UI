(function () {
  'use strict';
  const title = new Audio('../runtime/10-Ouroboros-Inventory/Music/OuroborosUI/title_screen.wav');
  const music=title;
  title.loop = false; title.preload = 'auto';
  let titleURL = '', titleSession = false, titleFailed = false, titlePending = false, titleGeneration = 0;
  title.addEventListener('error', () => { titleFailed = true; });
  const titleActive = () => window.OuroborosTitle17?.musicPhase() === true;
  const loading = new Audio('audio/load_save.wav');
  const clicks=Array.from({length:4},()=>new Audio());let buttonSoundURL='';
  let buttonSounds=false;try{buttonSounds=localStorage.getItem("ouroborosButtonSounds")==="on";}catch(_){}
  let enabled = false, next = 0, lastCue = '', lastAt = -1000, simulatingLoad = false;
  const counts = {clicks: 0, loads: 0, musicStarts: 0};
  const stop = audio => { audio.pause(); audio.currentTime = 0; };
  const status = message => { const node = document.getElementById('soundStatus'); if (node) node.textContent = message; };
  function play(audio, description) {
    return audio.play().then(() => true).catch(() => {
      status('Audio blocked or unavailable. Click Enable supplied audio to retry.');
      return false;
    });
  }
  function syncMusic() {
    if (!enabled || document.hidden || current !== 'main' || simulatingLoad) { music.pause(); title.pause(); return; }
    if (titleActive()) {
      title.loop=false;
      if (!window.OuroborosTitle17?.state.loaded) return;
      titleSession = true;
      if (!titleFailed && !titlePending && title.paused && !title.ended) {
        titlePending = true;const generation=titleGeneration;
        play(title, 'Title screen').then(ok => {
          if(generation!==titleGeneration)return;
          titlePending = false; titleFailed = !ok;
          if (!enabled || document.hidden || current !== 'main' || simulatingLoad) title.pause();
        });
      }
      return;
    }
    titleSession = false;title.loop=true;
    if (music.paused) {
      counts.musicStarts++;
      play(music, 'Intro composition').then(ok => {
        if (!enabled || document.hidden || current !== 'main' || simulatingLoad || titleActive()) stop(music);
        else if (ok) status('Intro composition — main-menu music.');
      });
    }
  }
  function restartTitle() {
    ++titleGeneration;titlePending=false;title.loop=false;stop(title); titleSession = false; titleFailed = !!title.error;
    syncMusic();
  }
  function seekTitle(ms) {
    if (!enabled || titleFailed) return false;
    try { title.currentTime = Math.max(0,Math.min(ms / 1000,Number.isFinite(title.duration) ? title.duration - .001 : ms / 1000)); }
    catch { return false; }
    syncMusic(); return true;
  }
  function titleClock() {
    if (!enabled || !titleSession || titleFailed) return {status:0,ms:0,duration:0};
    return {status:title.ended ? 3 : titlePending || title.seeking || title.paused || title.readyState<2 ? 1 : 2,
      ms:title.currentTime*1000,duration:Number.isFinite(title.duration) ? title.duration*1000 : 0};
  }
  function playSyncedIntro() {
    enabled = true; simulatingLoad = false; stop(loading);
    if (current !== 'main') showScene('main');
    window.OuroborosTitle17?.replay();
    status('Supplied intro — title motion follows the audio.'); drawTools();
  }
  function chooseTitleMusic(file) {
    if (!file) return;
    stop(title); if (titleURL) URL.revokeObjectURL(titleURL);
    titleURL = URL.createObjectURL(file); title.src = titleURL; titleFailed = false;
    playSyncedIntro(); status('Custom title track: ' + file.name + '. Animation cues are authored for the supplied composition.');
  }
  const titlePicker = document.createElement('input');titlePicker.type='file';titlePicker.accept='.wav,audio/wav';titlePicker.hidden=true;
  titlePicker.onchange=()=>chooseTitleMusic(titlePicker.files[0]);document.body.append(titlePicker);
  function click(cue) {
    if (!enabled || !buttonSounds || document.hidden || !buttonSoundURL) return false;
    const now = performance.now();
    if (cue === lastCue && now - lastAt < 90) return false;
    lastCue = cue; lastAt = now;
    const audio = clicks[next++ % clicks.length]; stop(audio);
    play(audio,'Button press');counts.clicks++;status('Button press — '+cue);return true;
  }
  function chooseButtonSound(file){
    if(!file)return;clicks.forEach(stop);if(buttonSoundURL)URL.revokeObjectURL(buttonSoundURL);
    buttonSoundURL=URL.createObjectURL(file);clicks.forEach(a=>a.src=buttonSoundURL);
    setButtonSounds(true);status('Button sound: '+file.name);
  }
  const buttonPicker=document.createElement('input');buttonPicker.type='file';buttonPicker.accept='.wav,audio/wav';buttonPicker.hidden=true;
  buttonPicker.onchange=()=>chooseButtonSound(buttonPicker.files[0]);document.body.append(buttonPicker);
  function setButtonSounds(on){
    buttonSounds=!!on;if(!buttonSounds)clicks.forEach(stop);
    try{localStorage.setItem('ouroborosButtonSounds',buttonSounds?'on':'off');}catch(_){}
    const check=document.getElementById('buttonSounds71');if(check)check.checked=buttonSounds;
    drawTools();return buttonSounds;
  }
  function installButtonSettings(){const settings=document.getElementById('portalSettings49');
  if(settings&&!document.getElementById('buttonSounds71')){const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.id='buttonSounds71';check.checked=buttonSounds;check.onchange=()=>setButtonSounds(check.checked);label.append(check,' Button press sounds');label.style.cssText='position:relative;display:flex;gap:12px;align-items:center;margin:18px 0;z-index:5';const back=[...settings.querySelectorAll("button")].find(b=>b.textContent.trim()==="Back");settings.insertBefore(label,back||null);}}
  function load() {
    if (!enabled) { status('Enable supplied audio first.'); return; }
    simulatingLoad = true; stop(title); stop(music); stop(loading);
    play(loading, 'Kold Glas'); counts.loads++;
    status('Kold Glas — simulated save-load event.');
  }
  loading.addEventListener('ended', () => { simulatingLoad = false; syncMusic(); });
  const previousShow = showScene;
  showScene = function (name) { previousShow(name); syncMusic(); };
  const previousTools = drawTools;
  drawTools = function () {
    previousTools();installButtonSettings();
    toolsButton(enabled ? 'Mute supplied audio' : 'Enable supplied audio', () => {
      enabled = !enabled;
      if (enabled) { if (titleActive()) playSyncedIntro(); else syncMusic(); }
      else { stop(title); stop(music); stop(loading); clicks.forEach(stop); simulatingLoad = false; status('Supplied audio muted.'); }
      drawTools();
    });
    toolsButton('Button sounds: '+(buttonSounds?'On':'Off'),()=>setButtonSounds(!buttonSounds));toolsButton('Choose button sound',()=>buttonPicker.click());
    if (current === 'main') { toolsButton('Play synced intro', playSyncedIntro); toolsButton('Choose title music', () => titlePicker.click()); }
    if (['main', 'pause', 'loading'].includes(current)) toolsButton('Test save-load sound', load);
  };
  // Existing preview handlers retain their actions; only committed load buttons
  // are instrumented. Opening/selecting saves and New Game play clicks only.
  for (const id of ['loadSelected', 'pauseSelect']) {
    const button = document.getElementById(id), previous = button.onclick;
    button.onclick = function (event) {
      if (id !== 'pauseSelect' || pausePage === 'Load') load();
      return previous.call(this, event);
    };
  }
  const continueButton = document.querySelector('[data-main="continue"]');
  const previousContinue = continueButton.onclick;
  continueButton.onclick = function (event) { load(); return previousContinue.call(this, event); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stop(loading); clicks.forEach(stop); simulatingLoad = false; }
    syncMusic();
  });
  window.addEventListener('pagehide', () => { stop(title); stop(music); stop(loading); clicks.forEach(stop); });
  window.OuroborosAudioPreview = {
    click, load, setButtonSounds, chooseButtonSound, sync:syncMusic, chooseTitleMusic, restartTitle, seekTitle, titleClock, playSyncedIntro,
    state: () => ({enabled,buttonSounds, titlePlaying: !title.paused, titleSelected: true, titleTime: title.currentTime, titleDuration: title.duration, titleEnded: title.ended, titleLoop: title.loop, musicPlaying: !music.paused&&!titleActive(), loadingPlaying: !loading.paused,
      clickPlaying: clicks.some(audio => !audio.paused), counts: {...counts}})
  };
  status('Includes your synchronized title composition. Use Play synced intro to hear it.');
  drawTools();
})();

/* Optional quest cues are auditioned with the same filenames as the mod.
   Selecting files here is a preview only; the packaged README gives Data paths. */
(()=>{'use strict';
 const cues=new Map(),urls=new Map(),counts={},allowed=new Set(['started','completed','updated','failed','objective_new','objective_completed','objective_failed']);
 const picker=document.createElement('input');picker.type='file';picker.multiple=true;picker.accept='.wav,audio/wav';picker.hidden=true;document.body.append(picker);
 picker.onchange=()=>{
  for(const file of picker.files){const key=file.name.toLowerCase().replace(/\.wav$/,'');if(!allowed.has(key))continue;
   cues.get(key)?.pause();if(urls.has(key))URL.revokeObjectURL(urls.get(key));
   const url=URL.createObjectURL(file),sound=new Audio(url);sound.preload='auto';urls.set(key,url);cues.set(key,sound);
  }
  const status=document.getElementById('soundStatus');if(status)status.textContent=`${cues.size} quest sounds selected for this preview. Install the WAVs in Sound/FX/OuroborosUI/Quests to use them in Skyrim.`;
 };
 function play(key){const sound=cues.get(key);if(!sound||document.hidden)return false;sound.currentTime=0;sound.play().then(()=>counts[key]=(counts[key]||0)+1).catch(()=>{});return true;}
 const old=drawTools;drawTools=function(){old();if(current==='hud'){toolsButton('Choose quest sounds',()=>picker.click());toolsButton('Test objective sound',()=>play('objective_new'));}};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const sound of cues.values())sound.pause();});
 window.OuroborosQuestAudio24={play,state:()=>({selected:[...cues.keys()],counts:{...counts}})};drawTools();
})();
