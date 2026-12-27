// Execute shipping R82 SVG painters without a browser or Skyrim.
// This recorder supplies only DOM-like storage; it does not emulate CSS layout.
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const sources = ['PC-Preview/original-assets-r81.js', 'PC-Preview/nordic-frame-r71.js', 'PC-Preview/concept-inventory-r62.js'];
class Style {
  constructor() { this.values = {}; }
  setProperty(k, v) { this.values[k] = String(v); }
  getPropertyValue(k) { return this.values[k] || ''; }
}
class Element {
  constructor(tag = 'g') { this.tag = tag; this.attrs = {}; this.children = []; this.style = new Style(); this.dataset = {}; this.textContent = ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  append(...children) { this.children.push(...children); }
  prepend(...children) { this.children.unshift(...children); }
  replaceChildren(...children) { this.children = children; }
  querySelector(selector) {
    const match = selector.match(/\[data-approved79=["']?([^"'\]]+)/);
    return match ? this.children.find(c => c.attrs['data-approved79'] === match[1]) || null : null;
  }
  querySelectorAll() { return []; }
  remove() {}
}
const nodes = {};
const document = { readyState: 'loading', documentElement: { dataset: {} }, createElementNS: (_, tag) => new Element(tag), createElement: tag => new Element(tag), getElementById: id => nodes[id] || null, addEventListener() {} };
const window = { addEventListener() {} };
const context = { document, window, console, Map, Promise };
vm.createContext(context);
for (const source of sources.slice(0, 2)) vm.runInContext(read(source), context, {filename:source});
const exposed = 'window.__sourceLayout82={D,L,surface,outerFrame79,finish80,approvedChrome79,inventoryTab79,navigationLayout79,gridLines75,lockedCell79,identity,identityPortraitGeometry79,equipmentSocket82,pageGridGeometry79,gridMetrics82,setArt:v=>A=v};\n';
vm.runInContext(read(sources[2]).replace('window.OuroborosConceptInventory62=', exposed + 'window.OuroborosConceptInventory62='), context, {filename:sources[2]});
const api = window.__sourceLayout82, L = api.L, art = window.OuroborosOriginal81;
api.setArt({box(node, rect, scale) { node.recordedRect = rect; node.recordedScale = scale; }});
nodes.backpack = new Element('div');
nodes.conceptInventoryUnderlay62 = new Element('div');
api.surface();
const shell = new Element('g'), finish = new Element('g'), grid = new Element('g'), locks = new Element('g'), sockets = new Element('g'), storage = new Element('g');
api.outerFrame79(shell); api.finish80(finish);
api.gridLines75(grid, L.grid.columns * 33, L.grid.visibleRows * 33, 33, L.grid.totalCells);
for (let i=L.grid.baseCells; i<L.grid.totalCells; i++) api.lockedCell79(locks,[L.grid.rect[0]+i%L.grid.columns*L.grid.cell,L.grid.rect[1]+Math.floor(i/L.grid.columns)*L.grid.cell,L.grid.cell,L.grid.cell]);
for (const rect of L.sockets) { const slot=new Element('g');api.equipmentSocket82(slot,rect);for(const n of slot.children)n.recordedRect=rect;sockets.append(slot); }
art.svg(storage,'quest-book',L.storage.access);
const pedestal = api.approvedChrome79(new Element('g'),'EquipmentBase');
const party = L.party.cells.map((cell,i) => api.approvedChrome79(new Element('g'),'party-'+i,art.data.components['Party'+i],i===0?cell.selectedRect:cell.rect,i===0?cell.selectedRect:cell.rect));
nodes.characterIdentity = new Element('g');
const fixture = inventoryFixture82();
const values={health:'320',magicka:'240',stamina:'100',armor:'365',damage:'74',carry:fixture.carriedSlots+' / '+L.grid.baseCells,fire:'45%',frost:'30%',shock:'25%',poison:'15%',regen_health:'1.2%',regen_magicka:'3.0%',regen_stamina:'5.0%',gold:'2,864'};
for(const [key,value] of Object.entries(values)) {
  const pool=['health','magicka','stamina'].includes(key);
  for(const [id,text] of [['characterIdentity'+(pool?'Label-':'StatLabel-')+key,''],['characterIdentity'+(pool?'Value-':'Stat-')+key,value]]) { nodes[id]=new Element('span');nodes[id].textContent=text; }
}
for(const [id,value] of Object.entries({characterIdentityName:'DOVAHKIIN',characterIdentityXPText:'XP 700 / 1000',characterIdentityRace:'Nord',characterIdentityLevel:'Level 24',characterIdentityPortraitFrame:'',characterIdentityXP:''})) { nodes[id]=new Element('span');nodes[id].textContent=value; }
api.identity();
function navigation(selected) { const node=new Element('g'),layout=api.navigationLayout79(L.rects.outerFrame,selected);for(const [i,tab] of layout.tabs.entries())api.inventoryTab79(node,tab.rect,i);return {node,layout}; }
const shared={};for(const [mode,selected] of [['magic',1],['journal',4],['system',5],['stats',5]]) { const ground=new Element('g');window.OuroborosNordicFrame71.ground(ground,L.rects.outerFrame,false,32);shared[mode]={ground,...navigation(selected)}; }
function plain(node){ if(!node)return null;return {tag:node.tag,attrs:node.attrs,style:node.style.values,text:node.textContent,recordedRect:node.recordedRect,recordedScale:node.recordedScale,children:node.children.map(plain)}; }
const fields=Object.fromEntries(Object.entries(nodes).filter(([id,n])=>id.startsWith('characterIdentity')&&n.tag==='span').map(([id,n])=>[id,plain(n)]));
// Newly created labels are children of the actual identity owner.
for(const child of nodes.characterIdentity.children)if(child.tag==='span'&&child.id)fields[child.id]=plain(child);
process.stdout.write(JSON.stringify({label:'Static sample-data source-layout recorder; no browser or Skyrim',sources,L,fixture,underlay:plain(nodes.conceptInventoryUnderlay62),shell:plain(shell),finish:plain(finish),grid:plain(grid),locks:plain(locks),sockets:plain(sockets),storage:plain(storage),pedestal:plain(pedestal),party:party.map(plain),identity:plain(nodes.characterIdentity),identityGeometry:api.identityPortraitGeometry79(),fields,nav:{node:plain(navigation(0).node),layout:navigation(0).layout},shared:Object.fromEntries(Object.entries(shared).map(([mode,x])=>[mode,{ground:plain(x.ground),node:plain(x.node),layout:x.layout}]))}));

function inventoryFixture82(){
  // Execute the same bulk thresholds, worn ownership and first-fit packing
  // used by the shipped offline preview. Nothing is arranged by this recorder.
  const core=read('PC-Preview/preview-core-r45.js'),reference=read('PC-Preview/reference-layout-r34.js');
  const piece=(text,start,end)=>{const a=text.indexOf(start),b=text.indexOf(end,a);if(a<0||b<a)throw new Error('Source boundary missing: '+start);return text.slice(a,b);};
  const fixtureContext={window:{},document:{createElementNS:(_,tag)=>new Element(tag)}};vm.createContext(fixtureContext);
  const worn=reference.split('\n').find(line=>line.startsWith('const equipped='));
  const portraits=reference.split('\n').find(line=>line.startsWith('const portraits41='));
  const footer=reference.split('\n').find(line=>line.trimStart().startsWith('const rows=window.OuroborosStatsOverlay'));
  const selection=core.split('\n').find(line=>line.trimStart().startsWith('if(main&&(!order.includes(selectedItem)'));
  if(!selection)throw new Error('Production visible-item selection recovery not found');
  vm.runInContext(piece(core,'const coinPouchBands=','function gridItemImage')+
    piece(core,'function packPreviewSurface79','function usePreviewSurface79')+worn+portraits+
    piece(reference,'function glyph35(key)','const tabPrompts35=')+
    `const magic=false;${footer}\n`+
    `const wornItems=new Set(Object.values(equipped.get('player')));
     const all=itemData.map((it,i)=>({i,it,w:itemSize(it)[0],h:itemSize(it)[1]})).filter(e=>!wornItems.has(e.i)&&(e.it[6]||'main')==='main').sort((a,b)=>Number(b.h>=4)-Number(a.h>=4));
     const surface=packPreviewSurface79(all,${L.grid.columns},${L.grid.logicalRows},${L.grid.baseCells}),main=true,order=all.map(e=>e.i);
     ${selection}
     window.fixture={surface,selectedItem,carriedSlots:all.reduce((n,e)=>n+e.w*e.h,0),portraits:portraits41,equipment:equipped.get('player'),itemData,footer:rows.map(row=>({key:row[0],label:row[2],action:row[3],svg:glyph35(row[0])}))};`,fixtureContext,{filename:'shipping-inventory-fixture82'});
  const result=fixtureContext.window.fixture;
  // Record the production rarity painter itself, including thin common rims.
  const loot=read('PC-Preview/loot-frames.js');
  vm.runInContext(piece(loot,"(()=>",'const style=')+
    "const state=new WeakMap();const svgNode=name=>document.createElementNS(NS,name);\n"+
    piece(loot,'function svgPath(', 'const resize=')+
    'window.loot82={info,render,state};})();',fixtureContext,{filename:'shipping-loot-frame-painter82'});
  for(const item of result.surface.items){
    const meta=fixtureContext.window.loot82.info('player',item.i),el=new Element('g'),svg=new Element('svg');
    el.isConnected=true;el.classList={contains:key=>key==='bag-item'};el.dataset={w:item.w,h:item.h};el.getBoundingClientRect=()=>({width:item.w*L.grid.cell,height:item.h*L.grid.cell});
    fixtureContext.window.loot82.state.set(el,{meta,svg});fixtureContext.window.loot82.render(el);
    // SVG paths rely on these production CSS presentation rules. Inline the
    // exact declarations for a standalone SVG renderer (no CSS cascade engine).
    const pathRules=loot.match(/#screen \.loot-frame path \{([^}]+)\}/)[1];
    for(const path of svg.children){
      const rules=[pathRules];
      for(const klass of (path.getAttribute('class')||'').split(' ')){
        const rule=loot.match(new RegExp('#screen \\.loot-frame \\.'+klass+' \\{([^}]+)\\}'));if(rule)rules.push(rule[1]);
        if(meta.band===0){const commonRule=loot.match(new RegExp('#screen #backpack \\.bag-item\\[data-rarity=Common\\]>\\.loot-frame \\.'+klass+' \\{([^}]+)\\}'));if(commonRule)rules.push(commonRule[1]);}
      }
      // Apply the shipped active rules, then the more-specific Common edge
      // rule. This is an explicit translation, not a browser CSS claim.
      if(item.i===result.selectedItem){
        const classes=(path.getAttribute('class')||'').split(' ');
        for(const [selector,enabled] of [
          ['.edge',classes.includes('edge')],
          [':is(.focus-cut,.binding)',classes.includes('focus-cut')||classes.includes('binding')],
          ['.focus-glow',classes.includes('focus-glow')]
        ])if(enabled){
          const prefix='#screen [data-rarity]:is(:hover,:focus-visible,.active,.held57)>.loot-frame '+selector+' {';
          const start=loot.indexOf(prefix);
          if(start<0)throw new Error('Active paint rule missing: '+selector);
          rules.push(loot.slice(start+prefix.length,loot.indexOf('}',start)));
        }
        if(meta.band===0){
          for(const klass of classes){
            const prefix='#screen #backpack .bag-item[data-rarity=Common]>.loot-frame .'+klass+' {';
            const start=loot.indexOf(prefix);
            if(start>=0)rules.push(loot.slice(start+prefix.length,loot.indexOf('}',start)));
          }
        }
      }
      for(const rule of rules)for(const declaration of rule.split(';')){const [key,value]=declaration.split(':');if(key&&value)path.setAttribute(key.trim(),value.trim());}
    }
    item.frame=plain(svg);item.meta=meta;
    item.asset='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/'+item.it[1].replace(/^r60\/(sword|longsword|arrows|ingot)\.png$/,'r60/grid/$1.png');
    item.stack=item.it[5]==='currency_pouch'?item.it[7]:item.it[8]||null;
  }
  result.sources=['PC-Preview/preview-core-r45.js','PC-Preview/reference-layout-r34.js','PC-Preview/loot-frames.js','PC-Preview/forged-r60.css','PC-Preview/stats-inventory-r52.js','PC-Preview/reference-stats-r52.js'];
  result.actor={asset:'art-r60/warrior.png',rect:L.equipment.model,fit:'uniform contain, bottom center; intact alpha'};
  result.world={asset:'../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/inventory-world-r75.png',rect:[0,0,1672,941],role:'offline world fixture, not a live game capture'};
  result.xp={value:700,maximum:1000,rect:L.identity.fields.xp};
  const cells=new Set();
  for(const item of result.surface.items)for(let dy=0;dy<item.h;dy++)for(let dx=0;dx<item.w;dx++){
    const index=(item.y+dy)*L.grid.columns+item.x+dx;
    if(cells.has(index)||index>=L.grid.baseCells)throw new Error('Item/lock collision at cell '+index);cells.add(index);
  }
  result.geometryChecks={totalCells:L.grid.totalCells,lockedCells:L.grid.totalCells-L.grid.baseCells,placedItems:result.surface.items.length,occupiedCells:cells.size,emptyUnlockedCells:L.grid.baseCells-cells.size,unplacedItems:result.surface.unplaced.map(e=>e.it[0]),itemsOverlapLockedCells:false};
  return result;
}
