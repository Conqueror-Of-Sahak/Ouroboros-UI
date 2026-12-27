/* R45 production layout. Stage dimensions match OuroborosLayout::Fit.
   The sidebar's bands expand with its width. Typography and artwork scale uniformly. */
(() => {
'use strict';
const scene='#screen #scene-inventory #invCanvas.concept43';
const art='../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/';
const texture=(name)=>'url("'+art+'ouroboros_'+name+'_r45.png")';
const ratio=732/552, sx=430/(309*ratio), unit=n=>(n*sx)+'px';
const styles=document.createElement('style');styles.id='inventory-layout-r45';
const rules=[];
function rule(selector,styles){rules.push(scene+' '+selector+'{'+styles+'}');}
function band(selector,x,w){rule(selector,'left:'+unit(x)+'!important;width:'+unit(w)+'!important');}
rule('#itemInfo','display:none!important');
rule('#gridCap35','display:none!important');
rule('#capacity','display:none!important');
rule('#equipment .more42','display:none!important');
rule('#boardInner','width:396px!important;min-height:726px!important');
rule('#board .locked-cell:before','color:#a74649!important;opacity:.68!important;font:25px/33px Georgia!important');
rule('#characterPanel46','background:'+texture('hero_top')+' center top/100% auto no-repeat,'+texture('hero_bottom')+' center bottom/100% auto no-repeat!important');
for(const [side,which] of [['left','before'],['right','after']]){
    rule('#characterPanel46:'+which,'content:"";position:absolute;'+side+':0!important;'+(side==='left'?'right':'left')+':auto!important;top:'+(440*178/849)+'px!important;bottom:'+(440*175/849)+'px!important;width:'+(440*27/849)+'px!important;background:'+texture('hero_'+side)+' center top/100% auto no-repeat!important;opacity:1!important');
}
rule('#equipment .square42:after','display:none!important');
rule('#equipment .slot42[data-equipped="false"] .equipment-symbol-r31','opacity:.4!important');
rule('#equipment .slot42[data-equipped="true"] .equipment-symbol-r31','opacity:1!important');
rule('.stats42','width:'+unit(309)+'!important');
rule('.party43-tabs','width:'+unit(309)+'!important');
for(let i=0;i<5;i++)band('.party43-tab:nth-child('+(i+1)+')',3+i*61,58);
rule('.party43-tab','height:79px!important');
rule('.party43-tab .photo','height:60px!important');
rule('.party-trigger34.previous','left:'+unit(3)+'!important;top:'+(81*ratio)+'px!important');
rule('.party-trigger34.next','left:'+(295*430/309)+'px!important;top:'+(81*ratio)+'px!important');
band('.portrait42',4,60);rule('.portrait42 .face','left:2px!important;width:calc(100% - 4px)!important;background-size:cover!important');
band('.stats42>[data-stat-anchor42="12:2"]',86,217);band('.stats42>[data-stat-anchor42="14:161"]',86,210);
band('.stats42>:has(>#inventoryProgress)',88,212);
for(let i=0;i<6;i++){
    const card='.stat-card34[data-index43="'+i+'"]';band(card,3+(i%3)*102,99);
    rule(card,'overflow:visible!important');rule(card+'>.t','left:2%!important;width:96%!important;text-align:center!important');
    rule(card+'>.wire-glyph44','left:50%!important;transform:translateX(-50%)');
}
for(let i=0;i<4;i++){
    const row='.resist34[data-index43="'+i+'"]';band(row,3+i%2*153,150);rule(row,'top:'+(351+Math.floor(i/2)*36)+'px!important');
}
rule('.resist34>strong','left:auto!important;right:6px!important');
band('.regen34',3,303);band('.stats-misc43',3,303);
band('.stats42>[data-stat-anchor42="42:460"]',43,64);
band('.stats42>[data-stat-anchor42="252:460"]',224,71);
rule('.stats42>[data-stat-anchor42="252:460"]','text-align:right!important');
function column(selector,w) {
    const width=w*sx;
    rule(selector,'content:""!important;display:block!important;pointer-events:none!important;position:absolute!important;left:'+(-width/2-1.5*sx)+'px!important;right:auto!important;top:0!important;bottom:0!important;width:'+width+'px!important;height:100%!important;z-index:5!important;transform:none!important;opacity:1!important;background:'+texture('column_top')+' center top/100% auto no-repeat,'+texture('column_foot')+' center bottom/100% auto no-repeat,'+texture('column_shaft')+' center top/100% auto no-repeat!important;border:0!important');
}
column('.party43-tab+.party43-tab:after',7.6);
for(const i of [1,2,4,5])column('.stat-card34[data-index43="'+i+'"]:after',8.2);
styles.textContent=rules.join('\n');document.head.append(styles);
})();
