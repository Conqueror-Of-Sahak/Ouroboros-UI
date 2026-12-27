/* Apply semantic display sizing once; body text keeps its existing size. */
(()=>{'use strict';
const seen=new WeakSet();
const selector='h1,h2,h3,h4,h5,h6,button,[role="tab"],.title,.heading,.header-title,.quest-title,.enemy-name';
function visit(root){
 const nodes=[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)];
 const pending=nodes.filter(node=>!seen.has(node)).map(node=>[node,parseFloat(getComputedStyle(node).fontSize)]);
 for(const [node,size] of pending){seen.add(node);if(size>0)node.style.fontSize=`${size*1.4}px`;}
}
visit(document.body);
new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1)visit(node);}).observe(document.body,{childList:true,subtree:true});
})();
