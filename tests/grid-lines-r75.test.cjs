const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
// R84: the user asked for textured cells (style reference 6831.jpg) without changing cell size or layout.
// Each of the 153 cells is now one whole grid-cell.png tile instead of a vector square with two bevel paths.
test('approved 9 by 17 grid draws one whole square texture tile per cell at the unchanged cell geometry',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../PC-Preview/concept-inventory-r62.js'),'utf8');
 const fn=source.slice(source.indexOf('function gridLines75('),source.indexOf('function lockedCell79('));
 const element=(tag,attrs)=>({tag,attrs,dataset:{},style:{},children:[],setAttribute(k,v){this.attrs[k]=v},replaceChildren(){this.children=[]},append(...x){this.children.push(...x)}});
 const host={node:null,style:{},querySelector(){return this.node},prepend(n){this.node=n}};
 const c={element,write:(n,p,v)=>n.style[p]=v};vm.runInNewContext(fn+';this.draw=gridLines75',c);
 c.draw(host,297,561,33,153);const svg=host.node;
 assert.equal(host.style['background-image'],'none');assert.equal(svg.children.length,153);
 const tiles=svg.children.filter(n=>n.tag==='image');assert.equal(tiles.length,153);
 for(let i=0;i<153;i++){const r=tiles[i].attrs;assert.equal(r.x,i%9*33);assert.equal(r.y,Math.floor(i/9)*33);assert.equal(r.width,33);assert.equal(r.height,33);assert.match(r.href,/\/r84\/grid-cell\.png$/);}
 const tile=path.join(__dirname,'../PC-Preview',tiles[0].attrs.href);assert(fs.existsSync(tile),'grid tile exists at the path the preview requests');
 c.draw(host,297,561,33,153);assert.equal(host.node,svg);assert.equal(svg.children.length,153);
 c.draw(host,198,99,33,18);assert.equal(svg.children.filter(n=>n.tag==='image').length,18);
});
