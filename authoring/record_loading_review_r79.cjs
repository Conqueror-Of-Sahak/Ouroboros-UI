// Execute shipping frame/compass painters for a labelled static source proof.
const fs=require('fs'),path=require('path'),vm=require('vm');const root=path.resolve(__dirname,'..');
class E{constructor(tag='g'){this.tag=tag;this.attrs={};this.children=[];this.dataset={};this.style={};}setAttribute(k,v){this.attrs[k]=String(v)}append(...n){this.children.push(...n)}replaceChildren(...n){this.children=n}querySelector(){return null}}
const document={createElementNS:(_,t)=>new E(t),createElement:t=>new E(t),documentElement:{dataset:{}},head:new E(),baseURI:'https://fixture.test/PC-Preview/'},window={};
const c={document,window};vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(root,'PC-Preview/nordic-frame-r71.js'),'utf8'),c);
const api=window.OuroborosNordicFrame71;const frames={};
for(const [key,r,style] of [['message',[489,284,691,308],'Message'],['speech',[264,689,767,197],'Dialogue'],['portrait',[59,660,190,228],'Portrait'],['choices',[1075,587,566,270],'Dialogue']]){
 const svg=new E();if(style==='Message')api.draw(svg,r,64,1,false,true);else api.inventoryPlain79(svg,r,style==='Portrait'?32:36);frames[key]=svg;
}
for(const key of ['loadingLevel','loadingLocation']){const svg=new E();api.attach(svg,api.data.frames[key]);frames[key]=svg;}
const ink={innerHTML:''},compass=new E();document.getElementById=id=>id==='hudNativeCompass'?compass:id==='previewCompassInk'?ink:null;
vm.runInNewContext(fs.readFileSync(path.join(root,'PC-Preview/compass-r30.js'),'utf8'),{document,DATA:{hud:{assets:{'hud-potion-shrine-v22.png':'../runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets/hud-potion-shrine-v22.png'}}},URL});
function plain(n){return{tag:n.tag,attrs:n.attrs,children:n.children.map(plain)}}
process.stdout.write(JSON.stringify({frames:Object.fromEntries(Object.entries(frames).map(([k,v])=>[k,plain(v)])),compass:ink.innerHTML.replaceAll('https://fixture.test/','../')}));
