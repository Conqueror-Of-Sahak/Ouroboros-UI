// Execute shipping R81 SVG painters without a browser or Skyrim.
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
const exposed = 'window.__sourceLayout81={D,L,surface,outerFrame79,finish80,approvedChrome79,inventoryTab79,navigationLayout79,gridLines75,lockedCell79,identity,identityPortraitGeometry79,setArt:v=>A=v};\n';
vm.runInContext(read(sources[2]).replace('window.OuroborosConceptInventory62=', exposed + 'window.OuroborosConceptInventory62='), context, {filename:sources[2]});
const api = window.__sourceLayout81, L = api.L, art = window.OuroborosOriginal81;
api.setArt({box(node, rect, scale) { node.recordedRect = rect; node.recordedScale = scale; }});
nodes.backpack = new Element('div');
nodes.conceptInventoryUnderlay62 = new Element('div');
api.surface();
const shell = new Element('g'), finish = new Element('g'), grid = new Element('g'), locks = new Element('g'), sockets = new Element('g'), storage = new Element('g');
api.outerFrame79(shell); api.finish80(finish);
api.gridLines75(grid, L.grid.columns * 33, L.grid.visibleRows * 33, 33, L.grid.totalCells);
for (let i=L.grid.baseCells; i<L.grid.totalCells; i++) api.lockedCell79(locks,[L.grid.rect[0]+i%L.grid.columns*L.grid.cell,L.grid.rect[1]+Math.floor(i/L.grid.columns)*L.grid.cell,L.grid.cell,L.grid.cell]);
for (const rect of L.sockets) art.svg(sockets,'equipment-slot',rect);
art.svg(storage,'quest-book',L.storage.access);
const pedestal = api.approvedChrome79(new Element('g'),'EquipmentBase');
const party = L.party.cells.map((cell,i) => api.approvedChrome79(new Element('g'),'party-'+i,art.data.components['Party'+i],i===0?cell.selectedRect:cell.rect,i===0?cell.selectedRect:cell.rect));
nodes.characterIdentity = new Element('g');
const values={health:'320',magicka:'240',stamina:'100',armor:'365',damage:'74',carry:'18 / 77',fire:'45%',frost:'30%',shock:'25%',poison:'15%',regen_health:'1.2%',regen_magicka:'3.0%',regen_stamina:'5.0%',gold:'2,864'};
for(const [key,value] of Object.entries(values)) {
  const pool=['health','magicka','stamina'].includes(key);
  for(const [id,text] of [['characterIdentity'+(pool?'Label-':'StatLabel-')+key,''],['characterIdentity'+(pool?'Value-':'Stat-')+key,value]]) { nodes[id]=new Element('span');nodes[id].textContent=text; }
}
for(const [id,value] of Object.entries({characterIdentityName:'DOVAHKIIN',characterIdentityXPText:'XP 700 / 1000',characterIdentityRace:'Nord',characterIdentityLevel:'Level 24',characterIdentityPortraitFrame:'',characterIdentityXP:''})) { nodes[id]=new Element('span');nodes[id].textContent=value; }
api.identity();
function navigation(selected) { const node=new Element('g'),layout=api.navigationLayout79(L.rects.outerFrame,selected);for(const [i,tab] of layout.tabs.entries())api.inventoryTab79(node,tab.rect,i);return {node,layout}; }
const shared={};for(const [mode,selected] of [['journal',4],['system',5],['stats',5]]) { const ground=new Element('g');window.OuroborosNordicFrame71.ground(ground,L.rects.outerFrame,false,32);shared[mode]={ground,...navigation(selected)}; }
function plain(node){ if(!node)return null;return {tag:node.tag,attrs:node.attrs,style:node.style.values,text:node.textContent,recordedRect:node.recordedRect,recordedScale:node.recordedScale,children:node.children.map(plain)}; }
const fields=Object.fromEntries(Object.entries(nodes).filter(([id,n])=>id.startsWith('characterIdentity')&&n.tag==='span').map(([id,n])=>[id,plain(n)]));
// Newly created labels are children of the actual identity owner.
for(const child of nodes.characterIdentity.children)if(child.tag==='span'&&child.id)fields[child.id]=plain(child);
process.stdout.write(JSON.stringify({label:'Static sample-data source-layout recorder; no browser or Skyrim',sources,L,underlay:plain(nodes.conceptInventoryUnderlay62),shell:plain(shell),finish:plain(finish),grid:plain(grid),locks:plain(locks),sockets:plain(sockets),storage:plain(storage),pedestal:plain(pedestal),party:party.map(plain),identity:plain(nodes.characterIdentity),identityGeometry:api.identityPortraitGeometry79(),fields,nav:{node:plain(navigation(0).node),layout:navigation(0).layout},shared:Object.fromEntries(Object.entries(shared).map(([mode,x])=>[mode,{ground:plain(x.ground),node:plain(x.node),layout:x.layout}]))}));
