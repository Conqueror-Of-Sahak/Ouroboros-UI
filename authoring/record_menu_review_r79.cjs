// Static SVG recorder for shipping painters. No browser or game is launched.
const fs=require('fs'),vm=require('vm'),path=require('path');const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),L=JSON.parse(read('authoring/approved-inventory-layout-r79.json')),shared=JSON.parse(read('authoring/shared-menu-layout-r79.json'));
function fn(s,name){const a=s.indexOf('function '+name+'(');if(a<0)throw Error(name);let e=s.indexOf('{',a)+1,d=1;while(d){d+=(s[e]==='{')-(s[e]==='}');e++;}return s.slice(a,e);}
class E{constructor(tag='g'){this.tag=tag;this.attrs={};this.children=[];this.dataset={};this.style={};}setAttribute(k,v){this.attrs[k]=String(v)}append(...n){this.children.push(...n)}prepend(...n){this.children.unshift(...n)}replaceChildren(...n){this.children=n}querySelector(){return null}querySelectorAll(){return []}}
const document={createElementNS:(_,t)=>new E(t),createElement:t=>new E(t),documentElement:{dataset:{}}},window={};const c={document,window,L,APPROVED79:JSON.parse(read('authoring/approved-reference-chrome-r79.json')),NS:'svg',element:(t,a={})=>{const n=new E(t);Object.assign(n.attrs,a);return n;}};vm.createContext(c);vm.runInContext(read('PC-Preview/nordic-frame-r71.js'),c);
const source=read('PC-Preview/concept-inventory-r62.js');vm.runInContext(['approvedGeometry79','inventoryTab79','navigationLayout79','outerFrame79'].map(n=>fn(source,n)).join('\n'),c);
const chrome=new E();L.rects.outerFrame=shared.outer;chrome.append(...c.outerFrame79(new E('div')).children);
const nav={};for(const [mode,index]of [['journal',4],['system',5],['stats',5]]){const n=new E();const geometry=c.navigationLayout79(shared.outer,index);geometry.tabs.forEach((t,i)=>c.inventoryTab79(n,t.rect,i));nav[mode]=n;}
const frame=(r,edge=12,scale=.65)=>{let n=new E();window.OuroborosNordicFrame71.draw(n,r,edge,scale);return n;};
class Clip extends E{
 constructor(){super();this.p='';this.stroke='none';this.fill='none';this.weight=1;this.alpha=1;}
 getNextHighestDepth(){return this.children.length+1}createEmptyMovieClip(name){const n=new Clip();this[name]=n;this.append(n);return n;}
 set _x(v){this.x=v;this.attrs.transform=`translate(${this.x||0} ${this.y||0})`}set _y(v){this.y=v;this.attrs.transform=`translate(${this.x||0} ${this.y||0})`}
 flush(){if(this.p)this.append(Object.assign(new E('path'),{attrs:{d:this.p,stroke:this.stroke,'stroke-width':this.weight,'stroke-opacity':this.alpha,fill:this.fill}}));this.p='';}
 lineStyle(w,col,a){this.flush();this.weight=w;this.stroke='#'+col.toString(16).padStart(6,'0');this.alpha=a/100;}
 beginFill(col){this.fill='#'+col.toString(16).padStart(6,'0')}endFill(){this.p+=' Z';this.flush();this.fill='none'}moveTo(x,y){this.p+=` M ${x} ${y}`}lineTo(x,y){this.p+=` L ${x} ${y}`}curveTo(x,y,a,b){this.p+=` Q ${x} ${y} ${a} ${b}`}
}
const bctx={OuroborosConceptArt62:{passive(){}},OuroborosNordicFrame71:{draw:(mc,x,y,w,h,corner)=>mc.append(...frame([x,y,w,h],corner,1).children)}};vm.createContext(bctx);
const bs=read('authoring/theme/OuroborosBookSpread79.as');vm.runInContext(['page','draw'].map(n=>fn(bs,n).replace(/:\s*(Number|String|Boolean|MovieClip|Object|Void)\b/g,'')).join('\n'),bctx);
const bookParent=new Clip(),book=bctx.draw(bookParent,{x:255,y:140,w:1160,h:700});book.flush();
const frames={system:new E(),stats:new E()};for(const [mode,boxes]of Object.entries({system:[[160,205,329,545],[527,126,930,658]],stats:[[154,187,312,630],[526,151,958,580]]}))for(const box of boxes)frames[mode].append(...frame(box).children);
function plain(n){return{tag:n.tag,attrs:n.attrs,children:n.children.map(plain)}}
process.stdout.write(JSON.stringify({chrome:plain(chrome),nav:Object.fromEntries(Object.entries(nav).map(([k,v])=>[k,plain(v)])),book:plain(book),frames:Object.fromEntries(Object.entries(frames).map(([k,v])=>[k,plain(v)]))}));
