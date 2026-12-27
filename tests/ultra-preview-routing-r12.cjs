const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'PC-Preview/review-r7.js'),'utf8');
const code=source.slice(source.indexOf('function setEdition(value){'),source.indexOf('editionSelect.onchange='));
const files={silver:'Silver',crimson:'Crimson',ultraSilver:'Ultra_Silver'};
let count=0;
for(const from of Object.keys(files))for(const to of Object.keys(files)){
 const context={baseEdition:from,editionNames:files,window:{OuroborosReviewAssetsR7:{ultraSilver:{ready:true}}},params:new URLSearchParams('scene=hud'),current:'inventory',location:{href:'file:///preview/Ouroboros_'+files[from]+'_Fix62_PC_Preview.html'},URL,applyEdition(v){context.applied=v}};
 vm.createContext(context);vm.runInContext(code,context);context.setEdition(to);
 if(to===from)assert.equal(context.applied,to);
 else{assert.equal(new URL(context.location.href).pathname,'/preview/Ouroboros_'+files[to]+'_Fix62_PC_Preview.html');assert.equal(new URL(context.location.href).searchParams.get('scene'),'hud');assert.equal(new URL(context.location.href).searchParams.get('edition'),to);}
 assert(fs.existsSync(path.join(root,'PC-Preview/Ouroboros_'+files[to]+'_Fix62_PC_Preview.html')));count++;
}
assert(source.includes("if(edition!==baseEdition){setEdition(edition);return;}"));
console.log('PASS: '+count+' material routes; dedicated complete Ultra document, preserved scene and legacy-link redirect.');
