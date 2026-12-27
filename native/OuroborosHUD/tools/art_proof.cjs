const fs=require('fs'),path=require('path'),vm=require('vm');
const lib=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,loadImage,Path2D}=require(lib+'/\x40napi-rs/canvas');
const web=require('../tests/web-path.cjs');
const out=path.resolve(__dirname,'../../../checks0412');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const names=['potion-health.png','potion-stamina.png','potion-magicka.png','potion-socket.png','compass-ring.png','clock-day.png','hud-frame.png','avatar.png'];
 const sources=new Map(await Promise.all(names.map(async n=>[n,await loadImage(path.join(web,'assets',n))])));
 const context={document:{createElement:()=>createCanvas(1,1)},console,innerWidth:1920,innerHeight:1080,Uint8ClampedArray,
 Image:class{constructor(){const c=createCanvas(1,1);Object.defineProperty(c,'src',{set(value){const image=sources.get(path.basename(value));if(!image){c.onerror();return;}c.width=image.width;c.height=image.height;c.naturalWidth=image.width;c.naturalHeight=image.height;c.getContext('2d').drawImage(image,0,0);c.onload();}});return c;}}};context.window=context;vm.createContext(context);
 vm.runInContext(fs.readFileSync(path.join(web,'art-cache.js'),'utf8'),context);
 const cached=new Map();
 for(const [name,w,h,variant] of [
  ['potion-health.png',31,46.5,'empty'],['potion-health.png',31,46.5,'bottle:0'],
  ['potion-stamina.png',31,46.5,'empty'],['potion-stamina.png',31,46.5,'bottle:0'],
  ['potion-magicka.png',31,46.5,'empty'],['potion-magicka.png',31,46.5,'bottle:0'],
  ['potion-health.png',31,46.5,'bottle:55'],['potion-health.png',31,46.5,'bottle:275'],['potion-health.png',31,46.5,'bottle:150'],
  ['potion-socket.png',72.5,72.5,'plain'],['compass-ring.png',230,230,'plain']]){
   const e={};context.OuroborosArt.register(e,name,w,h,variant);cached.set(name+variant,e);
 }
 await new Promise(resolve=>context.OuroborosArt.prepare(resolve));
 for(const [key,e] of cached){if(!e.src)throw Error('Cache missing '+key);cached.set(key,await loadImage(e.src));}
 const core=require(web+'/hud-core.js');
 const canvas=createCanvas(1500,760),g=canvas.getContext('2d');g.fillStyle='#172025';g.fillRect(0,0,1500,760);
 g.fillStyle='#abbfc7';g.font='22px Georgia';g.fillText('Layout verification — simulated state, not an in-game capture',35,35);
 function wheel(cx,cy,scale,step){
  g.save();g.translate(cx,cy);g.scale(scale,scale);
  // Static native annulus + Prisma rims, same original image and aperture.
  g.save();g.beginPath();g.arc(0,0,455,0,Math.PI*2);g.arc(0,0,204,0,Math.PI*2,true);g.clip();g.drawImage(cached.get('compass-ring.pngplain'),-460,-460,920,920);g.fillStyle='rgba(2,6,9,.32)';g.fillRect(-443,-443,886,886);g.restore();
  g.save();g.beginPath();g.arc(0,0,210,0,Math.PI*2);g.clip();g.drawImage(sources.get('clock-day.png'),-210,-210,420,420);g.fillStyle='rgba(5,12,20,.4)';g.fillRect(-210,35,420,175);g.restore();
  g.fillStyle='#e2e6df';g.textAlign='center';g.font='26px Georgia';g.fillText('DAY',0,90);g.font='58px Georgia';g.fillText('12:40',0,156);
  ['N','E','S','W'].forEach((text,i)=>{const a=i*Math.PI/2;g.font='48px Georgia';g.fillStyle='#c5d1d3';g.fillText(text,268*Math.sin(a),-268*Math.cos(a)+18);});
  for(let i=0;i<6;i++){
   const a=(i-step)*Math.PI/3,x=560*Math.sin(a),y=-560*Math.cos(a);
   g.save();g.translate(x,y);g.rotate(a);g.drawImage(cached.get('potion-socket.pngplain'),-145,-123,290,290);g.restore();
   if(i===((step%6)+6)%6){g.strokeStyle='#a8d9e5';g.lineWidth=5;g.beginPath();g.arc(x,y,104,0,2*Math.PI);g.stroke();}
   const name=['potion-health.png','potion-stamina.png','potion-magicka.png','potion-health.png','potion-health.png','potion-health.png'][i];
   const v=[0,0,0,55,275,150][i],full=cached.get(name+'bottle:'+v),empty=cached.get(name+'empty');
   g.drawImage(empty,x-62,y-96,124,186);
   const fill=[2/3,1,1,2/5,1/4,0][i],reveal=186*core.potionReveal(fill)/100;
   g.save();g.beginPath();g.rect(x-62,y+90-reveal,124,reveal);g.clip();g.drawImage(full,x-62,y-96,124,186);g.restore();
   g.save();g.beginPath();g.rect(x-62,y-96,124,101.12);g.clip();g.drawImage(full,x-62,y-96,124,186);g.restore();
   g.fillStyle='#0d1419';g.strokeStyle='#849499';g.lineWidth=3;g.beginPath();g.roundRect(x-56,y+71,112,65,9);g.fill();g.stroke();
   g.fillStyle='#f2eee2';g.font='bold 66px Georgia';g.fillText([2,3,3,2,1,0][i],x,y+125);
  }
  g.restore();
 }
 wheel(350,390,.47,0);wheel(920,285,.228571429,1);
 g.textAlign='left';g.font='19px Georgia';g.fillStyle='#b1c5cc';g.fillText('Enlarged alignment check',165,740);g.fillText('Default on-screen size',810,470);
 g.save();g.translate(1050,550);g.scale(1.05,1.05);g.fillStyle='#071116';g.beginPath();g.arc(66,66,64,0,Math.PI*2);g.fill();g.fillStyle='#78b4d1';g.fill(new Path2D(core.shoutSector(.65)));g.strokeStyle='#73878d';g.lineWidth=3;g.beginPath();g.arc(66,66,65,0,Math.PI*2);g.stroke();g.restore();
 g.fillStyle='#b1c5cc';g.font='18px Georgia';g.fillText('Radial shout cooldown',995,725);
 ['Gold (27)','Spell Tome: Flames','Gold (19)','Spell Tome: Healing'].forEach((text,i)=>{const y=160+i*46;const grad=g.createLinearGradient(1140,y,1465,y);grad.addColorStop(0,'rgba(9,15,20,0)');grad.addColorStop(.25,'rgba(12,19,24,.84)');grad.addColorStop(1,'rgba(12,19,24,.92)');g.fillStyle=grad;g.fillRect(1140,y,325,38);g.fillStyle='#727f83';g.fillRect(1463,y,2,38);g.textAlign='right';g.fillStyle='#cad3d3';g.font='17px Georgia';g.fillText(text,1414,y+25);g.fillStyle='#567884';g.save();g.translate(1464,y);g.rotate(Math.PI/4);g.fillRect(-3,-3,6,6);g.restore();});
 fs.writeFileSync(path.join(out,'layout-proof.png'),canvas.toBuffer('image/png'));
 console.log('Production bitmap cache and calibrated layout proof rendered.');
})();
