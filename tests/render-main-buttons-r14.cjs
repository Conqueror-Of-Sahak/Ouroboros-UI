/* Production compositor proof; includes actual native bitmaps and placements. */
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{spawn}=require('child_process'),{once}=require('events');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]),video=process.argv[3],recordOnly=process.argv[4]==='--record-only',segment=process.argv[5],segmentStart=Number(process.argv[6])||0,segmentCount=Number(process.argv[7])||360;
function config(file,key){return JSON.parse(fs.readFileSync(path.join(root,'PC-Preview',file),'utf8').split(key+'=')[1].trim().replace(/;$/,''));}
const spec=JSON.parse(fs.readFileSync(path.join(root,'authoring/loading_sunlight_r11.json'))),fogConfig=config('main-sunlight-config-r13.js','window.OuroborosMainSunlightConfigR13'),buttonConfig=config('main-buttons-config-r14.js','window.OuroborosMainButtonsConfigR14');
const light=require('../PC-Preview/loading-sunlight-renderer-r11.js').create(spec,createCanvas),fog=require('../PC-Preview/main-sunlight-renderer-r13.js').create(spec,fogConfig,light,createCanvas);
const renderer=require('../PC-Preview/main-buttons-renderer-r14.js').create(spec,buttonConfig,light,createCanvas);
(async()=>{
 const mist=await loadImage(path.join(root,'authoring/approved-art-source',fogConfig.fogAsset)),c=createCanvas(1280,720),ctx=c.getContext('2d');
 const surfaces=buttonConfig.buttons.map(()=>createCanvas(800,200)),images={};
 const report=recordOnly?JSON.parse(fs.readFileSync(path.join(out,'render-checks.json'))):{result:'passed',method:'Actual production Canvas/Skia renderer and native-extracted assets',browser_capture:false,skyrim_capture:false,editions:[]};
 for(const edition of ['ultraSilver','silver','crimson']){
  const background=await loadImage(path.join(out,edition+'-main-source.png')),labels=await Promise.all(buttonConfig.buttons.map(b=>loadImage(path.join(out,edition+'-'+b.key+'-label.png'))));images[edition]={background,labels};if(recordOnly)continue;
  const checks=[];
  for(const [i,b]of buttonConfig.buttons.entries()){
   const canvas=surfaces[i],x=canvas.getContext('2d');let first,min=Infinity,max=0,changes=0,glintIncrease=0,darkFrame=0,lightFrame=0;
   for(let f=0;f<360;f+=5){const ms=(f+.001)*1000/30;renderer.paintButton(x,background,labels[i],edition,i,ms);const data=x.getImageData(0,0,800,200).data;
    if(!first)first=Buffer.from(data);let sum=0,count=0;
    for(let p=0;p<data.length;p+=4){const px=(p/4)%800,py=Math.floor(p/4/800);if(py<22||py>=178||px<25||px>=775){sum+=data[p]+data[p+1]+data[p+2];count+=3;}if(Math.abs(data[p]-first[p])>8)changes++;}
    const mean=sum/count;if(mean<min){min=mean;darkFrame=f;}if(mean>max){max=mean;lightFrame=f;}
    renderer.paintButton(x,background,labels[i],edition,i,ms,800,200,{glints:false});const plain=x.getImageData(0,0,800,200).data;
    for(let p=0;p<data.length;p+=4)glintIncrease=Math.max(glintIncrease,data[p]-plain[p]);
   }
   assert(max>min*1.35&&changes>10000,'Button needs substantial moving light');assert(glintIncrease>20,'Metal rim needs visible glints');
   renderer.paintButton(x,background,labels[i],edition,i,0);const loop=Buffer.from(x.getImageData(0,0,800,200).data);renderer.paintButton(x,background,labels[i],edition,i,12000);assert(loop.equals(Buffer.from(x.getImageData(0,0,800,200).data)));
   for(const [name,f]of [['shade',darkFrame],['lit',lightFrame]]){renderer.paintButton(x,background,labels[i],edition,i,(f+.001)*1000/30);fs.writeFileSync(path.join(out,edition+'-'+b.key+'-'+name+'.png'),canvas.toBuffer('image/png'));}
   checks.push({button:b.key,minFrameMeanRGB:min,maxFrameMeanRGB:max,glintPeakIncrease:glintIncrease,changedPixels:changes,darkFrame,lightFrame,loopExact:true});
  }
  report.editions.push({edition,buttons:checks});
 }
 function scene(edition,ms,focus=-1){const {background,labels}=images[edition];fog.paint(ctx,background,mist,edition,ms);
  buttonConfig.buttons.forEach((b,i)=>{const cv=surfaces[i],active=i===focus;renderer.paintButton(cv.getContext('2d'),background,labels[i],edition,i,ms,800,200,{glow:active?.72:0});const scale=active?1.2:1;ctx.drawImage(cv,b.x+b.width*(1-scale)/2,b.y+b.height*(1-scale)/2,b.width*scale,b.height*scale);});
 }
 scene('ultraSilver',11333);fs.writeFileSync(path.join(out,'Ouroboros_Main_Menu_Buttons_R14.png'),c.toBuffer('image/png'));
 // Detail proof keeps actual relief/letter pixels; no generated replacement art.
 const proof=createCanvas(1600,1020),px=proof.getContext('2d');px.fillStyle='#080a0c';px.fillRect(0,0,1600,1020);px.drawImage(c,0,0,1280,720);px.fillStyle='#cdd3db';px.font='23px sans-serif';px.fillText('ULTRA SILVER',1305,66);px.font='15px sans-serif';px.fillStyle='#929ca6';px.fillText('Main-menu button detail',1305,94);
 for(const [i,b]of buttonConfig.buttons.entries()){const lit=await loadImage(path.join(out,'ultraSilver-'+b.key+'-lit.png'));px.drawImage(lit,1300,140+i*125,280,70);}
 px.fillStyle='#ccd4dc';px.font='20px sans-serif';px.fillText('Same carved frame • shared canopy light • independent metal glints',45,765);
 for(const [i,mode]of ['shade','lit'].entries()){const image=await loadImage(path.join(out,'ultraSilver-continue-'+mode+'.png'));px.drawImage(image,45+i*780,820,690,172.5);px.font='16px sans-serif';px.fillText(mode==='shade'?'IN SHADE':'LIGHT THROUGH LEAVES',45+i*780,805);}
 fs.writeFileSync(path.join(out,'Ouroboros_Main_Menu_Buttons_Detail_R14.png'),proof.toBuffer('image/png'));
 fs.writeFileSync(path.join(out,'render-checks.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 if(!video)return;
 const enc=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r','30','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-threads','2','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',video],{stdio:['pipe','ignore','pipe']});let errors='';enc.stderr.on('data',d=>errors+=d);const done=new Promise((r,j)=>{enc.on('error',j);enc.on('close',code=>code?j(Error(errors)):r());});
 for(const edition of ['ultraSilver','silver','crimson'].filter(e=>!segment||e===segment)){for(let f=segmentStart;f<segmentStart+segmentCount;f++){
   if(f%15===0&&global.gc)global.gc();
   scene(edition,(f+.001)*1000/30,f>=180&&f<240?1:-1);ctx.fillStyle='#cbd1d8';ctx.font='18px sans-serif';ctx.textAlign='center';ctx.fillText(({ultraSilver:'Ultra Silver',silver:'Silver',crimson:'Crimson'})[edition]+' · Lit relief buttons',760,115);ctx.font='12px sans-serif';ctx.fillStyle='#8c959e';ctx.fillText('Production renderer · not a Skyrim capture',760,140);
   // A true enlarged copy makes the light passing over small buttons visible.
   ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(508,218,650,250);ctx.fillStyle='#aeb7c2';ctx.font='13px sans-serif';ctx.fillText('BUTTON DETAIL',833,245);
   for(let i=0;i<4;i++)ctx.drawImage(surfaces[i],530+(i%2)*315,270+Math.floor(i/2)*100,286.2,71.6);
   const data=ctx.getImageData(0,0,1280,720).data;if(!enc.stdin.write(Buffer.from(data.buffer,data.byteOffset,data.byteLength)))await once(enc.stdin,'drain');
  }console.log('Recorded '+edition);}
 enc.stdin.end();await done;if(!segment)fs.writeFileSync(path.join(out,'recording-report.json'),JSON.stringify({seconds:36,fps:30,editions:['ultraSilver','silver','crimson'],source:'Production lighting and button renderer; exact native texture extraction',skyrim_capture:false,browser_capture:false,zoom_is_same_rendered_button:true},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
