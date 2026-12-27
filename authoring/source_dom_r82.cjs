// Minimal DOM storage for executing production painters without a browser.
// This records source-owned geometry. It is not a CSS/browser implementation.
'use strict';
const kebab=s=>s.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());
class Style {
 constructor(){this.values={};return new Proxy(this,{get:(o,k)=>k in o?o[k]:o.values[kebab(String(k))]||'',set:(o,k,v)=>{if(k in o)o[k]=v;else o.values[kebab(String(k))]=String(v);return true;}});}
 setProperty(k,v){this.values[k]=String(v)}getPropertyValue(k){return this.values[k]||''}removeProperty(k){delete this.values[k]}
 set cssText(v){this.values={};for(const s of String(v).split(';')){const i=s.indexOf(':');if(i>0)this.values[s.slice(0,i).trim()]=s.slice(i+1).replace(/!important/g,'').trim();}}
 get cssText(){return Object.entries(this.values).map(([k,v])=>k+':'+v).join(';')}
}
function splitTop(value,delim=','){let a=[],s='',depth=0,quote='';for(const c of value){if(quote){s+=c;if(c===quote)quote='';continue;}if(c==='"'||c==="'"){quote=c;s+=c;continue;}if(c==='('||c==='[')depth++;if(c===')'||c===']')depth--;if(c===delim&&depth===0){a.push(s.trim());s=''}else s+=c;}if(s.trim())a.push(s.trim());return a;}
function chain(selector){let parts=[],s='',depth=0,quote='';for(const c of selector.trim()){if(quote){s+=c;if(c===quote)quote='';continue;}if(c==='"'||c==="'"){quote=c;s+=c;continue;}if(c==='('||c==='[')depth++;if(c===')'||c===']')depth--;if(depth===0&&(c==='>'||c==='+'||c===' ')){if(s){parts.push(s);s=''}if(c!==' '){if(parts.at(-1)===' ')parts.pop();parts.push(c);}else if(parts.length&&![' ','>','+'].includes(parts.at(-1)))parts.push(' ');}else s+=c;}if(s)parts.push(s);return parts;}
function compound(n,s,scope){if(!n||n.nodeType!==1)return false;
 s=s.replace(/:(not|is|where|has)\(/g,(m)=>m);let out='';
 for(let i=0;i<s.length;){if(s[i]===':'){
  const m=s.slice(i).match(/^:(not|is|where|has)\(/);if(m){let d=1,j=i+m[0].length;for(;j<s.length&&d;j++){if(s[j]==='(')d++;else if(s[j]===')')d--;}
   const q=s.slice(i+m[0].length,j-1),ok=m[1]==='has'?!!n.querySelector(q):matches(n,q,scope);if(m[1]==='not'?ok:!ok)return false;i=j;continue;}
  const p=s.slice(i).match(/^:(scope|first-child|last-child|first-of-type|last-of-type|disabled|checked)/);if(p){const sib=n.parentElement?.children||[];if(p[1]==='scope'&&n!==scope)return false;if(p[1]==='first-child'&&sib[0]!==n)return false;if(p[1]==='last-child'&&sib.at(-1)!==n)return false;if(p[1]==='disabled'&&!n.disabled)return false;if(p[1]==='checked'&&!n.checked)return false;i+=p[0].length;continue;}
  const nth=s.slice(i).match(/^:nth-child\((\d+)\)/);if(nth){if(n.parentElement?.children[+nth[1]-1]!==n)return false;i+=nth[0].length;continue;}
 }
 out+=s[i++];}
 const tag=out.match(/^[a-zA-Z][\w-]*/)?.[0];if(tag&&n.tag!==tag.toLowerCase())return false;
 for(const m of out.matchAll(/#([\w-]+)/g))if(n.id!==m[1])return false;
 for(const m of out.matchAll(/\.([\w-]+)/g))if(!n.classList.contains(m[1]))return false;
 for(const m of out.matchAll(/\[([^\]=~^$*|\s]+)\s*(?:([~^$*|]?=)\s*["']?([^"'\]]*)["']?)?\]/g)){
  const v=n.getAttribute(m[1]),want=m[3]?.trim();if(v===null)return false;if(m[2]==='='&&v!==want)return false;if(m[2]==='^='&&!v.startsWith(want))return false;if(m[2]==='$='&&!v.endsWith(want))return false;if(m[2]==='*='&&!v.includes(want))return false;
 }
 return true;
}
function matches(n,s,scope){return splitTop(s).some(sel=>{const p=chain(sel);function go(node,i){if(i<0)return true;if(!compound(node,p[i],scope))return false;if(i===0)return true;const op=p[i-1],next=i-2;if(op==='>')return go(node.parentElement,next);if(op==='+'){const a=node.parentElement?.children||[],j=a.indexOf(node);return j>0&&go(a[j-1],next);}for(let a=node.parentElement;a;a=a.parentElement)if(go(a,next))return true;return false;}return go(n,p.length-1);});}
function decode(s){return s.replace(/&(?:amp|lt|gt|quot|apos|nbsp);/g,c=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&nbsp;':' '}[c]));}
class Element {
 constructor(tag='div'){this.tag=tag.toLowerCase();this.attrs={};this.childNodes=[];this.parentElement=null;this.style=new Style();this._text='';this.nodeType=tag==='#text'?3:1;this.scrollTop=0;this.scrollLeft=0;this.disabled=false;this.checked=false;
  this.dataset=new Proxy({},{get:(o,k)=>this.attrs['data-'+kebab(String(k))],set:(o,k,v)=>{this.attrs['data-'+kebab(String(k))]=String(v);return true;},deleteProperty:(o,k)=>{delete this.attrs['data-'+kebab(String(k))];return true;},ownKeys:()=>Object.keys(this.attrs).filter(k=>k.startsWith('data-')).map(k=>k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())),getOwnPropertyDescriptor:()=>({enumerable:true,configurable:true})});
  this.classList={contains:c=>this.className.split(/\s+/).includes(c),add:(...cs)=>this.className=[...new Set([...this.className.split(/\s+/),...cs])].filter(Boolean).join(' '),remove:(...cs)=>this.className=this.className.split(/\s+/).filter(c=>!cs.includes(c)).join(' '),toggle:(c,on)=>{on=on??!this.classList.contains(c);this.classList[on?'add':'remove'](c);return on;}};
 }
 get children(){return this.childNodes.filter(n=>n.nodeType===1)}get childElementCount(){return this.children.length}get firstElementChild(){return this.children[0]||null}get lastElementChild(){return this.children.at(-1)||null}get firstChild(){return this.childNodes[0]||null}get parentNode(){return this.parentElement}get tagName(){return this.tag.toUpperCase()}get isConnected(){return true}
 get content(){return this}get nextSibling(){const a=this.parentElement?.childNodes||[];return a[a.indexOf(this)+1]||null}
 get id(){return this.attrs.id||''}set id(v){this.attrs.id=String(v)}get className(){return this.attrs.class||''}set className(v){this.attrs.class=String(v)}get hidden(){return this.attrs.hidden!==undefined}set hidden(v){if(v)this.attrs.hidden='';else delete this.attrs.hidden}
 get src(){return this.attrs.src||''}set src(v){this.attrs.src=String(v)}
 get disabled(){return this.hasAttribute('disabled')}set disabled(v){if(v)this.attrs.disabled='';else delete this.attrs.disabled}
 get textContent(){return this._text+this.childNodes.map(n=>n.textContent).join('')}set textContent(v){this._text=String(v??'');this.childNodes=[]}
 get innerHTML(){return this.textContent}set innerHTML(v){this.replaceChildren();parse(String(v),this)}
 setAttribute(k,v){if(k==='style')this.style.cssText=v;else this.attrs[k]=String(v)}getAttribute(k){return k==='style'?this.style.cssText:this.attrs[k]??null}removeAttribute(k){delete this.attrs[k]}hasAttribute(k){return this.attrs[k]!==undefined}toggleAttribute(k,on){on=on??!this.hasAttribute(k);if(on)this.setAttribute(k,'');else this.removeAttribute(k);return on}
 append(...ns){for(let n of ns){if(typeof n==='string'){const t=new Element('#text');t._text=n;n=t;}n.remove();n.parentElement=this;this.childNodes.push(n)}}appendChild(n){this.append(n);return n}prepend(...ns){for(const n of ns.reverse()){n.remove();n.parentElement=this;this.childNodes.unshift(n)}}replaceChildren(...ns){for(const n of this.childNodes)n.parentElement=null;this.childNodes=[];this._text='';this.append(...ns)}remove(){if(this.parentElement){const p=this.parentElement;p.childNodes=p.childNodes.filter(n=>n!==this);this.parentElement=null}}replaceChild(a,b){const i=this.childNodes.indexOf(b);if(i>=0){a.parentElement=this;this.childNodes[i]=a;b.parentElement=null;}return b}
 matches(s){return matches(this,s,this)}closest(s){for(let n=this;n;n=n.parentElement)if(matches(n,s,n))return n;return null}contains(n){for(;n;n=n.parentElement)if(n===this)return true;return false}
 querySelectorAll(s){const out=[];function walk(n,scope){for(const c of n.children){if(matches(c,s,scope))out.push(c);walk(c,scope)}}walk(this,this);return out}querySelector(s){return this.querySelectorAll(s)[0]||null}
 addEventListener(){}removeEventListener(){}focus(){}scrollIntoView(){}setPointerCapture(){}cloneNode(deep){const n=new Element(this.tag);n.attrs={...this.attrs};n.style.cssText=this.style.cssText;n._text=this._text;if(deep)n.append(...this.childNodes.map(c=>c.cloneNode(true)));return n}
 dispatchEvent(){}setSelectionRange(){}insertBefore(n,b){if(!b){this.append(n);return n;}n.remove();const i=this.childNodes.indexOf(b);if(i<0)this.append(n);else{n.parentElement=this;this.childNodes.splice(i,0,n);}return n}replaceWith(n){this.parentElement?.replaceChild(n,this)}
 dimension(k){const v=this.style.getPropertyValue(k)||this.getAttribute(k)||'';if(v.endsWith('%'))return (this.parentElement?.dimension(k)||0)*parseFloat(v)/100;return parseFloat(v)||0}get clientWidth(){return this.dimension('width')||this.parentElement?.clientWidth||0}get clientHeight(){return this.dimension('height')}get offsetWidth(){return this.clientWidth}get offsetHeight(){return this.clientHeight}get offsetTop(){return parseFloat(this.style.top)||0}get scrollHeight(){return Math.max(this.clientHeight,this.children.reduce((h,n)=>h+n.clientHeight,0))}getBoundingClientRect(){return{x:parseFloat(this.style.left)||0,y:parseFloat(this.style.top)||0,left:parseFloat(this.style.left)||0,top:parseFloat(this.style.top)||0,width:this.clientWidth,height:this.clientHeight,right:(parseFloat(this.style.left)||0)+this.clientWidth,bottom:(parseFloat(this.style.top)||0)+this.clientHeight}}
}
function parse(html,root=new Element('div')){const stack=[root],voids=new Set(['img','input','br','hr','meta','link']);for(const part of html.match(/<!--[^]*?-->|<[^>]+>|[^<]+/g)||[]){if(part.startsWith('<!--'))continue;if(part.startsWith('</')){if(stack.length>1)stack.pop();continue;}if(part[0]==='<'){const tag=part.match(/^<([\w:-]+)/)?.[1];if(!tag)continue;const n=new Element(tag);for(const m of part.matchAll(/\s([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))n.setAttribute(m[1],decode(m[2]??m[3]??m[4]??''));stack.at(-1).append(n);if(!part.endsWith('/>')&&!voids.has(tag))stack.push(n);}else if(part.trim()){const n=new Element('#text');n._text=decode(part);stack.at(-1).append(n);}}return root}
function document(){const d=new Element('document');d.documentElement=new Element('html');d.head=new Element('head');d.body=new Element('body');d.append(d.documentElement);d.documentElement.append(d.head,d.body);d.createElement=t=>new Element(t);d.createElementNS=(_,t)=>new Element(t);d.getElementById=id=>d.querySelector('#'+id);d.fonts={ready:{then(){}}};d.readyState='loading';return d;}
function plain(n){return{tag:n.tag,attrs:{...n.attrs},style:{...n.style.values},text:n._text,children:n.childNodes.map(plain)}}
module.exports={Element,Style,document,parse,plain,matches};
