const test=require('node:test'),assert=require('node:assert/strict');
const fixture=require('./as2-title-harness-r17.cjs');
test('reference backdrop stays steady during logo reveal; ambient reflection is independent of morph timing',()=>{
 const f=fixture();f.advance(1000);assert.equal(f.title.fogLayers.length,0);assert(f.title.realFog.Reflection);
 assert(!f.title.morph.nodes.some(n=>n.target===f.title.referenceBack));
 const time=f.title.fogTime;f.title.elapsed=60000;f.title.paint();assert.equal(f.title.fogTime,time);
 assert.equal(f.title.realFog._visible,true);
});
test('title backdrop remains steady while only the prompt morphs away',()=>{
 const f=fixture();f.advance(6500);f.title.press('key:13');
 assert(f.title.morph.nodes.every(n=>n.target===f.title.prompt));
 f.advance(300);assert.equal(f.title.referenceBack._alpha,100);assert(f.title.prompt._alpha>0&&f.title.prompt._alpha<100);
 assert(f.title.letters._visible);
 f.title.release('key:13');f.advance(800);
 assert.equal(f.title.phase,'entering');assert.equal(f.title.referenceBack._visible,false);assert.equal(f.title.realFog._visible,false);
});
test('actual AS2 title hides native controls before its first paint, preserves the menu fog owner',()=>{
 const f=fixture();assert.equal(f.menu.MainList._visible,false);
 assert.equal(f.host.__OuroborosBeginExternalExit,f.callback);
 assert.equal(f.title.pivot._x,640);assert.equal(f.title.pivot._y,198.68119);
 assert.equal(f.title.prompt._visible,false);assert.equal(f.title.blocked(),true);
 f.advance(33);assert.equal(f.title.loaded,true);
 // R78 already uses a local opacity reveal, without a vector mist mask.
 assert.equal(f.title.letters.mask??null,null);
 assert(f.title.letters._alpha>0&&f.title.letters._alpha<100);
 assert.equal(f.title.letters._alpha,100*f.cues.pose(f.title.elapsed).fog);
 assert.equal(f.title.morph.nodes[0].localFade,true);
 assert.equal(f.title.morph.nodes[0].target,f.title.letters);
});
test('title keeps reference placement and stays fixed while fog forms it over four seconds; prompt appears at six',()=>{
 const f=fixture();f.advance(33);let last=0;
 for(let t=0;t<=30000;t+=100){f.title.elapsed=t;f.title.paint();assert.equal(f.title.pivot._x,640);assert.equal(f.title.pivot._y,198.68119);assert.equal(f.title.pivot._xscale,100);const fog=f.cues.pose(t).fog;assert(fog>=last);last=fog;}
 assert.equal(f.cues.pose(2000).fog,.5);assert.equal(f.cues.pose(4000).fog,1);
 f.title.elapsed=6000;f.advance(33);assert.equal(f.title.phase,'ready');assert.equal(f.title.prompt._visible,true);
 assert.equal(f.title.menuLogo._visible,false);
});
test('held start key, repeats and release are consumed; native controls appear through their own entry morph',()=>{
 const f=fixture();f.advance(27000);
 assert(f.title.input({value:'keyDown',navEquivalent:'enter'}));f.advance(1500);
 assert.equal(f.title.phase,'exiting');assert.equal(f.menu.MainList._visible,false);
 assert(f.title.input({value:'keyHold',navEquivalent:'enter'}));assert.equal(f.title.phase,'exiting');
 assert(f.title.input({value:'keyUp',navEquivalent:'enter'}));f.advance(33);
 assert.equal(f.title.phase,'entering');assert.equal(f.menu.MainList._visible,true);
 assert.equal(f.menu.VersionText._visible,false,'originally hidden fields stay hidden');
 assert.equal(f.owner.fog.active,false);assert.equal(f.title.blocked(),true);
 f.advance(500);assert.equal(f.title.phase,'entering');assert.equal(f.title.blocked(),true);f.advance(600);
 assert.equal(f.title.phase,'menu');assert.equal(f.title.input({value:'keyDown'}),false);
 assert.equal(f.keyListeners.size,0);assert.equal(f.mouseListeners.size,0);
 assert.equal(f.host.__OuroborosTitleActive,false);
});
test('early press skips animation only; controller button starts after release, analog motion does not',()=>{
 const f=fixture();f.advance(200);
 f.title.input({value:'keyDown',navEquivalent:'left_stick'});assert.equal(f.title.phase,'forming');
 f.title.input({value:'keyDown',navEquivalent:'gamepad_a'});assert.equal(f.title.phase,'ready');
 f.title.input({value:'keyDown',navEquivalent:'gamepad_a'});f.advance(300);assert.equal(f.title.phase,'ready');
 f.title.input({value:'keyUp',navEquivalent:'gamepad_a'});
 f.title.input({value:'keyDown',navEquivalent:'gamepad_a'});assert.equal(f.title.phase,'exiting');
});
test('failed title artwork keeps a readable fallback and mouse can still open the menu; unload cleans listeners',()=>{
 const f=fixture(true);f.advance(27000);assert(f.title.pivot.Fallback);assert.equal(f.title.phase,'ready');
 const listener=[...f.mouseListeners][0];listener.onMouseDown();f.advance(700);listener.onMouseUp();f.advance(33);
 assert.equal(f.title.phase,'entering');f.title.dispose();
 assert.equal(f.keyListeners.size,0);assert.equal(f.mouseListeners.size,0);
 assert.equal(f.host.__OuroborosTitleActive,false);assert.equal(f.notifications.at(-1),false);
});

