const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const fixture=require('./as2-title-harness-r17.cjs');
const root=path.join(__dirname,'..');
test('audio waits for lettering; a stalled or jumping playback clock cannot drift',()=>{
 const f=fixture();let clock={status:1,ms:0};f.host.__OuroborosReadTitleClock=()=>clock;
 assert.equal(f.notifications.length,0);f.title.letters.__crLoaded=false;f.advance(900);
 assert.equal(f.notifications.length,0);assert.equal(f.title.elapsed,0);
 f.title.letters.__crLoaded=true;f.advance(33);assert(f.notifications.includes(true));
 f.advance(1000);assert.equal(f.title.elapsed,0);
 clock={status:2,ms:2688};f.advance(33);assert.equal(f.title.elapsed,2688);
 f.advance(3000);assert.equal(f.title.elapsed,2688);assert.equal(f.title.pivot._y,198.68119);
 clock={status:2,ms:25909};f.setNow(20000);f.title.tick();
 assert.equal(f.title.elapsed,25909);assert.equal(f.title.pivot._xscale,100);
 clock={status:2,ms:24000};f.advance(33);assert.equal(f.title.phase,'ready');
 assert.equal(f.title.prompt._visible,true);
});
test('skipping seeks sound and picture together and retries pending audio startup',()=>{
 const f=fixture();let available=false,seeks=[],clock={status:1,ms:0};
 f.host.__OuroborosReadTitleClock=()=>clock;
 f.host.__OuroborosSeekTitle=ms=>{seeks.push(ms);if(available)clock={status:1,ms};return available;};
 f.advance(33);f.title.press('key:13');f.advance(33);
 assert.equal(f.title.phase,'ready');assert.equal(f.title.elapsed,6000);assert.equal(f.title.skipSent,false);
 available=true;f.advance(33);assert.equal(f.title.skipSent,true);assert.equal(seeks.at(-1),6000);
 const count=seeks.length;clock={status:2,ms:6100};f.advance(1000);
 assert.equal(f.title.elapsed,6100);assert.equal(seeks.length,count);
 f.title.press('key:13');assert.equal(f.title.phase,'ready');
});
test('missing music falls back, completed soundtrack does not freeze the prompt',()=>{
 const f=fixture();let clock={status:0,ms:0};f.host.__OuroborosReadTitleClock=()=>clock;
 f.advance(27000);assert.equal(f.title.phase,'ready');
 clock={status:3,ms:30000,duration:30000};f.advance(33);const at=f.title.elapsed;
 f.advance(500);assert(f.title.elapsed>=at+499);assert.equal(f.title.phase,'ready');
});
test('game and browser evaluate the identical cue envelopes across the whole recording',()=>{
 const f=fixture(),sandbox={window:{},Math};vm.createContext(sandbox);
 vm.runInContext(fs.readFileSync(path.join(root,'PC-Preview/title-cues-r18.js'),'utf8'),sandbox);
 const js=sandbox.window.OuroborosTitleCues;
 for(let ms=0;ms<=40000;ms+=17){const a=f.cues.pose(ms),b=js.pose(ms);for(const key of Object.keys(a))assert.equal(a[key],b[key],ms+':'+key);}
 const cues=JSON.parse(fs.readFileSync(path.join(root,'authoring/audio/title-cues-r20.json')));
 assert.equal(js.pose(cues.reveal_ms).scale,1);
 assert.equal(js.pose(cues.ready_ms).y,360);assert.equal(js.pose(cues.ready_ms).scale,1);
});
