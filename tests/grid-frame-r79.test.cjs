// Historical nine-slice primitive remains available to other frames.
// The active grid no longer paints it; menu-review-r79 checks that contract.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'PC-Preview/concept-inventory-r62.js'),'utf8');
const data=JSON.parse(fs.readFileSync(path.join(root,'authoring/approved-reference-chrome-r79.json'),'utf8'));
const start=source.indexOf('function approvedGeometry79('),end=source.indexOf('\nfunction approvedChrome79(',start);
function element(tag,attrs={}){return{tag,attrs,children:[],append(...nodes){this.children.push(...nodes);}};}
const c={element,APPROVED79:data};vm.createContext(c);vm.runInContext(source.slice(start,end),c);
test('retained nine-slice primitive samples contiguous patches with intact corners',()=>{
 const spec=data.components.Grid;
 for(const scale of [.5,1,1.5,2]){
  const target=spec.target.map(v=>v*scale),svg=element('svg');c.approvedGeometry79(svg,spec,target);
  const patches=svg.children.filter(n=>n.tag==='svg');assert.equal(patches.length,9);
  const [bx,by,bw,bh]=spec.bounds,[x,y,w,h]=target;
  let sourceArea=0,targetArea=0;
  for(let i=0;i<9;i++){
   const a=patches[i].attrs,s=a.viewBox.split(' ').map(Number),col=i%3,row=Math.floor(i/3);
   sourceArea+=s[2]*s[3];targetArea+=a.width*a.height;
   assert.ok(s[0]>=bx&&s[1]>=by&&s[0]+s[2]<=bx+bw+.001&&s[1]+s[3]<=by+bh+.001);
   assert.ok(a.x>=x&&a.y>=y&&a.x+a.width<=x+w+.001&&a.y+a.height<=y+h+.001);
   if(col!==1&&row!==1)assert.ok(Math.abs(a.width/s[2]-a.height/s[3])<1e-9,'corner aspect changed');
   if(col<2)assert.ok(Math.abs(a.x+a.width-patches[i+1].attrs.x)<1e-9,'horizontal gap');
   if(row<2)assert.ok(Math.abs(a.y+a.height-patches[i+3].attrs.y)<1e-9,'vertical gap');
   assert.match(patches[i].children[0].attrs.mask,/^url\(#approved79-/);
  }
  assert.ok(Math.abs(sourceArea-bw*bh)<1e-6);assert.ok(Math.abs(targetArea-w*h)<1e-6);
  const mask=svg.children[0].children[0];
  assert.equal(mask.children.length,spec.keep.length+spec.holes.length);
  assert.equal(mask.children.at(-1).attrs.fill,'black','live grid aperture must remain empty');
 }
});
