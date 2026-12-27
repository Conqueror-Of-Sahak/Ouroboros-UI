const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]||path.join(root,'docs/qa-sunlight-r11'));
const spec=JSON.parse(fs.readFileSync(path.join(root,'authoring/loading_sunlight_r11.json')));
const renderer=require('../PC-Preview/loading-sunlight-renderer-r11.js').create(spec,createCanvas);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const images={hand:await loadImage(path.join(root,'authoring/approved-art-source/ouroboros_loading_hand_v048.png')),water:await loadImage(path.join(root,'authoring/approved-art-source/ouroboros_loading_water_v048.png'))};
 const files={silver:'nologo',crimson:'crimson',ultraSilver:'ultra-silver'},report={result:'passed',renderer:'Production Canvas/Skia; not a browser or Skyrim capture',checks:[]};
 const canvas=createCanvas(1280,720),ctx=canvas.getContext('2d');
 for(const [edition,file]of Object.entries(files)){
  const image=await loadImage(path.join(root,`authoring/approved-art-source/ouroboros_loading_main_${file}_r7.png`));
  const frames=[];
  for(const t of [0,1500,3000,4500,6000,9000,12000]){
   renderer.paint(ctx,image,edition,t);renderer.paintIndicator(ctx,images,t);
   frames.push(Buffer.from(ctx.getImageData(0,0,1280,720).data));
   if(t<12000)fs.writeFileSync(path.join(out,edition+'-'+t+'.png'),canvas.toBuffer('image/png'));
  }
  assert(frames[0].equals(frames.at(-1)),'Complete backdrop and indicator loop must wrap exactly');
  let changed=0,centreSum=0,count=0;
  for(let y=40;y<680;y++)for(let x=40;x<1240;x++){
   const i=(y*1280+x)*4;centreSum+=(frames[0][i]+frames[0][i+1]+frames[0][i+2])/3;count++;
   if(Math.max(...[0,1,2].map(c=>Math.abs(frames[0][i+c]-frames[1][i+c])))>5)changed++;
  }
  assert(changed>1000,'Visible movement must occur within 1.5 seconds');assert(centreSum/count<18,'Shade must remain dark');
  const quiet=structuredClone(spec);quiet.glints=[];const noGlints=require('../PC-Preview/loading-sunlight-renderer-r11.js').create(quiet,createCanvas);
  let peakGlintDelta=0,peakGlintPixels=0,peakTime=0;
  for(let frame=0;frame<360;frame+=6){
   const t=frame*1000/30;renderer.paint(ctx,image,edition,t);const a=ctx.getImageData(0,0,1280,720).data;
   noGlints.paint(ctx,image,edition,t);const b=ctx.getImageData(0,0,1280,720).data;let pixels=0,max=0;
   for(let i=0;i<a.length;i+=4){const d=Math.max(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2]);if(d>45)pixels++;max=Math.max(max,d);}
   if(pixels>peakGlintPixels){peakGlintPixels=pixels;peakTime=t;}peakGlintDelta=Math.max(peakGlintDelta,max);
  }
  assert(peakGlintDelta>=100&&peakGlintPixels>=15,'Specular glints must have a measurable bright core');
  renderer.paint(ctx,image,edition,peakTime);renderer.paintIndicator(ctx,images,peakTime);
  fs.writeFileSync(path.join(out,edition+'-glints.png'),canvas.toBuffer('image/png'));
  report.checks.push({edition,changedPixelsWithin1500ms:changed,centreMeanRGB:centreSum/count,peakGlintDelta,peakGlintPixels,peakGlintTimeMs:peakTime,seamlessLoop:true});
 }
 const gains=spec.indicatorDepths.map(depth=>{const values=Array.from({length:360},(_,f)=>renderer.indicatorGains(f*1000/30+.001)[depth]);return {depth,min:Math.min(...values),max:Math.max(...values)};});
 for(const g of gains)assert(g.max-g.min>(g.depth===2?.4:.8),'Indicator and mist must receive varying direct sunlight');
 const unlit=structuredClone(spec),raw=Buffer.from(unlit.statesFloat32LE,'base64');
 const originalGains={2:1,3:1,4:1.55,5:1.55,7:2,8:2,10:1.55,11:1.55,12:1.55};
 for(let f=0;f<360;f++)spec.indicatorDepths.forEach((depth,j)=>raw.writeFloatLE(originalGains[depth],4*(f*spec.stride+spec.indicatorOffset+j)));
 unlit.statesFloat32LE=raw.toString('base64');unlit.fogScatterStrength=0;const oldIndicator=require('../PC-Preview/loading-sunlight-renderer-r11.js').create(unlit,createCanvas);
 let fogBrightPixels=0,fogPeakDelta=0,indicatorPeakTime=0;
 for(let f=0;f<360;f+=6){
  const t=(f+.001)*1000/30;ctx.clearRect(0,0,1280,720);renderer.paintIndicator(ctx,images,t);const lit=ctx.getImageData(0,0,1280,720).data;
  ctx.clearRect(0,0,1280,720);oldIndicator.paintIndicator(ctx,images,t);const unlit=ctx.getImageData(0,0,1280,720).data;let count=0,max=0;
  for(let y=600;y<626;y++)for(let x=1130;x<1210;x++){
   if(x>=1157&&x<=1182)continue;const i=(y*1280+x)*4;
   const d=Math.max(lit[i]-unlit[i],lit[i+1]-unlit[i+1],lit[i+2]-unlit[i+2])*(lit[i+3]/255);
   if(d>8)count++;max=Math.max(max,d);
  }
  if(count>fogBrightPixels){fogBrightPixels=count;indicatorPeakTime=t;}fogPeakDelta=Math.max(fogPeakDelta,max);
 }
 assert(fogBrightPixels>10&&fogPeakDelta>10,'Light must visibly brighten the actual rising fog pixels');
 report.fogPixelComparison={against:'Original unlit indicator at identical animation phase',brightPixels:fogBrightPixels,peakDelta:fogPeakDelta,timeMs:indicatorPeakTime};
 report.indicatorGains=gains;report.durationSeconds=12;report.canopyLayerCount=2;
 fs.writeFileSync(path.join(out,'render-checks.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
