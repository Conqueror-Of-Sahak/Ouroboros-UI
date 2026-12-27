'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const source=read('PC-Preview/concept-inventory-r62.js');
const helpers=source.slice(source.indexOf('function identityPortraitGeometry79('),source.indexOf('function identity(){'));
const L=JSON.parse(read('authoring/approved-inventory-layout-r79.json')),APPROVED79=JSON.parse(read('authoring/approved-reference-chrome-r79.json'));
function context(layout=L){const c={L:layout,APPROVED79,window:{OuroborosParty43:{book:{images:new Map([['player',{photo:'saved-player-face.png'}],['inigo',{photo:'saved-inigo-face.png'}]])}},OuroborosReference34:{previewPortrait:id=>'fallback-'+id+'.png'}}};vm.createContext(c);vm.runInContext(helpers,c);return c;}
test('right portrait uses the original aperture at current translated and resized frame geometry',()=>{
 for(const [dx,dy,scale] of [[0,0,1],[75,5,1],[-40,20,1.5],[0,0,.5]]){
  const layout=structuredClone(L),r=layout.identity.fields.portraitFrame;r[0]+=dx;r[1]+=dy;r[2]*=scale;r[3]*=scale;
  const actual=context(layout).identityPortraitGeometry79(),spec=APPROVED79.components.IdentityPortrait;
  assert.equal(actual.polygon.length,spec.liveInteriorSource.length);
  actual.polygon.forEach(([x,y],i)=>{
   assert(x>=0&&x<=1&&y>=0&&y<=1);
   const sx=r[0]+(spec.liveInteriorSource[i][0]-spec.bounds[0])*r[2]/spec.bounds[2];
   const sy=r[1]+(spec.liveInteriorSource[i][1]-spec.bounds[1])*r[3]/spec.bounds[3];
   assert(Math.abs(actual.rect[0]+x*actual.rect[2]-sx)<1e-8);
   assert(Math.abs(actual.rect[1]+y*actual.rect[3]-sy)<1e-8);
  });
 }
});
test('only the left player selector uses the original snake and face cache remains intact',()=>{
 const c=context();assert.match(c.partyPortrait79('player'),/ouroboros_player_ouroboros_r47\.png$/);
 assert(fs.existsSync(path.resolve(root,'PC-Preview',c.partyPortrait79('player'))));
 assert.equal(c.partyPortrait79('inigo'),'saved-inigo-face.png');assert.equal(c.partyPortrait79('serana'),'fallback-serana.png');
 assert.equal(c.window.OuroborosParty43.book.images.get('player').photo,'saved-player-face.png');
 const identity=source.slice(source.indexOf('function identity(){'),source.indexOf('function party(){'));
 assert(identity.includes("write(portraitHost,'clip-path','polygon('"));assert(!identity.includes('partyPortrait79'));
 assert(read('PC-Preview/fix43-party.js').includes("photo:samplePortrait79('player')"));
});
