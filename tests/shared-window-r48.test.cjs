const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),preview=path.join(root,'PC-Preview');
const read=name=>fs.readFileSync(path.join(preview,name),'utf8');
class Node48 {
    constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attrs={};this.dataset={};this.style={};this.hidden=false;this.events={};this.watch=[];this.clientWidth=1263;this.clientHeight=667;}
    append(...children){for(const n of children){if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=this;this.children.push(n);}}
    insertBefore(n,b){n.parent=this;this.children.splice(this.children.indexOf(b),0,n);}
    prepend(child){this.children.unshift(child);child.parent=this;}
    getAttribute(k){return this.attrs[k]??null;}
    toggleAttribute(k,on){if(on)this.setAttribute(k,'');else this.removeAttribute(k);}
    setAttribute(k,v){this.attrs[k]=String(v);}
    hasAttribute(k){return Object.hasOwn(this.attrs,k);}
    removeAttribute(k){delete this.attrs[k];}
    addEventListener(k,v){this.events[k]=v;}
    focus(){}
}
function environment(){
    const ids=new Map(), node=id=>{if(!ids.has(id)){const n=new Node48('div');n.id=id;ids.set(id,n);}return ids.get(id);};
    const screen=node('screen'),inventory=node('scene-inventory'),pause=node('scene-pause');
    const viewport=node('viewport');viewport.append(screen);
    screen.append(inventory,pause);pause.hidden=true;node('popup').hidden=true;
    const all=()=>{let found=new Map();function visit(n){if(n.id)found.set(n.id,n);for(const c of n.children)visit(c)}visit(viewport);return found;};
    const document={documentElement:new Node48('html'),head:new Node48('head'),createElement:t=>new Node48(t),createElementNS:(_,t)=>new Node48(t),getElementById:id=>all().get(id)||ids.get(id)||null};
    for(const id of ['inventoryTabs','pauseTabs','tools'])node(id);
    const listeners=new Map(),seen=[],art=[],state={document,matchMedia:()=>({matches:true}),Event,dispatchEvent(e){listeners.get(e.type)?.();},location:{pathname:'silver'},addEventListener(type,callback){listeners.set(type,callback);},current:'inventory',invTab:'INVENTORY',pauseTab:'JOURNAL',pausePage:'',promptDevice:'gamepad',renderInvTabs(){},renderPause(){},Image:class{},
       MutationObserver:class{constructor(fn){this.fn=fn;}observe(n){n.watch.push(this.fn);}},ResizeObserver:class{observe(){}},
       OuroborosMorph62:{action(fn,type,plan){seen.push([type,plan.scope]);fn();}},
       showScene(k){state.current=k;inventory.hidden=k!=='inventory';pause.hidden=k!=='pause';for(const f of new Set([...inventory.watch,...pause.watch]))f();}
    };
    state.window=state;vm.createContext(state);vm.runInContext(read('unified-menu-r44.js'),state);
    state.OuroborosWire44.frame=(...args)=>{art.push(args);return true;};
    vm.runInContext(read('shared-window-r48.js'),state);
    return {state,screen,inventory,pause,seen,art};
}
test('all 42 ordered switches share one host, canvas, frame bounds, and header',()=>{
    const {state,screen,inventory,pause,seen,art}=environment();
    const api=state.OuroborosUnified44,{host,frame}=state.OuroborosMenuWindow48;
    const header=state.document.getElementById('unifiedNav44');
    assert.deepEqual(host.children,[inventory,pause,frame]);
    const viewport=state.document.getElementById('viewport'),world=state.document.getElementById('worldStage65');
    assert.equal(header.parent,viewport);assert.equal(world.parent,viewport);assert.equal(frame.attrs['data-shared-window-art'],'frame');
    assert.equal(screen.children.filter(x=>x===host).length,1);
    for(let from=0;from<7;from++)for(let to=0;to<7;to++)if(to!==from){
        api.select(from);api.select(to);assert.equal(api.activeIndex(),to);
        assert.equal(state.OuroborosMenuWindow48.host,host);assert.equal(state.OuroborosMenuWindow48.frame,frame);
        assert.equal(host.hidden,false);assert.equal(header.parent,viewport);assert.equal(world.hidden,to!==2&&to!==3);assert.equal(frame.parent,host);
        assert.equal(host.hasAttribute('data-fitted-book'),to!==2 && to!==3);
        assert.equal(seen.at(-1)[1],from>=4&&to>=4?'journal-content':'unified-content');
        assert.equal(header.children[0].children.length,7);
    }
    assert.equal(art.length,0);assert(frame.hasAttribute('data-forged-frame'));assert.equal(frame.tagName,'DIV');assert.equal(frame.getAttribute('aria-hidden'),'true');assert.equal(frame.children.length,0,'the shared owner does not draw a duplicate legacy canvas');
    state.showScene('hud');assert.equal(host.hidden,true);state.showScene('pause');assert.equal(host.hidden,false);
});
test('forwarded inventory to pause changes owners in the same action, without requesting a second full-screen morph',()=>{
    const js=read('fix62-fog-morph.js'),part=js.slice(js.indexOf('const oldScene=showScene;'),js.indexOf('const oldPopup=popup;'));
    const h={current:'inventory',forwarding:true,state:{scope:'unified-content'},queuedScene:null,actions:[],
      showScene(name){h.current=name;},action(fn,kind,opts){h.actions.push([kind,opts.scope]);fn();}};
    vm.createContext(h);vm.runInContext(part,h);h.showScene('pause');assert.equal(h.current,'pause');assert.equal(h.queuedScene,null);assert.equal(h.actions.length,0);
    h.forwarding=false;h.showScene('inventory');assert.equal(h.actions[0].join('/'),'unified-tab/unified-content');
});
test('a rebuilt equal detail stays visible; moved, relabelled and recoloured controls change',()=>{
    const js=read('fix62-fog-morph.js'),part=js.slice(js.indexOf('function detailLeaves('),js.indexOf('// Browser-owned snapshots'));
    const sample=(text,x=10,color='ivory')=>({tagName:'BUTTON',children:[],childNodes:[],textContent:text,className:'row',value:'',checked:false,color,
       matches(q){return q.startsWith('button');},getClientRects:()=>[{}],getBoundingClientRect:()=>({left:x,top:20,width:100,height:24}),
       getAttribute:()=>null,querySelectorAll:()=>[]});
    const h={plan:null,groups:[sample('Settings')],visible:()=>true,excluded:'#menuFrame48',components(){return h.groups;},
       getComputedStyle:n=>({color:n.color,backgroundImage:'none',fontWeight:'400'})};
    vm.createContext(h);vm.runInContext(part,h);
    const before=h.snapshotDetails(),changed=n=>{const [id,val]=h.appearance(n);return !before.get(id)?.has(val);};
    assert(!changed(sample('Settings')));assert(changed(sample('Controls')));assert(changed(sample('Settings',14)));assert(changed(sample('Settings',10,'gold')));
});
test('all material entries embed the current shared window, navigation, and scoped fog code once',()=>{
    const crypto=require('node:crypto');
    for(const skin of ['Crimson','Silver']){
        const html=read('Ouroboros_'+skin+'_Fix62_PC_Preview.html');
        for(const file of ['shared-window-r48.js','unified-menu-r44.js','fix62-fog-morph.js','concept-r43.js','reference-screens-r37.js']){
            const id='data-preview-source="'+file+'"';assert.equal(html.split(id).length-1,1);
            assert(html.includes(id+' data-sha256="'+crypto.createHash('sha256').update(read(file)).digest('hex')+'"'));
        }
    }
});

