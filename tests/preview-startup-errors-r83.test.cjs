'use strict';
// Execute each shipped bootstrap and the packaging template in memory.
// These are lifecycle/error-classification tests, not a browser resize-loop test.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const notification = 'ResizeObserver loop completed with undelivered notifications.';
const sources = ['Silver', 'Crimson'].map(edition => ({
 name: edition + ' delivered preview',
 text: fs.readFileSync(path.join(root, 'PC-Preview', 'Ouroboros_' + edition + '_Fix62_PC_Preview.html'), 'utf8')
}));
// Read the Python literal without importing or running the packager.
const template = execFileSync('python3', ['-c',
 'import ast, pathlib, sys\n' +
 'tree = ast.parse(pathlib.Path(sys.argv[1]).read_text())\n' +
 'for node in tree.body:\n' +
 ' if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "STARTUP_SCRIPT" for t in node.targets):\n' +
 '  print(ast.literal_eval(node.value), end="")\n' +
 '  break\n' +
 'else: raise SystemExit("STARTUP_SCRIPT is missing")\n',
 path.join(root, 'authoring', 'package_preview.py')], {encoding: 'utf8'});
sources.push({name: 'packaging template', text: template});

function bootstrap(text, alreadyReady = false) {
 const match = text.match(/<script id="preview-startup">([\s\S]*?)<\/script>/);
 assert(match, 'the exact startup script must exist');
 const nodes = {
  previewStartup: {hidden: false},
  previewStartupTitle: {textContent: 'Loading'},
  previewStartupText: {textContent: 'Waiting for modules'}
 };
 const listeners = new Map(), warnings = [];
 const window = {
  __previewDelivery: {ready: true},
  addEventListener(type, listener) {
   const handlers = listeners.get(type) || [];
   handlers.push(listener);
   listeners.set(type, handlers);
  }
 };
 vm.runInNewContext(match[1], {
  window,
  document: {getElementById: id => nodes[id]},
  console: {warn: message => warnings.push(message)}
 }, {timeout: 1000});
 if (alreadyReady) window.__previewReady();
 return {
  window, nodes, warnings,
  emit(type, event) {
   assert(listeners.has(type), type + ' listener must remain registered');
   for (const listener of listeners.get(type)) listener(event);
  }
 };
}

function assertFatal(app, message) {
 assert.equal(app.window.__previewStartup.failed, true);
 assert.equal(app.nodes.previewStartup.hidden, false);
 assert.equal(app.nodes.previewStartupTitle.textContent, 'The preview could not finish loading');
 assert(app.nodes.previewStartupText.textContent.includes(message));
 app.window.__previewReady();
 assert.equal(app.nodes.previewStartup.hidden, false, 'ready cannot erase a real failure');
}

for (const {name, text} of sources) {
 test(name + ': native resize notification is nonfatal before and after ready', () => {
  for (const alreadyReady of [false, true]) {
   for (const error of [null, undefined]) {
    const app = bootstrap(text, alreadyReady);
    app.emit('error', {message: notification, error});
    assert.equal(app.window.__previewStartup.failed, false);
    assert.equal(app.window.__previewStartup.ready, alreadyReady);
    assert.equal(app.nodes.previewStartup.hidden, alreadyReady);
    assert.deepEqual(app.warnings, [notification], 'the notification remains recorded');
    app.window.__previewReady();
    assert.equal(app.nodes.previewStartup.hidden, true, 'normal readiness still completes');
   }
  }
 });

 test(name + ': the same message with a real Error remains fatal', () => {
  for (const alreadyReady of [false, true]) {
   const app = bootstrap(text, alreadyReady);
   app.emit('error', {message: notification, error: new Error(notification)});
   assertFatal(app, notification);
   assert.deepEqual(app.warnings, []);
  }
 });

 test(name + ': ordinary errors remain fatal, including events without an Error object', () => {
  const message = 'Required preview module failed to initialize';
  for (const alreadyReady of [false, true]) {
   for (const error of [null, new Error(message)]) {
    const app = bootstrap(text, alreadyReady);
    app.emit('error', {message, error});
    assertFatal(app, message);
    assert.deepEqual(app.warnings, []);
   }
  }
 });

 test(name + ': rejected promises remain fatal even with the resize notification text', () => {
  for (const alreadyReady of [false, true]) {
   const app = bootstrap(text, alreadyReady);
   app.emit('unhandledrejection', {reason: new Error(notification)});
   assertFatal(app, notification);
   assert.deepEqual(app.warnings, []);
  }
 });

 test(name + ': a later resize notification cannot clear a genuine startup failure', () => {
  const message = 'Cannot decode required preview artwork';
  for (const alreadyReady of [false, true]) {
   const app = bootstrap(text, alreadyReady);
   app.window.__previewFailure(message);
   app.emit('error', {message: notification, error: null});
   assertFatal(app, message);
   assert.deepEqual(app.warnings, [notification]);
  }
 });
}