test('releasing a second key cannot unlock while the start key is held',()=>{
 const f=fixture();f.advance(27000);
 f.title.input({value:'keyDown',code:13});f.title.input({value:'keyDown',code:65});
 f.title.input({value:'keyUp',code:65});f.advance(1000);
 assert.equal(f.title.phase,'exiting');assert.equal(f.title.held,true);
 f.title.input({value:'keyUp',code:13});f.advance(33);assert.equal(f.title.phase,'entering');
});
test('the title adopts first-paint visibility and remembers controls made ready later by the native timeline',()=>{
 const f=fixture();f.menu.MainList.__OuroborosTitleVisible=false;
 f.menu.MainList._visible=true;f.title.hold();assert.equal(f.menu.MainList._visible,false);
 f.title.restore();assert.equal(f.menu.MainList._visible,true);assert.equal(f.menu.VersionText._visible,false);
});

test('real fog and navigation input decorators remain one stable chain through hundreds of title/menu frames',()=>{
 const f=fixture();let calls=0,last;
 f.menu.currentState='Main';f.menu.ShouldProcessInputs=true;
 f.menu.handleInput=function(event){calls++;last=event;return 19};
 f.mainInput.input(f.menu,f.menu);f.fogInput.wrapInput(f.menu);const first=f.menu.handleInput;
 for(let i=0;i<600;i++){f.mainInput.input(f.menu,f.menu);f.fogInput.wrapInput(f.menu);assert.equal(f.menu.handleInput,first)}
 assert.equal(f.menu.handleInput({value:'keyDown',code:13,navEquivalent:'enter'}),true);assert.equal(calls,0);
 f.menu.handleInput({value:'keyUp',code:13,navEquivalent:'enter'});f.title.phase='menu';f.host.__OuroborosTitleActive=false;
 const up={value:'keyDown',code:38,navEquivalent:'up'};
 assert.equal(f.menu.handleInput(up),19);assert.equal(calls,1);assert.equal(last.navEquivalent,'left');assert.equal(up.navEquivalent,'up');
 // A genuinely replaced native handler still gets the two decorators once.
 f.menu.handleInput=function(){calls++;return 27};f.fogInput.wrapInput(f.menu);f.mainInput.input(f.menu,f.menu);const replacement=f.menu.handleInput;
 for(let i=0;i<600;i++){f.fogInput.wrapInput(f.menu);f.mainInput.input(f.menu,f.menu);assert.equal(f.menu.handleInput,replacement)}
 assert.equal(f.menu.handleInput(up),27);assert.equal(calls,2);
});

test('a rendering hitch cannot lengthen the six-second intro',()=>{
 const f=fixture();f.advance(33);f.setNow(6033);f.title.tick();
 assert.equal(f.title.phase,'ready');assert.equal(f.title.prompt._visible,true);
 assert(f.title.elapsed>=6000);
});

test('Ouroboros forms only after Skyrim; the prompt waits for both',()=>{
 const f=fixture();f.advance(3900);assert.equal(f.title.brand._visible,false);assert.equal(f.title.prompt._visible,false);
 f.advance(400);assert.equal(f.title.brand._visible,true);
 assert.equal(f.title.brand.mask??null,null);assert.equal(f.title.letters.mask??null,null);
 assert.equal(f.title.letters._alpha,100,'Skyrim is fully formed before the brand');
 assert.equal(f.title.brand._alpha,15.625,'brand opacity is 25% through its 1.2-second eased reveal');
 assert.equal(f.title.brandMorph.nodes[0].localFade,true);assert.equal(f.title.prompt._visible,false);
 f.advance(1000);assert.equal(f.title.brand.mask??null,null);assert.equal(f.title.brand._alpha,100);
 assert.equal(f.title.brandMorph.nodes.length,0);assert.equal(f.title.prompt._visible,false);
 f.advance(800);assert.equal(f.title.prompt._visible,true);
 f.title.press('key:13');assert(f.title.morph.nodes.some(n=>n.target===f.title.prompt));assert(!f.title.morph.nodes.some(n=>n.target===f.title.brand));
});
test('title gamepad prompt follows connectivity without changing native input bindings',()=>{
 const f=fixture();let connected=true;f.host.__OuroborosTitleGamepadConnected=()=>connected;
 f.advance(6500);assert.equal(f.title.prompt.Copy.text,'Press A to start');
 connected=false;f.advance(33);assert.equal(f.title.prompt.Copy.text,'Press a key to start');
 assert.equal(f.host.__OuroborosBeginExternalExit,f.callback);
});
