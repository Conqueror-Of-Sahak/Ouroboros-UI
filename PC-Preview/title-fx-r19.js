/* Fixed pools and native vector gradients mirror OuroborosTitleFX.as. */
window.OuroborosTitleFX19={attach(pivot,letters,prompt){
 const ns='http://www.w3.org/2000/svg',create=(name,attrs={})=>{const n=document.createElementNS(ns,name);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);return n;};
 const soft='<radialGradient id="softTitle19"><stop stop-color="#e2edfa" stop-opacity=".65"/><stop offset=".28235" stop-color="#c2d2e3" stop-opacity=".2"/><stop offset="1" stop-color="#8ba5be" stop-opacity="0"/></radialGradient>';
 const back=create('svg',{viewBox:'-300 -130 600 260',width:600,height:260});back.style.cssText='position:absolute;left:-300px;top:-130px;overflow:visible;pointer-events:none';back.innerHTML='<defs>'+soft+'</defs>';
 const front=create('svg',{viewBox:'-300 -130 600 260',width:600,height:260});front.style.cssText=back.style.cssText;
 pivot.prepend(back);pivot.append(front);
 const wisps=Array.from({length:5},()=>{const e=create('ellipse',{rx:32,ry:32,fill:'url(#softTitle19)'});back.append(e);return e;});
 const dust=Array.from({length:24},()=>{const e=create('path',{d:'M0 -2.2L.24 -.44L1.2 0L.24 .44L0 2.2L-.24 .44L-1.2 0L-.24 -.44Z',fill:'#edf5ff'});front.append(e);return e;});
 const promptFX=create('svg',{viewBox:'-300 -24 600 48',width:600,height:48});promptFX.style.cssText='position:absolute;left:0;top:0;pointer-events:none;overflow:visible';
 const promptStars=[-168,168].map(x=>{const g=create('g',{transform:`translate(${x} 0)`});g.innerHTML='<circle r="15" fill="url(#softTitle19)" opacity=".35"/><path d="M0 -3L.6 -.6L3 0L.6 .6L0 3L-.6 .6L-3 0L-.6 -.6Z" fill="#edf5ff"/>';promptFX.append(g);return g;});prompt.append(promptFX);
 return {paint(pose,ms,visible,reduced=false){
  back.style.display=front.style.display=visible&&pose.fog>=.99&&!reduced?'':'none';
  const progress=Math.max(0,Math.min(1,pose.age/1300)),power=pose.hitIndex===14?1:pose.idle?.24:.55,active=pose.hitIndex>=0&&pose.age<1300;
  wisps.forEach((w,i)=>{const sign=i%2===0?-1:1;w.setAttribute('transform',`translate(${sign*(35+i*20+progress*38)} ${8+i*5-progress*(18+i*3)}) scale(${(160+i*30+progress*80)/100} ${(28+i*7+progress*18)/100})`);w.setAttribute('opacity',active?pose.flash*(45+i*4)*power/100:0);});
  dust.forEach((d,n)=>{const x=-198+(n*73)%396,s=(85+(n*17)%75)/100;d.setAttribute('transform',`translate(${x+progress*(x<0?-1:1)*(12+(n*11)%31)} ${-40+(n*31)%84-progress*(36+(n*17)%42)}) scale(${s})`);d.setAttribute('opacity',active?Math.sin(progress*Math.PI)*.75*power:0);});
  const cursor=-160+1320*Math.max(0,Math.min(1,pose.sweep)),beam=letters.querySelector('.shine19');
  if(beam){beam.setAttribute('transform',`translate(${cursor} 0)`);beam.setAttribute('opacity',pose.sweep<=1&&!reduced?.95:0);}
  letters.querySelectorAll('.glint19').forEach((spark,g)=>{const pass=Math.max(0,1-Math.abs(Number(spark.dataset.x)-cursor)/75),strength=Math.max(pass*.95,pose.flash*(.55+(g*7)%10/25));spark.setAttribute('opacity',visible&&!reduced?strength:0);const childScale=(80+strength*70)/100;spark.querySelector('path').setAttribute('transform',`scale(${childScale})`);spark.querySelector('circle').setAttribute('transform',`scale(${childScale})`);});
  promptStars.forEach(s=>s.setAttribute('opacity',reduced?.5:(35+65*(pose.prompt-58)/42)/100));
 }};
}};
