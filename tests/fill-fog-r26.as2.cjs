/* Execute the shipped collector against display-list doubles, not Skyrim. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {compileClass,types:{MovieClip,TextField,TextFormat}}=require('./as2-title-harness-r17.cjs');
TextField.prototype.getNewTextFormat=function(){return this.getTextFormat()};
for(const kind of ['startmenu','journalmenu','loadingmenu','messageboxmenu']){
 const host=new MovieClip(null,'root',0),owner={host,kind,driver:host.createEmptyMovieClip('driver',32000),live:{passive(n){n.enabled=false;n.hitTestDisable=true;}}};
 const menu=host.createEmptyMovieClip('Menu_mc',1),panel=menu.createEmptyMovieClip('panel',1);
 const frame=panel.createEmptyMovieClip('border',1);frame.__OuroborosStableArt=true;
 const fill=panel.createEmptyMovieClip('fill',2);fill.__crSurfaceBox={x:0,y:0,w:300,h:200};
 const field=panel.createTextField('textField',3,12,14,200,32);field.text='Original native label';field._alpha=83;field._rotation=0;
 const leaf=panel.createEmptyMovieClip('content',4);leaf.createTextField('label',1,0,0,100,20).text='Independent content';
 const context={MovieClip,TextField,TextFormat,Math,Number,String,Array,isNaN,getTimer:()=>0,OuroborosTheme:{clip:n=>n instanceof MovieClip,text:n=>n instanceof TextField}};
 vm.createContext(context);vm.runInContext(compileClass(fs.readFileSync(path.join(__dirname,'../authoring/theme/OuroborosFogReveal.as'),'utf8'),'OuroborosFogReveal'),context);
 const effect=new context.OuroborosFogReveal(owner,true);effect.scopeName='all';effect.collect(host,0);
 assert.equal(effect.nodes.length,1,'Complete changing panel is one mask');
 assert.equal(effect.nodes[0].target,panel);assert(panel.mask);
 assert.equal(field._alpha,83,'Original native text participates through its parent');
 assert.equal(fill.mask,undefined);assert.equal(frame.mask,undefined);
 effect.stop();assert.equal(panel.mask,null);
 // Real wallpaper still forces a mixed container to collect just UI leaves.
 const wallpaper=panel.createEmptyMovieClip('worldWallpaper',6);wallpaper.__OuroborosBackdrop=true;
 effect.collect(panel,0);assert(effect.nodes.some(n=>n.target===frame));assert(effect.nodes.some(n=>n.target===fill));
 assert(!effect.nodes.some(n=>n.target===wallpaper||n.target===panel));
 const clone=effect.nodes.find(n=>n.sourceText===field);assert(clone);assert.equal(clone.target.label.text,field.text);assert.equal(field._alpha,0);
 effect.stop();assert.equal(field._alpha,83);effect.add(panel);assert.equal(effect.nodes.length,0);
 wallpaper.removeMovieClip();
 // A changing button is a complete unit, even when its own fill/halo is marked art.
 const control=panel.createEmptyMovieClip('button',12);control.__OuroborosTransientControl=true;
 control.__OuroborosComponent=true;control.__OuroborosPersistentNav=true;
 control.createEmptyMovieClip('plate',1).__OuroborosStableArt=true;
 control.createTextField('label',2,0,0,100,20).text='LOAD';
 effect.scopeName='journal-content';effect.collect(control,0);assert.equal(effect.nodes.length,0);
 effect.scopeName='all';effect.collect(control,0);assert.equal(effect.nodes.length,1);assert.equal(effect.nodes[0].target,control);
 effect.stop();assert.equal(control.mask,null);

}
console.log('PASS: shipped AS2 collector includes panel paper with changing frames, excludes real wallpaper ancestors, animates independent/mixed text and restores native fields in four menu types');
