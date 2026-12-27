/* One registered component for the real preview and offline artwork chooser.
   Paint the approved sheet at one uniform scale. Text, pictures and fills stay independent. */
(() => {
'use strict';
const layout=window.OuroborosStatsLayout52,api=window.OuroborosInventoryArt50;if(!layout||!api)return;
const names={name:'Name',level:'Level',health:'Health',magicka:'Magicka',stamina:'Stamina',armor:'Armor',damage:'Damage',carry:'Carry slots',fire:'Fire resistance',frost:'Frost resistance',shock:'Shock resistance',poison:'Poison resistance',regen_health:'Health regeneration',regen_magicka:'Magicka regeneration',regen_stamina:'Stamina regeneration'};
const sample={name:'DOVAHKIIN',level:24,health:320,magicka:240,stamina:280,armor:365,damage:74,carry:'74 / 132',fire:'45%',frost:'30%',shock:'25%',poison:'15%',regen_health:'1.2%',regen_magicka:'3.0%',regen_stamina:'5.0%',gold:'2,864',slots:'74 / 132',fractions:{...layout.samples},portrait:'r52/sample-portrait.png'};
// Alternate live captions occupy the same wells as the engraving. Widths allow
// longer localized numbers without encroaching on the icons or value column.
const captions=[
 ['Health',345,75,120,23,'left'],['Magicka',345,132,120,23,'left'],['Stamina',345,188,120,23,'left'],
 ['Level',58,254,54,32,'left'],['EXP',168,254,39,32,'center'],
 ['Armor',63,380,167,22,'center'],['Damage',239,380,165,22,'center'],['Carry slots',413,380,164,22,'center'],
 ['Resistances',230,437,180,24,'center'],
 ['Health regeneration',118,565,322,26,'left'],['Magicka regeneration',118,597,322,26,'left'],['Stamina regeneration',118,628,322,26,'left']
];
const compactFields={level:[119,254,44,32],armor:[86,405,115,24],damage:[265,405,111,24],carry:[424,405,146,24]};
const stylesheet=`
:host{display:block;position:relative;contain:layout style;width:100%;aspect-ratio:640/661;color:#eee9e1}
*{box-sizing:border-box}.page{position:absolute;left:0;top:0;width:640px;height:661px;transform-origin:0 0;isolation:isolate}
.sheet,.labels{position:absolute;inset:0;width:640px;height:661px;pointer-events:none}
.portrait,.piece,.meter,.field,.alt,.hit,.legend{position:absolute;inset:auto;pointer-events:none;margin:0;padding:0}
.portrait{background-position:center;background-repeat:no-repeat;background-size:cover}
.art{display:block;width:100%;height:100%;object-fit:fill}.icon .art,.socket .art{object-fit:contain}
.alt{background:#0d0d0c}.alt.rim{border:5px solid transparent;border-image-slice:64;border-image-repeat:stretch;border-image-width:1}
.alt .art{object-fit:contain}.meter{background:#120f0e;overflow:hidden}.meter b{position:relative;display:block;height:100%;background-repeat:no-repeat;background-size:100% 100%}
.meter .tip{position:absolute;right:0;top:0;bottom:0;max-width:100%;background-size:100% 100%}.meter[data-unavailable]:after{content:'COMPANION';position:absolute;inset:0;display:grid;place-items:center;color:#b6afa0;font:11px/1 OuroborosPanelType52,serif;letter-spacing:1.2px}.field{display:flex;align-items:center;white-space:nowrap;line-height:1;overflow:hidden;font:normal 24px/1 OuroborosPanelType52,Georgia,serif;color:#f1eee8;text-shadow:0 1px 1px #080808}
.page[data-type=ironbound] .field{font-family:OuroborosInventoryIronbound,Ironbound,serif}
.field.name{font-size:26px;letter-spacing:1.45px;justify-content:center}.field.level{font-size:27px}
.field.resource,.field.rate{justify-content:flex-end}.field.middle{justify-content:center}.field.rate{font-size:20px}
.hit{pointer-events:auto;cursor:pointer;background:none;border:0;color:inherit;outline:none}.hit:focus-visible{outline:2px solid #cbdde2;outline-offset:-3px}
.page[data-ultra58],.page[data-ultra58] .sheet{height:810px}.page[data-ultra58] .field.name{letter-spacing:1.1px}.legend{display:flex;align-items:center;white-space:nowrap;overflow:hidden;color:#e6e0d2;font:normal 20px/1 OuroborosPanelType52,Georgia,serif;text-shadow:0 1px 1px #080808}
.page[data-legible57] :is([data-place="armor.icon"],[data-place="damage.icon"],[data-place="carry.icon"]).piece{transform:translateY(-3px) scale(.88);transform-origin:center}
.page[data-legible57] .legend{display:flex}.page[data-legible57] .labels{display:none}
.hit.inspect{cursor:help}.piece,.alt,.meter,.labels,.sheet{user-select:none}
`;
function place(n,b){const stretch=n.closest('.page')?.hasAttribute('data-ultra58')?810/661:1;n.dataset.box=b.join(',');n.style.left=b[0]+'px';n.style.top=(b[1]*stretch)+'px';n.style.width=b[2]+'px';n.style.height=(b[3]*stretch)+'px';}
function el(doc,tag,cls,parent){const n=doc.createElement(tag);n.className=cls;parent.append(n);return n;}
function create(host,{url,select=null,equipment=null}){
 const doc=host.ownerDocument,root=host.attachShadow({mode:'open'}),style=el(doc,'style','',root);style.textContent=stylesheet;
 const page=el(doc,'div','page',root);
 const ultra=()=>doc.documentElement.dataset.reviewEdition==='ultraSilver';
 page.toggleAttribute('data-ultra58',ultra());
 const pic=el(doc,'div','portrait',page);place(pic,layout.portrait);
 const bg=el(doc,'img','sheet',page);bg.alt='';const items=new Map(),meters=new Map(),fields=new Map();
 const keys=Object.keys(layout.places).filter(k=>!k.endsWith('.fill'));
 let displayScale=1,small=false;
 const legends=[],pen=doc.createElement('canvas').getContext('2d');
 function fit(){
  const w=host.clientWidth;if(!w)return;
  const silver=ultra();
  if(page.hasAttribute('data-ultra58')!==silver){
   page.toggleAttribute('data-ultra58',silver);
   for(const n of page.querySelectorAll('[data-box]'))place(n,n.dataset.box.split(',').map(Number));
  }
  page.style.transform='scale('+w/640+')';

  const actualWidth=host.getBoundingClientRect().width;if(!actualWidth)return;
  displayScale=actualWidth/640;small=16*displayScale<11;
  page.toggleAttribute('data-legible57',small);
  for(const [node,width,height] of legends){
   const size=Math.min(height,Math.max(16,11/displayScale));
   pen.font=size+'px '+getComputedStyle(node).fontFamily;
   const measured=pen.measureText(node.textContent).width;
   node.style.fontSize=Math.min(size,(width-1)*size/Math.max(1,measured))+'px';
  }
 }
 const refit=()=>{fit();if(last&&!select){retype=true;paint(last);}};
 const observer=new ResizeObserver(refit);observer.observe(host);if(!select)window.addEventListener('resize',refit);const editions=new MutationObserver(refit);editions.observe(doc.documentElement,{attributes:true,attributeFilter:['data-review-edition']});fit();
 const base=(file,light)=>'r52/'+(light==='off'?'':light+'/')+file+'.png';
 const setImage=(im,src)=>{if(im.dataset.url!==src){im.dataset.url=src;im.src=url(src);}};
 // A custom surround replaces the four outer edges only. The registered reference interior can still be mixed per piece.
 for(const key of keys){
  const row=api.rows.find(r=>r.key===key);
  if(!row)continue;
  const box=layout.places[key];
  if(key==='stats.frame'){
   const n=el(doc,'div','alt rim',page);n.dataset.place=key;place(n,box);
   n.style.background='none';n.style.borderWidth='12px';items.set(key,{n,row,skin:true});continue;
  }
  const icon=row.kind==='icon'||row.kind==='socket';
  const n=el(doc,'div',icon?'piece '+row.kind:'alt',page);n.dataset.place=key;place(n,box);
  const im=el(doc,'img','art',n);im.alt='';items.set(key,{n,im,row,icon});
 }
 for(const key of ['health','magicka','stamina','xp']){
  const n=el(doc,'div','meter',page);n.dataset.bar=key;place(n,layout.places[key+'.fill']);
  n.setAttribute('role','meter');n.setAttribute('aria-label',key==='xp'?'Experience':names[key]);n.setAttribute('aria-valuemin','0');n.setAttribute('aria-valuemax','100');
  const fill=el(doc,'b','',n);fill.style.backgroundImage='url("'+url('r52/fill-'+key+'.png')+'")';const tip=el(doc,'i','tip',fill);tip.style.width=layout.tips[key]+'px';tip.style.backgroundImage='url("'+url('r52/tip-'+key+'.png')+'")';meters.set(key,{n,fill});
 }
 for(const [label,x,y,w,h,align] of captions){
  const legend=el(doc,'span','legend',page);place(legend,[x,y,w,h]);legend.textContent=label;
  legend.style.justifyContent=align==='center'?'center':'flex-start';legends.push([legend,w,h]);
 }
 fit();
 for(const [key,box] of Object.entries(layout.text)){
  const cls=key==='name'||key==='level'?key:key.startsWith('regen_')?'rate':['health','magicka','stamina'].includes(key)?'resource':'middle';
  const n=el(doc,'span','field '+cls,page);n.dataset.field=key;place(n,box);fields.set(key,n);
 }
 const hits=[];
 function button(key,cb,desc,tabbable=true){
  const n=el(doc,'button','hit',page);n.type='button';n.dataset.place=key;place(n,layout.places[key]);n.title=desc;n.setAttribute('aria-label',desc);
  n.tabIndex=tabbable?0:-1;n.addEventListener('click',cb);return n;
 }
 if(select){
  for(const [k,v] of [...items].sort((a,b)=>Number(a[1].icon)-Number(b[1].icon))){
   if(k==='stats.frame')continue;button(k,()=>select(k),v.row.label);
  }
 }else{
  if(equipment)hits.push(button('carry.frame',equipment,'Open equipment and loadouts'));
  for(const k of ['fire','frost','shock','poison']){
   const n=el(doc,'span','hit inspect',page);place(n,layout.places[k+'.frame']);n.dataset.resist=k;hits.push(n);
  }
 }
 let previousArt='',portraitKey='',last=null,retype=true,disposed=false;
 doc.fonts.ready.then(()=>{if(!disposed&&last){fit();retype=true;paint(last);}});
 function ink(n,key,value){
  const bounds=compactFields[key]||layout.text[key];
  if(compactFields[key])place(n,bounds);
  const size=(!select&&small)?Math.min(bounds[3],Math.max(layout.sizes[key],11/displayScale)):layout.sizes[key],style=getComputedStyle(n),tracking=parseFloat(style.letterSpacing)||0;
  pen.font=size+'px '+style.fontFamily;
  const width=pen.measureText(value).width+Math.max(0,value.length-1)*tracking;
  const px=Math.min(size,Math.max(key==='level'?6:size*.62,size*(bounds[2]-1)/Math.max(width,.001)));
  n.style.fontSize=px+'px';pen.font=px+'px '+style.fontFamily;
  let text=value;
  if(pen.measureText(value).width+Math.max(0,value.length-1)*tracking>bounds[2]){
   const chars=Array.from(value);while(chars.length&&pen.measureText(chars.join('')+'…').width+chars.length*tracking>bounds[2])chars.pop();text=chars.join('')+'…';
  }
  n.textContent=text;n.dataset.value=value;n.setAttribute('aria-label',names[key]+' '+value);n.title=names[key]+' · '+value;
 }
 function paint(data){
  const nextScale=host.getBoundingClientRect().width/640;
  if(!select && nextScale>0 && Math.abs(nextScale-displayScale)>.001){fit();retype=true;}
  last=data;const light=api.light();const signature=ultra()+'|'+light+'|'+keys.map(k=>api.get(k)).join('.');
  if(signature!==previousArt){
   previousArt=signature;retype=true;page.dataset.type=api.get('stats.frame')==='reference'?'reference':'ironbound';setImage(bg,ultra()?'r58/stats'+(light==='off'?'':'-'+light)+'.png':base('reference-panel',light));
   for(const [k,it] of items){
    const selection=api.get(k),file=api.file(k),{n,im,row}=it;
    const ref=selection==='reference';n.style.display=(ref&&!it.icon)||(!file&&it.icon)?'none':'block';
    if(it.skin){
     if(!ref){n.style.borderImageSource='url("'+url(file)+'")';n.style.boxShadow='inset 0 0 0 10px #101010';}
     continue;
    }
    if(ref&&!it.icon)continue;
    const rim=!it.icon&&row.kind==='rim'&&!(k==='identity.frame'&&selection==='nordic');
    n.classList.toggle('rim',rim);im.style.display=rim?'none':'block';
    if(rim){n.style.borderImageSource=file?'url("'+url(file)+'")':'none';n.style.backgroundColor=k==='portrait.frame'?'transparent':'#0d0d0c';}
    else if(file)setImage(im,file);
    else im.style.display='none';
   }
  }
  const portrait=data.portrait||'';if(portraitKey!==portrait){
   portraitKey=portrait;pic.setAttribute('aria-label',portrait?'Selected actor portrait':'Portrait pending');pic.style.backgroundImage=portrait?'url("'+(portrait.startsWith('r52/')?url(portrait):portrait)+'")':'none';
  }
  for(const [k,n] of fields){
   const val=String(data[k]??'—');if(retype||n.dataset.value!==val)ink(n,k,val);
  }
  retype=false;
  for(const [k,{n,fill}] of meters){
   const raw=data.fractions[k],value=Number.isFinite(raw)?Math.max(0,Math.min(1,raw)):0;
   const pct=(value*100).toFixed(3)+'%';if(fill.style.width!==pct)fill.style.width=pct;n.setAttribute('aria-valuenow',String(Math.round(value*100)));
   n.toggleAttribute('data-unavailable',raw==null);n.setAttribute('aria-valuetext',raw==null?'Experience unavailable for companion':pct);
  }
  for(const n of hits){
   if(n.dataset.resist)n.title=names[n.dataset.resist]+': '+data[n.dataset.resist]+' · Magic: '+(data.magic??'—')+' · Disease: '+(data.disease??'—');
   else n.title='Carry slots '+data.slots+' · Open equipment and loadouts';
  }
 }
 return {paint,fit,dispose(){disposed=true;observer.disconnect();editions.disconnect();window.removeEventListener('resize',refit);},refresh(){if(last)paint(last);}};
}
window.OuroborosSheet52={create,sample};
})();
