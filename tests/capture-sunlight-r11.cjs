/* Record the actual production Canvas lighting renderer, without a mock effect.
   This records the real backdrop and indicator renderers; not a browser or Skyrim recording. */
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..');
const spec=JSON.parse(fs.readFileSync(path.join(root,'authoring/loading_sunlight_r11.json')));
const renderer=require('../PC-Preview/loading-sunlight-renderer-r11.js').create(spec,createCanvas);
const output=path.resolve(process.argv[2]),qa=path.resolve(process.argv[3]);
(async()=>{
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.mkdirSync(qa,{recursive:true});
 const encoder=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r','30','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',output],{stdio:['pipe','ignore','pipe']});
 let stderr='';encoder.stderr.on('data',b=>stderr+=b.toString());
 const done=new Promise((resolve,reject)=>{encoder.on('error',reject);encoder.on('close',code=>code===0?resolve():reject(Error(stderr)))});
 const canvas=createCanvas(1280,720),ctx=canvas.getContext('2d');
 const names={ultraSilver:'ouroboros_loading_main_ultra-silver_r7.png',silver:'ouroboros_loading_main_nologo_r7.png',crimson:'ouroboros_loading_main_crimson_r7.png'};
 const indicator={hand:await loadImage(path.join(root,'authoring/approved-art-source/ouroboros_loading_hand_v048.png')),water:await loadImage(path.join(root,'authoring/approved-art-source/ouroboros_loading_water_v048.png'))};
 const report={source:'Production R11 canopy + real loading indicator layers rendered with Skia',browserCapture:false,skyrimCapture:false,width:1280,height:720,fps:30,seconds:36,animationSpeed:1,segments:[]};
 let index=0;
 for(const [edition,file]of Object.entries(names)){
  const image=await loadImage(path.join(root,'authoring/approved-art-source',file));
  for(let frame=0;frame<360;frame++){
   renderer.paint(ctx,image,edition,(frame+.001)*1000/30);renderer.paintIndicator(ctx,indicator,(frame+.001)*1000/30);
   if(frame===0||frame===359)fs.writeFileSync(path.join(qa,edition+'-'+frame+'.png'),canvas.toBuffer('image/png'));
   const pixels=ctx.getImageData(0,0,1280,720).data;
   if(!encoder.stdin.write(Buffer.from(pixels.buffer,pixels.byteOffset,pixels.byteLength)))await once(encoder.stdin,'drain');
  }
  report.segments.push({edition,start:index*12,end:++index*12});console.log('Recorded '+edition);
 }
 encoder.stdin.end();await done;fs.writeFileSync(path.join(qa,'recording-report.json'),JSON.stringify(report,null,2)+'\n');console.log(output);
})().catch(e=>{console.error(e);process.exitCode=1});
