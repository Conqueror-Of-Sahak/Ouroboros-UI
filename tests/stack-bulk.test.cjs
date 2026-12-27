const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
test('pelts, horns and stack quantities use the requested footprints',()=>{
 const source=fs.readFileSync(path.join(root,'PC-Preview/preview-core-r45.js'),'utf8'),c=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('const coinPouchBands='),source.indexOf('function gridItemImage(')),c);
 for(const [name,w,h] of [['Wolf Pelt',2,2],['Bear Pelt',2,2],['Drinking Horn',1,2],['Banded Horn',1,2]])assert.deepEqual(Array.from(vm.runInContext(`itemSize(itemData.find(it=>it[0]===${JSON.stringify(name)}))`,c)),[w,h]);
 for(const name of ['Silver Ingot','Silver Ore','Venison'])for(const count of [1,9,10,11,25,999,10]){
  c.name=name;c.count=count;
  assert.deepEqual(Array.from(vm.runInContext('itemSize(Object.assign([...itemData.find(it=>it[0]===name)],{8:count}))',c)),[2,count>10?2:1]);
 }
});
test('selected grid frame uses the shared cell boundary without an inner selection rectangle',()=>{
 const source=fs.readFileSync(path.join(root,'PC-Preview/loot-frames.js'),'utf8');
 const a=source.indexOf('function render(el)'),b=source.indexOf('const resize=',a);
 for(const [w,h] of [[33,165],[66,33],[66,66]]){
  const calls=[],el={isConnected:true,dataset:{w:w/33,h:h/33},classList:{contains:n=>n==='bag-item'},getBoundingClientRect:()=>({width:w,height:h})};
  const svg={setAttribute(){},replaceChildren(){}};
  const c={state:new Map([[el,{meta:{band:0,metal:['Common','#aaa','#eee']},svg}]]),cuts:[[]],svgPath:(svg,commands,kind)=>calls.push({commands,kind})};
  vm.runInNewContext(source.slice(a,b)+';render(el)',{...c,el});
  const focus=calls.find(x=>x.kind==='focus-cut');assert.deepEqual(Array.from(focus.commands),[`M0.00 0.00H${w}V${h}H0Z`]);
 }
});
