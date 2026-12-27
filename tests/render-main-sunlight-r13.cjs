/* Verify actual rendered fog pixels, and record the production renderer.
   This is a source/component render, not a browser or Skyrim capture. */
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{spawn}=require('child_process'),{once}=require('events');
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]),video=process.argv[3];
const spec=JSON.parse(fs.readFileSync(path.join(root,'authoring/loading_sunlight_r11.json'))),config=JSON.parse(fs.readFileSync(path.join(root,'PC-Preview/main-sunlight-config-r13.js'),'utf8').split('window.OuroborosMainSunlightConfigR13=')[1].trim().replace(/;$/,''));
const light=require('../PC-Preview/loading-sunlight-renderer-r11.js').create(spec,createCanvas),renderer=require('../PC-Preview/main-sunlight-renderer-r13.js').create(spec,config,light,createCanvas);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const mist=await loadImage(path.join(root,'authoring/approved-art-source',config.fogAsset));const c=createCanvas(1280,720),ctx=c.getContext('2d');
 const report={result:'passed',method:'Production Canvas/Skia lighting and fog renderer',browser_capture:false,skyrim_capture:false,editions:[]};
 const dark=structuredClone(spec);dark.canopyFields=dark.canopyFields.map(f=>({...f,gray8:Buffer.alloc(f.width*f.height).toString('base64')}));const darkRenderer=require('../PC-Preview/main-sunlight-renderer-r13.js').create(dark,config,light,createCanvas);
 const full=structuredClone(spec);full.canopyFields=full.canopyFields.map(f=>({...f,gray8:Buffer.alloc(f.width*f.height,255).toString('base64')}));full.leaves=[];const fullRenderer=require('../PC-Preview/main-sunlight-renderer-r13.js').create(full,config,light,createCanvas);
 const backgrounds={};let best={pixels:0};
 for(const edition of ['ultraSilver','silver','crimson']){
  const background=await loadImage(path.join(out,edition+'-main-source.png'));backgrounds[edition]=background;
  let peak=0,bright=0,changed=0,shaded=0,lightVar=0,centreMean=0;
  for(const ms of [0,1500,3000,4500,6000,9000]){
   renderer.paint(ctx,background,mist,edition,ms);const lit=Buffer.from(ctx.getImageData(0,0,1280,720).data);
   renderer.paint(ctx,background,mist,edition,ms,1280,720,{scatter:false});const unlit=ctx.getImageData(0,0,1280,720).data;
   let count=0,max=0,total=0,n=0;
   for(let y=320;y<680;y++)for(let x=60;x<1220;x++){const i=(y*1280+x)*4,d=Math.max(lit[i]-unlit[i],lit[i+1]-unlit[i+1],lit[i+2]-unlit[i+2]);max=Math.max(max,d);if(d>8)count++;if(d<1)shaded++;total+=(lit[i]+lit[i+1]+lit[i+2])/3;n++;}
   peak=Math.max(peak,max);bright=Math.max(bright,count);centreMean=Math.max(centreMean,total/n);
   if(count>best.pixels){best={pixels:count,edition,ms};renderer.paint(ctx,background,mist,edition,ms);fs.writeFileSync(path.join(out,'Ouroboros_Main_Menu_Fog_R13.png'),c.toBuffer('image/png'));}
   if(ms===0)fs.writeFileSync(path.join(out,edition+'-lit-0.png'),lit);
   if(ms===1500){const start=fs.readFileSync(path.join(out,edition+'-lit-0.png'));for(let i=0;i<lit.length;i+=4)if(Math.abs(lit[i]-start[i])>5)changed++;fs.unlinkSync(path.join(out,edition+'-lit-0.png'));}
  }
  assert(peak>15&&bright>1500,'Fog must visibly scatter localized light');assert(shaded>15000,'Shadowed fog must remain quiet');assert(changed>5000,'Noticeable motion within 1.5 s');assert(centreMean<32,'Keep dark ambient backdrop');
  renderer.paint(ctx,background,mist,edition,5000,1280,720,{scatter:false});const base=Buffer.from(ctx.getImageData(0,0,1280,720).data);
  darkRenderer.paint(ctx,background,mist,edition,5000);assert(base.equals(Buffer.from(ctx.getImageData(0,0,1280,720).data)),'Opaque canopy must contribute no light');
  renderer.paint(ctx,background,mist,edition,0);const loopStart=Buffer.from(ctx.getImageData(0,0,1280,720).data);renderer.paint(ctx,background,mist,edition,4092000);assert(loopStart.equals(Buffer.from(ctx.getImageData(0,0,1280,720).data)),'All independent clocks wrap together');
  // Pure direct-light pass: fully open canopy has more energy than occluded.
  ctx.fillStyle='#000';ctx.fillRect(0,0,1280,720);renderer.paintFog(ctx,mist,4000,1280,720,{ambient:false});const projected=ctx.getImageData(0,0,1280,720).data;
  ctx.fillStyle='#000';ctx.fillRect(0,0,1280,720);fullRenderer.paintFog(ctx,mist,4000,1280,720,{ambient:false});const open=ctx.getImageData(0,0,1280,720).data;
  let p=0,o=0;for(let i=0;i<open.length;i+=4){p+=projected[i];o+=open[i]};assert(o>p*2,'Canopy must spatially occlude fog light');
  report.editions.push({edition,peakFogIncrease:peak,fogPixelsBrighterBy8:bright,changedWithin1500ms:changed,peakCentralMeanRGB:centreMean,shadowedFogPreserved:true,opaqueCanopyAddsZero:true,fullClockLoopExact:true});
 }
 report.strongestFog=best;fs.writeFileSync(path.join(out,'render-checks.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 if(!video)return;
 fs.mkdirSync(path.dirname(path.resolve(video)),{recursive:true});const enc=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r','30','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',video],{stdio:['pipe','ignore','pipe']});let errors='';enc.stderr.on('data',b=>errors+=b);const done=new Promise((res,rej)=>{enc.on('error',rej);enc.on('close',code=>code===0?res():rej(Error(errors)))});
 for(const edition of ['ultraSilver','silver','crimson']){
  for(let f=0;f<360;f++){renderer.paint(ctx,backgrounds[edition],mist,edition,(f+.001)*1000/30);ctx.fillStyle='rgba(0,0,0,.60)';ctx.fillRect(430,62,420,43);ctx.fillStyle='#dce4ec';ctx.font='18px sans-serif';ctx.textAlign='center';ctx.fillText(({ultraSilver:'Ultra Silver',silver:'Silver',crimson:'Crimson'})[edition]+' · Main-menu canopy and fog',640,90);ctx.font='12px sans-serif';ctx.fillStyle='#aab4bf';ctx.fillText('Production lighting render · not a Skyrim capture',640,121);const a=ctx.getImageData(0,0,1280,720).data;if(!enc.stdin.write(Buffer.from(a.buffer,a.byteOffset,a.byteLength)))await once(enc.stdin,'drain');}
  console.log('Recorded '+edition);
 }
 enc.stdin.end();await done;fs.writeFileSync(path.join(out,'recording-report.json'),JSON.stringify({source:'Production main-menu renderer with exact native backdrop textures',seconds:36,fps:30,editions:['ultraSilver','silver','crimson'],skyrim_capture:false,browser_capture:false},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