test('a paired page change animates removed and added rows and never masks the rebuilt stationary row',()=>{
    const js=read('fix62-fog-morph.js'),part=js.slice(js.indexOf('const menuFogDuration='),js.indexOf('const svg='))+js.slice(js.indexOf('function detailLeaves('),js.indexOf('// Browser-owned snapshots'))+js.slice(js.indexOf('function phase(name)'),js.indexOf('function dispatch()'));
    function row(label,top){
        return {tagName:'BUTTON',textContent:label,children:[],childNodes:[],attributes:[],style:{},value:'',checked:false,
            matches:q=>q.startsWith('button'),getClientRects:()=>[{}],getBoundingClientRect:()=>({left:28,top,width:120,height:26}),
            getAttribute:()=>null,removeAttribute(){},querySelectorAll:()=>[],cloneNode:()=>row(label,top)};
    }
    const added=[row('Unchanged',32),row('New quest',66)],removed=[row('Unchanged',32),row('Old quest',66)];
    const host={clientWidth:1000,clientHeight:600,getBoundingClientRect:()=>({left:0,top:0,width:1000,height:600}),append(n){this.overlay=n;}};
    class Layer{constructor(){this.style={};this.children=[];}append(n){this.children.push(n);}setAttribute(){}}
    const masks=[];
    const h={window:{},current:'pause',state:{},plan:{},incoming:{id:'in'},outgoing:{id:'out'},targets:[],ghostCount:0,ghostLayer:null,raf:0,started:0,
        duration:100,entryDuration:90,reduced:{matches:false},performance:{now:()=>0},visible:()=>true,excluded:'[data-shared-window-art]',
        document:{getElementById:()=>host,createElement:()=>new Layer()},getComputedStyle:()=>({color:'ivory'}),groups:removed,
        components(){return h.groups;},clearMasks(){},refresh(){},note(){},paint(){},requestAnimationFrame(){return 1;},tick(){},
        installMask36(n){masks.push(n);},finish(){h.finished=true;}};
    vm.createContext(h);vm.runInContext(part,h);h.plan.before=h.snapshotDetails(true);h.groups=added;h.phase('entering');
    assert.deepEqual(masks,[added[1]]);assert.equal(h.ghostCount,1);assert.equal(host.overlay.inert,true);
    assert.equal(host.overlay.children[0].children[0].textContent,'Old quest');
    h.plan.before=h.snapshotDetails(true);masks.length=0;host.overlay=null;h.ghostCount=0;
    h.groups=[row('Unchanged',32),row('New quest',66)];h.phase('entering');
    assert.equal(h.finished,true);assert.equal(host.overlay,null);assert.deepEqual(masks,[]);
});
