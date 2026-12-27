const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const renderer=require('../PC-Preview/dynamic-sunlight-renderer-r10.js');
const spec=JSON.parse(fs.readFileSync(path.join(__dirname,'../authoring/dynamic_sunlight_r10.json')));
const render=renderer.create(spec);
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]||path.join(root,'docs/qa-sunlight-r10'));
const assets={silver:'ouroboros_loading_main_nologo_r7.png',crimson:'ouroboros_loading_main_crimson_r7.png',ultraSilver:'ouroboros_loading_main_ultra-silver_r7.png'};
(async()=>{
 fs.mkdirSync(out,{recursive:true});const report={renderer:'Production Canvas renderer in Skia; not a browser or Skyrim capture',checks:[]};
 for(const [edition,file]of Object.entries(assets)){
  const image=await loadImage(path.join(root,'authoring/approved-art-source',file));
  const canvas=createCanvas(1280,720),ctx=canvas.getContext('2d');const frames=[];
  for(const time of [0,5000,10000,15000,20000,30000,40000]){
   render.paint(ctx,image,edition,time);const bytes=ctx.getImageData(0,0,1280,720).data;frames.push(Buffer.from(bytes));
   if(time<40000)fs.writeFileSync(path.join(out,edition+'-'+time+'.png'),canvas.toBuffer('image/png'));
  }
  assert(frames[0].equals(frames.at(-1)),'Loop wrap must be pixel-identical');
  assert(!frames[0].equals(frames[2]),'Sunlight must change actual rendered pixels');
  let metalChanges=0,centreChanges=0,centreMax=0,centreSum=0,count=0;
  for(let y=0;y<720;y++)for(let x=0;x<1280;x++){
   const i=(y*1280+x)*4;const delta=Math.max(...[0,1,2].map(c=>Math.abs(frames[0][i+c]-frames[2][i+c])));
   const metal=x<40||x>=1240||y<40||y>=680;
   if(delta>2){if(metal)metalChanges++;else centreChanges++;}
   if(!metal){const l=(frames[2][i]+frames[2][i+1]+frames[2][i+2])/3;centreMax=Math.max(centreMax,l);centreSum+=l;count++;}
  }
  assert(metalChanges>500,'Metal must receive moving light');assert(centreChanges>100,'Leather spill must visibly move');
  assert(centreSum/count<16,'Centre must remain dark');
  assert.equal(spec.materials[edition].metal.sun,1,'Sunlight must not be globally dimmed');
  report.checks.push({edition,metalChangedPixels:metalChanges,centreChangedPixels:centreChanges,centreMeanRGB:centreSum/count,centreMaximumRGB:centreMax,seamlessLoop:true});
 }
 const image=await loadImage(path.join(root,'authoring/approved-art-source',assets.ultraSilver));
 const canvas=createCanvas(3840,2160),ctx=canvas.getContext('2d');render.paint(ctx,image,'ultraSilver',10000,3840,2160);
 fs.writeFileSync(path.join(out,'ultraSilver-4k-render.png'),canvas.toBuffer('image/png'));
 report.render4k={width:3840,height:2160,sourceWidth:image.width,sourceHeight:image.height,native4kTexture:false};
 fs.writeFileSync(path.join(out,'render-checks.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
