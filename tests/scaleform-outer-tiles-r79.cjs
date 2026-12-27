// Execute the production AS2 geometry and renderer with only type annotations
// removed, then compare its crops to the independently maintained preview.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const helper=read('authoring/theme/OuroborosOuterFrame79.as'),renderer=read('authoring/theme/OuroborosNordicFrame71.as');
const untype=s=>s.replace(/:(?:Array|Number|String|MovieClip|Void|Boolean|Object)\b/g,'');
function method(source,name){
 const start=source.indexOf('static function '+name+'(');assert(start>=0,name);
 let open=source.indexOf('{',start),depth=1,end=open+1;
 for(;depth;end++){if(source[end]==='{')depth++;if(source[end]==='}')depth--;}
 return untype(source.slice(start,end).replace('static function','function'));
}
const as={Math,isFinite};vm.createContext(as);
let transpiled=helper.replace(/class OuroborosOuterFrame79\s*\{/,'').replace(/}\s*$/,'').replace(/static var /g,'var ').replace(/static function /g,'function ');
vm.runInContext(untype(transpiled),as);
as.OuroborosOuterFrame79={pieces:as.pieces,transform:as.transform,seal:as.seal};
as.OuroborosConceptArt62={passive(mc){assert(mc);}};
vm.runInContext(method(renderer,'box')+'\n'+method(renderer,'layout'),as);
const preview={window:{},document:{documentElement:{dataset:{}}}};vm.createContext(preview);
vm.runInContext(read('PC-Preview/nordic-frame-r71.js'),preview);
const api=preview.window.OuroborosNordicFrame71,keys=['inventory','magic','journal','stats','system','mcm','container','inspect'];
const tiles=['T','B','L','R','TL','TR','BL','BR'];
const logical=[[1392,116],[1392,116],[116,659],[116,659],[116,116],[116,116],[116,116],[116,116]];
const spec=JSON.parse(read('authoring/outer-frame-r79.json'));
assert.deepEqual(Array.from(as.RepeatX),[spec.railRepeats.T[0],spec.railRepeats.B[0]]);
assert.equal(as.Period,spec.railRepeats.periodSourcePixels);assert.equal(as.BlockPeriods,spec.railRepeats.periodsPerBlock);
assert.deepEqual(JSON.parse(JSON.stringify(as.Source)),spec.sourceRectangles);
function close(a,b,label){assert(Number.isFinite(a)&&Math.abs(a-b)<1e-7,label+': '+a+' != '+b);}
class Clip{
 constructor(name){this.name=name;this.children=[];this.points=[];}
 createEmptyMovieClip(name,depth){const c=new Clip(name);c.depth=depth;this.children.push(c);this[name]=c;return c;}
 attachMovie(linkage,name,depth){const c=this.createEmptyMovieClip(name,depth);c.linkage=linkage;return c;}
 removeMovieClip(){this.removed=true;}
 beginFill(){}endFill(){}moveTo(x,y){this.points.push([x,y]);}lineTo(x,y){this.points.push([x,y]);}
 setMask(mask){this.mask=mask;}
}
const inventoryRect=JSON.parse(read('authoring/approved-inventory-layout-r79.json')).rects.outerFrame;
const fixtures=keys.map(key=>({key,rect:key==='inventory'?inventoryRect:Array.from(api.data.frames[key].rect)}));
fixtures.push({key:'legacyInventory',rect:Array.from(api.data.frames.inventory.rect)});
fixtures.push(...[[0,0,90,38],[12,20,691,278],[-2,10,1536,864],[0,0,2560,1440],[0,0,400,400]].map((rect,i)=>({key:'edge'+i,rect})));
let maximumPieces=0,maximumRealAspectError=0,verticalTailCount=0,wholeLoops=0,total=0;
const perMenu={};
for(const f of fixtures){
 const actual=as.pieces(...f.rect),expected=api.pieces(f.rect,32,1,true,false);
 assert.equal(actual.length,expected.length,f.key+' piece count');
 const mc=new Clip('frame'),lib=mc.createEmptyMovieClip('Metal77',12);lib.__ready77=true;
 mc.__geometry77={x:f.rect[0],y:f.rect[1],w:f.rect[2],h:f.rect[3],style:'Outer'};as.layout(mc);
 assert.equal(lib.__pieces77.length,actual.length);assert.equal(mc.__ready77,true);
 let aspectError=0;
 for(let i=0;i<actual.length;i++){
  const [index,source,dest]=actual[i],e=expected[i],group=lib.__pieces77[i],art=group.Art,mask=group.Crop,full=spec.sourceRectangles[index];
  assert.equal(tiles[index],e.tile,f.key+' tile');
  for(let j=0;j<4;j++){close(source[j],e.source[j],f.key+' source');close(dest[j],e.rect[j],f.key+' destination');}
  assert.equal(art.linkage,'Outer'+index);assert.equal(art.mask,mask);
  close(group._x,dest[0],'group x');close(group._y,dest[1],'group y');
  assert.deepEqual(mask.points,[[0,0],[dest[2],0],[dest[2],dest[3]],[0,dest[3]],[0,0]]);
  // A crop's first and last source pixels must map precisely onto its mask.
  const mapX=v=>art._x+(v-full[0])*logical[index][0]/full[2]*art._xscale/100;
  const mapY=v=>art._y+(v-full[1])*logical[index][1]/full[3]*art._yscale/100;
  close(mapX(source[0]),0,'crop left');close(mapY(source[1]),0,'crop top');
  close(mapX(source[0]+source[2]),dest[2],'crop right');close(mapY(source[1]+source[3]),dest[3],'crop bottom');
  const error=Math.abs((dest[2]/source[2])/(dest[3]/source[3])-1);aspectError=Math.max(aspectError,error);
  if(index>=2)close(error,0,'isotropic sides/corners');
  if(index<2&&source[0]===as.RepeatX[index]){assert.equal(source[2]%154,0,'whole braid loops');wholeLoops++;}
  if(index===2||index===3){if(source[3]<664)verticalTailCount++;}
 }
 // A layout change must remove old wrappers, including their art and masks.
 const old=Array.from(lib.__pieces77);as.layout(mc);assert(old.every(p=>p.removed));
 if(keys.includes(f.key)){assert(aspectError<.02);assert(actual.length<=64);maximumRealAspectError=Math.max(maximumRealAspectError,aspectError);perMenu[f.key]={pieces:actual.length,maximumAspectError:aspectError};}
 maximumPieces=Math.max(maximumPieces,actual.length);total+=actual.length;
}
assert.equal(as.pieces(0,0,0,0).length,0);assert.equal(as.pieces(NaN,0,1,1).length,0);
assert(verticalTailCount>0&&wholeLoops>0);
assert(renderer.includes('if(mc.__stamp77==stamp)return;'),'retain geometry caching');
const report={passed:true,proportionalRails:true,actualAS2FunctionsExecuted:true,previewPieceStreamsMatch:true,maskCropTransformsMatch:true,wholeBraidPeriods:true,geometryFixtures:fixtures.length,comparedPieces:total,maximumPieces,maximumRealMenuAspectError:maximumRealAspectError,verticalTailCropsChecked:verticalTailCount,perMenu,helperSha256:crypto.createHash('sha256').update(helper).digest('hex'),rendererSha256:crypto.createHash('sha256').update(renderer).digest('hex')};
console.log(JSON.stringify(report));
