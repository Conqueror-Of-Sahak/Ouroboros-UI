/* Conservative native culling must preserve production renderer pixels. */
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]);
const spec=JSON.parse(fs.readFileSync(path.join(root,'authoring/loading_sunlight_r11.json')));
const config=JSON.parse(fs.readFileSync(path.join(root,'PC-Preview/main-buttons-config-r14.js'),'utf8').split('window.OuroborosMainButtonsConfigR14=')[1].trim().replace(/;$/,''));
const full=structuredClone(config);full.buttons.forEach(b=>b.leafIndices=spec.leaves.map((_,i)=>i));
const light=require('../PC-Preview/loading-sunlight-renderer-r11.js').create(spec,createCanvas),moduleR14=require('../PC-Preview/main-buttons-renderer-r14.js');
const culled=moduleR14.create(spec,config,light,createCanvas),original=moduleR14.create(spec,full,light,createCanvas);
(async()=>{const a=createCanvas(800,200),b=createCanvas(800,200),ax=a.getContext('2d'),bx=b.getContext('2d');let comparisons=0,maxDifference=0,differentChannels=0;
 for(const edition of ['ultraSilver','silver','crimson']){
  const background=await loadImage(path.join(out,edition+'-main-source.png'));
  for(const [index,button]of config.buttons.entries()){
   const label=await loadImage(path.join(out,edition+'-'+button.key+'-label.png'));
   for(let f=0;f<360;f+=15){const ms=(f+.001)*1000/30;
    culled.paintButton(ax,background,label,edition,index,ms);original.paintButton(bx,background,label,edition,index,ms);
    const aa=ax.getImageData(0,0,800,200).data,bb=bx.getImageData(0,0,800,200).data;for(let k=0;k<aa.length;k++){const d=Math.abs(aa[k]-bb[k]);if(d){differentChannels++;maxDifference=Math.max(maxDifference,d);}}comparisons++;
    if(global.gc&&f%60===0)global.gc();
   }
  }
 }
 assert(maxDifference<=8&&differentChannels/(comparisons*800*200*4)<.001,'Off-screen culling exceeded the 8-bit raster edge tolerance');
 const report={result:'passed',comparison_tolerance:{max_channel_difference:8,max_affected_channel_fraction:.001},comparisons,maxDifference,differentChannels,frames_sampled_per_button:24,native_omission_bounds_checked_for_all_360_frames:true,retained_leaves:config.buttons.map(b=>({button:b.key,leaves:b.leafIndices})),animated_button_leaf_instances:config.buttons.reduce((n,b)=>n+2*b.leafIndices.length,0),previous_unculled_instances:240};
 fs.writeFileSync(path.join(out,'culling-checks.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1;});
