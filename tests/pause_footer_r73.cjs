/* Execute the production footer / route closures against display-list and DOM
 * state doubles. This checks containment and route cleanup, not rendering. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
function method(file,name){
 const src=read('authoring/theme/'+file+'.as'),m=new RegExp('function '+name+'\\(([^]*?)\\)\\s*(?::\\w+)?\\s*\\{').exec(src);assert(m);
 let begin=m.index+m[0].length,at=begin,depth=1,quote='',comment='';
 for(;at<src.length&&depth;at++){const c=src[at],n=src[at+1];if(comment==='line'){if(c==='\n')comment='';continue;}if(comment==='block'){if(c==='*'&&n==='/'){comment='';at++;}continue;}if(quote){if(c==='\\'){at++;continue;}if(c===quote)quote='';continue;}if(c==='/'&&n==='/'){comment='line';at++;continue;}if(c==='/'&&n==='*'){comment='block';at++;continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='{')depth++;else if(c==='}')depth--;}
 const strip=s=>s.replace(/:(?:Number|String|Boolean|Object|Array|MovieClip|TextField|Void)\b/g,'');
 return new Function(strip(m[1]),'with(this){'+strip(src.slice(begin,at-1))+'}');
}
const fit=method('OuroborosConceptWorld62','journalFooter'),S=720/941;
for(const [width,height,xMin,yMin]of [[298,38,0,0],[920,64,-21,-3],[400,90,8,4]]){
 const target={x:580*S,y:852*S,w:520*S,h:39*S};
 const callback=()=>42,bottom={_parent:{},_xscale:135,_yscale:135,onPress:callback,getBounds(){return{xMin,yMin,xMax:xMin+width,yMax:yMin+height};}};
 const o={clip:()=>true,retire:n=>{n.retired=true;},rect:()=>target};fit.call(o,bottom);
 const scale=bottom._xscale/100,actual={x:bottom._x+xMin*scale,y:bottom._y+yMin*scale,w:width*scale,h:height*scale};
 assert(actual.x>=target.x-.001&&actual.y>=target.y-.001&&actual.x+actual.w<=target.x+target.w+.001&&actual.y+actual.h<=target.y+target.h+.001,'entire localized native footer fits');
 assert.equal(bottom._xscale,bottom._yscale);assert.equal(bottom.onPress,callback);assert(bottom.retired);
 const before=JSON.stringify(actual);fit.call(o,bottom);assert.equal(JSON.stringify({x:bottom._x+xMin*scale,y:bottom._y+yMin*scale,w:width*scale,h:height*scale}),before,'repeated layout remains stable');
}
const system=read('PC-Preview/concept-system-r62.js'),install=system.slice(system.indexOf('function installPause(){'),system.indexOf('function sidebarRows('));
const nodes=Object.fromEntries(['scene-pause','conceptSystemShell62','conceptSystemWorld62','conceptSystemScroll63'].map(id=>[id,{dataset:{concept62System:'system'},style:{display:'block'}}]));
const env={$:id=>nodes[id],pauseMode:()=>null,set:(n,k,v)=>{if(n)n.style[k]=v;}};
new Function('with(this){return '+install+'}').call(env)();
assert.equal(nodes['scene-pause'].dataset.concept62System,undefined);for(const id of ['conceptSystemShell62','conceptSystemWorld62','conceptSystemScroll63'])assert.equal(nodes[id].style.display,'none',id+' deactivated immediately');
const world=read('PC-Preview/concept-world-r62.js'),start=world.indexOf(" const foot=q('.pause-foot',shell);",world.indexOf('function journal(){')),end=world.indexOf(" nav('06_Journal'",start);assert(start>0&&end>start);
const make=()=>({style:{position:'absolute',background:'green',transform:'translateY(12px)'},dataset:{}}),shell=make(),foot=make(),line=make(),level=make(),buttons=[make(),make()],keys=[make(),make()];
keys[0].dataset.gamepad='A';keys[1].dataset.gamepad='B';line.style['flex-direction']='column';
const previewEnv={shell,C:1280/1672,q:(selector,owner)=>selector==='.pause-foot'?foot:selector===':scope>.keyline'?line:selector==='.pause-level'?level:null,qa:(selector,owner)=>selector==='button'?buttons:selector==='.key'?[keys[buttons.indexOf(owner)]]:[],box:(node,r)=>{node.rect=r;},set:(node,k,v)=>{if(node)node.style[k]=v;},clean:()=>{},type:()=>{}};
new Function('with(this){'+world.slice(start,end)+'}').call(previewEnv);
assert.deepEqual(foot.rect,[493,764,520,39]);assert.equal(line.style['flex-direction'],'row');assert.equal(line.style['flex-wrap'],'nowrap');assert.equal(line.style.position,'relative');assert.equal(line.style.inset,'auto');
for(const b of buttons){assert.equal(b.style.display,'inline-flex');assert.equal(b.style.width,'auto');assert.equal(b.style.background,'none');assert.equal(b.style.transform,'none');assert.equal(b.style['white-space'],'nowrap');}
for(const key of keys)assert.equal(key.style.background,'none');assert.equal(level.style.display,'none');
const shellRect=[87,88,1496,818],f=foot.rect;assert(shellRect[1]+f[1]+f[3]<912,'Journal footer remains above the lower silver rail');
console.log(JSON.stringify({status:'passed',nativeFooterShapes:3,preview:'Journal horizontal footer and immediate System teardown',scope:'production methods under state doubles; no browser or Scaleform render'}));
