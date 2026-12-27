'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const spec = JSON.parse(fs.readFileSync(path.join(root, 'build-tools/FixedPackage.json'), 'utf8'));
const hud = path.join(root, 'runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD');
const groups = spec.installer.groups;
const execute = (context, file) => vm.runInContext(fs.readFileSync(file, 'utf8'), context, {filename: file});
const selectedFile = (group, choice, relative = group.script) => path.join(root, spec.installer.source, choice.source, relative);
const makeContext = () => vm.createContext({window: {OuroborosHUDOptions: {retained: 'unchanged'}}});

test('the shipped builder and launcher accept the same version as the actual runtime manifest', () => {
  const builder = fs.readFileSync(path.join(root, 'Build-AIO.ps1'), 'utf8');
  const guards = [...builder.matchAll(/\$packageManifest\.version\s+-ne\s+'([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(guards, [spec.version], 'stale builder guard would reject this update before compilation');
  const launcher = fs.readFileSync(path.join(root, 'RUN-ME.bat'), 'utf8').split(/\r?\n/);
  for (const prefix of ['title ', 'echo ']) assert(launcher.includes(prefix + 'Ouroboros UI - ' + spec.version));
});

function scaleformLayout(file) {
  const zlib=require('node:zlib'),bytes=fs.readFileSync(file);
  const data=bytes.subarray(0,3).toString()==='CWS'?zlib.inflateSync(bytes.subarray(8)):bytes.subarray(8);
  let p=Math.ceil((5+4*(data[0]>>3))/8)+4,layout;
  while(p<data.length){
    const h=data.readUInt16LE(p);p+=2;const code=h>>6;let n=h&63;if(n===63){n=data.readUInt32LE(p);p+=4;}
    const body=data.subarray(p,p+n);p+=n;
    if(code===12){
      assert.equal(body[0],0x96);const count=body.readUInt16LE(1),push=body.subarray(3,3+count),strings=[];
      for(let i=0;i<push.length;){assert.equal(push[i++],0);const end=push.indexOf(0,i);assert(end>=i);strings.push(push.toString('utf8',i,end));i=end+1;}
      assert.deepEqual([...body.subarray(3+count)],[0x1d,0x07,0]);
      assert.equal(strings.length,2);assert.equal(strings[0],'__OuroborosHUDLayout');layout=strings[1];
    }else assert([0,1].includes(code),'layout metadata must contain no artwork or callbacks');
  }
  return layout;
}

test('each FOMOD layout installs matching passive Scaleform metadata, independent of both materials',()=>{
  assert.equal(scaleformLayout(path.join(root,'runtime/15-Ouroboros-Menu-Theme',groups[0].movie)),'bars');
  for(const layout of groups[0].options){
    const file=selectedFile(groups[0],layout,groups[0].movie);
    assert.equal(scaleformLayout(file),layout.id);
    assert.deepEqual(fs.readFileSync(file),Buffer.from(layout.movieBase64,'base64'));
    for(const material of groups[2].options)assert.equal(fs.existsSync(selectedFile(groups[2],material,groups[0].movie)),false);
  }
});

for (const layout of groups[0].options) {
  for (const character of groups[1].options) {
   for (const material of groups[2].options) {
    test(`FOMOD installs ${layout.id} + ${character.id} + ${material.id} independently`, () => {
      for (const reverseCopyOrder of [false, true]) {
        // Required-base defaults are replaced by independent option files.
        // Material never shares either HUD-choice target.
        const installed = new Map([
          [groups[0].script, path.join(hud, 'hud-layout-option.js')],
          [groups[1].script, path.join(hud, 'hud-artwork-option.js')],
          [groups[2].scripts[0], path.join(hud, 'material-option.js')],
        ]);
        const selected = [[groups[0], layout, groups[0].script],
                          [groups[1], character, groups[1].script],
                          [groups[2], material, groups[2].scripts[0]]];
        if (reverseCopyOrder) selected.reverse();
        for (const [group, choice, relative] of selected) installed.set(relative, selectedFile(group, choice, relative));
        const context = makeContext();
        execute(context, path.join(hud, 'hud-options.js'));
        for (const relative of [groups[0].script, groups[1].script, groups[2].scripts[0]]) execute(context, installed.get(relative));
        assert.equal(context.window.OuroborosHUDOptions.layout, layout.id);
        assert.equal(context.window.OuroborosHUDOptions.character, character.id);
        assert.equal(context.window.OuroborosCrimsonMaterial, material.id);
        assert.equal(context.window.OuroborosHUDOptions.retained, 'unchanged');
        const dialogueContext = makeContext();
        execute(dialogueContext, selectedFile(groups[2], material, groups[2].scripts[1]));
        assert.equal(dialogueContext.window.OuroborosCrimsonMaterial, material.id);
        const nativeSetting = fs.readFileSync(selectedFile(groups[2], material, groups[2].ini), 'utf8');
        assert.equal(nativeSetting, `[Material]\nTheme=${material.id}\n`);
        const preview=character.images[material.id];
        assert.ok(preview.startsWith(`fomod/images/fix62/${material.id}/`), 'preview matches selected material');
        const image = path.join(root, spec.installer.source, preview);
        assert.ok(fs.statSync(image).size > 24, 'selected artwork exists in installer');
        assert.deepEqual([...fs.readFileSync(image).subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
      }
    });
   }
  }
}

test('base supplies bars, dragon and Crimson before installer material overrides', () => {
  const context = makeContext();
  for (const file of ['hud-options.js', 'hud-layout-option.js', 'hud-artwork-option.js', 'material-option.js']) execute(context, path.join(hud, file));
  assert.equal(context.window.OuroborosHUDOptions.layout, 'bars');
  assert.equal(context.window.OuroborosHUDOptions.character, 'dragon');
  assert.equal(context.window.OuroborosCrimsonMaterial, 'crimson');
  assert.equal(context.window.OuroborosHUDOptions.retained, 'unchanged');
});

test('reselecting layout preserves the selected artwork', () => {
  const context = makeContext();
  context.window.OuroborosHUDOptions.character = 'kawa';
  for (const choice of groups[0].options) {
    execute(context, selectedFile(groups[0], choice));
    assert.equal(context.window.OuroborosHUDOptions.layout, choice.id);
    assert.equal(context.window.OuroborosHUDOptions.character, 'kawa');
  }
});

test('reselecting artwork preserves the selected layout', () => {
  const context = makeContext();
  context.window.OuroborosHUDOptions.layout = 'orb';
  for (const choice of groups[1].options) {
    execute(context, selectedFile(groups[1], choice));
    assert.equal(context.window.OuroborosHUDOptions.character, choice.id);
    assert.equal(context.window.OuroborosHUDOptions.layout, 'orb');
  }
});

test('reselecting material preserves both HUD choices and custom settings', () => {
  const context = makeContext();
  context.window.OuroborosHUDOptions.layout = 'orb';
  context.window.OuroborosHUDOptions.character = 'kawa';
  for (const choice of groups[2].options) {
    execute(context, selectedFile(groups[2], choice, groups[2].scripts[0]));
    assert.equal(context.window.OuroborosCrimsonMaterial, choice.id);
    assert.equal(context.window.OuroborosHUDOptions.layout, 'orb');
    assert.equal(context.window.OuroborosHUDOptions.character, 'kawa');
    assert.equal(context.window.OuroborosHUDOptions.retained, 'unchanged');
  }
});
