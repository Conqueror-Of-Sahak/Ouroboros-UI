const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),preview=path.join(root,'PC-Preview');
const read=(p)=>fs.readFileSync(p,'utf8'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const modules=['preview-core-r45.js','fix42-preview.js','fix43-party.js','equipment-art-r31.js','reference-layout-r34.js','unified-menu-r44.js','concept-r43.js','inventory-layout-r45.js'];
const labels=['Inventory','Magic','Perk Tree','Map','Journal','General Stats','System'];
class Element {
    constructor(){this.children=[];this.attrs={};this.style={};this.dataset={};this.events={};this.hidden=false;this.classList={add(){},remove(){}};}
    append(...children){this.children.push(...children);}
    replaceChildren(...children){this.children=children;}
    setAttribute(k,v){this.attrs[k]=String(v);}
    getAttribute(k){return this.attrs[k]??null;}
    addEventListener(k,v){this.events[k]=v;}
    querySelectorAll(){return [];}
    focus(){this.focused=true;}
}
function elements(){
    const ids=new Map(),get=id=>{if(!ids.has(id))ids.set(id,new Element());return ids.get(id);};
    return {get,doc:{getElementById:get,createElement:()=>new Element(),createElementNS:()=>new Element(),head:new Element()}};
}
test('text-only navigation and seven dot controls follow clicks, shoulders and keyboard actions',()=>{
    const {get,doc}=elements(),windowEvents={};
    get('popup').hidden=true;
    const h={document:doc,matchMedia:()=>({matches:true}),Event,dispatchEvent(){},location:{pathname:'silver'},addEventListener:(name,fn)=>windowEvents[name]=fn,current:'inventory',invTab:'INVENTORY',pauseTab:'JOURNAL',pausePage:'',promptDevice:'gamepad',MutationObserver:class{observe(){}},Image:class{},renderInvTabs(){},renderPause(){},showScene(to){h.current=to;},OuroborosMorph62:{action(fn){fn();}}};h.window=h;
    vm.runInNewContext(read(path.join(preview,'unified-menu-r44.js')),h);
    const nav=get('screen').children[0],[bar,title,prev,next]=nav.children;
    assert.equal(nav.children.length,4);
    assert.equal(nav.children.filter(child=>child.className==='active-emblem47').length,0);
    assert.equal(bar.children.length,7);
    const state=(i,pad)=>{
        const actual=h.OuroborosUnified44.activeIndex();assert.equal(actual,i);
        assert.equal(title.textContent,labels[i].toUpperCase());
        assert.equal(prev.children[0].children[0].textContent,labels[(i+6)%7]);assert.equal(next.children[0].children[0].textContent,labels[(i+1)%7]);
        assert.equal(prev.children[1].hidden,!pad);assert.equal(next.children[1].hidden,!pad);
        assert.equal(prev.children[1].textContent,'LB');assert.equal(next.children[1].textContent,'RB');
        assert.equal(bar.children.filter(b=>b.attrs['aria-selected']==='true').length,1);
        for(const [j,b] of bar.children.entries()){
            assert.equal(b.attrs['aria-label'],labels[j]);assert.equal(b.tabIndex,i===j?0:-1);
            assert.equal(b.children.length,0);
        }
    };
    for(const i of [0,6,2,4,1,5,3,0]){bar.children[i].onclick();state(i,true);}
    prev.onclick();state(6,true);next.onclick();state(0,true);
    h.promptDevice='keyboard';h.OuroborosUnified44.sync();state(0,false);
    windowEvents.keydown({code:'Numpad8',preventDefault(){},stopImmediatePropagation(){}});state(1,false);
    let consumed=false;nav.events.keydown({key:'ArrowRight',preventDefault(){},stopPropagation(){consumed=true;}});assert(consumed);state(2,false);assert(bar.children[2].focused);
    get('popup').hidden=false;bar.children[5].onclick();prev.onclick();state(2,false);
});
test('player renderer packs every fixture into owned square cells across all stamina and temporary capacity states',()=>{
    const code=read(path.join(preview,'preview-core-r45.js'));
    const constants=code.slice(code.indexOf('const inventoryCapacity='),code.indexOf('const assetURLs='));
    const cut=constants+code.slice(code.indexOf('const coinPouchBands='),code.indexOf("$('sortButton').onclick"));
    const {get,doc}=elements(),h={$:get,document:doc,button:()=>new Element(),asset:s=>s,investments:0,ouroborosCarry42Points:0};h.window=h;
    const init=vm.createContext(h);vm.runInContext(cut,init);
    const expected=Array.from(vm.runInContext("itemData.map((it,index)=>[it[6]||'main',index])",init));
    for(let level=0;level<=33;level++)for(const points of [0,50,500])for(const sort of [true,false]){
        h.investments=level;h.ouroborosCarry42Points=points;
        vm.runInContext('sorted='+sort+';renderGrid()',init);
        const children=get('boardInner').children,owned=Math.min(255,153+level*4+Math.min(50,Math.floor(points/10)));
        assert.equal(get('boardInner').style.height,'495px');
        const locks=children.filter(b=>b.className==='locked-cell');
        assert.equal(locks.length,255-owned);
        for(const [i,e]of locks.entries()){const ix=i+owned;assert(e.style.cssText.startsWith('left:'+(ix%17)*33+'px;top:'+Math.floor(ix/17)*33+'px;'));}
        for(const [storage,board] of Object.entries(vm.runInContext('playerBoards',init))){
            const items=board.children.filter(b=>b.className.startsWith('bag-item')),occupied=new Set();
            const indices=items.map(b=>b.dataset.itemIndex).sort((a,b)=>a-b);
            assert.deepEqual(indices,expected.filter(([kind])=>kind===storage).map(([,i])=>i));
            const cols=Number(board.dataset.columns), rows=Number(board.dataset.rows);
            assert.equal(cols,storage==='main'?17:6);assert(rows>=(storage==='main'?15:3));
            for(const b of items){const {col,row,w,h}=b.dataset;
                assert(col>=0&&row>=0&&w>0&&h>0&&col+w<=cols&&row+h<=rows);
                for(let y=row;y<row+h;y++)for(let x=col;x<col+w;x++){
                    const n=y*cols+x;assert(n<(storage==='main'?owned:rows*cols)&&!occupied.has(n));occupied.add(n);
                }
            }
        }
    }
});
test('preview stack sizes match every native weight threshold and the sample physical items',()=>{
    const code=read(path.join(preview,'preview-core-r45.js'));
    const h=vm.createContext({});vm.runInContext(code.slice(code.indexOf('const coinPouchBands='),code.indexOf('function gridItemImage(')),h);
    const native=read(path.join(root,'native/GridInventory/src/ui/OuroborosBulkBands.h'));
    const bands={};
    for(const match of native.matchAll(/^\s*\{"(\w+)", \{(.*)\}\},/gm)){
        bands[match[1]]=[...match[2].matchAll(/\{([\d.]+),(\d+),(\d+)\}/g)].map(m=>m.slice(1).map(Number));
    }
    assert(Object.keys(bands).length>40);
    assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(itemBulkBands)',h)),bands);
    const sizes=JSON.parse(vm.runInContext('JSON.stringify(Object.fromEntries(itemData.map(it=>[it[0],itemSize(it)])))',h));
    for(const [name,size] of Object.entries({
        'Steel Plate Armor':[5,5],'Steel Greatsword':[2,5],'Iron Arrows':[1,4],
        'Silver Ingot':[2,1],'Red Cape':[1,1],'Leather Armor':[3,3],
        'Lantern':[1,2],'Coin Pouch':[2,3]
    }))assert.deepEqual(sizes[name],size,name);
    assert.equal(vm.runInContext('itemData[0][4]',h),38);
    for(const [category,steps] of Object.entries(bands)){
        let previous=steps[0].slice(1);
        for(const [threshold,w,hg] of steps){
            h.category=category;
            for(const [weight,expected] of [[threshold-.01,previous],[threshold,[w,hg]]]){
                h.weight=weight;
                assert.deepEqual(Array.from(vm.runInContext('itemSize([null,null,0,0,weight,category])',h)),expected);
            }
            previous=[w,hg];
        }
    }
});
test('every release page contains the exact modules, menu assets and native equipment layout once',()=>{
    const spec=JSON.parse(read(path.join(root,'authoring/material-source/r45/layout.json')));
    const regions=JSON.parse(read(path.join(root,'authoring/material-source/r45/regions.json')));
    const fixed=JSON.parse(read(path.join(root,'build-tools/FixedPackage.json')));
    const inventory=new Map(JSON.parse(read(path.join(root,'SOURCE-MANIFEST.json'))).files.map(f=>[f.path,f.sha256]));
    for(const kind of ['Crimson','Silver']){
        const coatings=JSON.parse(read(path.join(root,'authoring/weathered-'+kind.toLowerCase()+'-assets.json')));
        const html=read(path.join(preview,'Ouroboros_'+kind+'_Fix62_PC_Preview.html'));
        const data=JSON.parse(html.match(/<script[^>]*id="embedded"[^>]*>([\s\S]*?)<\/script>/)[1]);
        assert.equal(data.previewBuild.version,fixed.version);assert.deepEqual(data.stats42Slots.map(s=>s.id),Object.keys(spec.gear));
        for(const slot of data.stats42Slots)assert.deepEqual(slot.box,spec.gear[slot.id]);
        for(const name of modules){
            assert.equal(html.split('data-preview-source="'+name+'"').length,2);
            assert(html.includes('data-preview-source="'+name+'" data-sha256="'+hash(read(path.join(preview,name)))+'"'));
        }
        for(const {file,size,sha256} of Object.values(regions)){
            const location=path.resolve(preview,data.assets[file]),asset=fs.readFileSync(location);
            const relative=path.relative(root,location).split(path.sep).join('/');
            assert.equal(hash(asset),coatings[relative]?inventory.get(relative):sha256);assert.deepEqual([asset.readUInt32BE(16),asset.readUInt32BE(20)],size);
            assert(fixed.required.includes('SKSE/Plugins/GridInventory_ink/'+file));
        }
    }
});
