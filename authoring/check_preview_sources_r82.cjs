'use strict';
// Parse every shipping preview script and verify named bundled source owners.
// This is source validation, not a browser execution test.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const preview = path.join(root, 'PC-Preview');
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
const errors = [];
const inheritedFile = 'authoring/preview-inherited-transforms-r82.json';
const inherited = JSON.parse(fs.readFileSync(path.join(root, inheritedFile), 'utf8'));
if (inherited.revision !== 82 || inherited.baselineRevision !== 81) errors.push({invalidInheritedTransformManifest: true});
const inheritedOwners = new Map();
for (const row of inherited.entries) {
  if (inheritedOwners.has(row.source)) errors.push({duplicateInheritedTransformOwner: row.source});
  inheritedOwners.set(row.source, row);
}
const dialogueRoot = path.join(root, 'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue');
const dialogueSource = path.join(dialogueRoot, 'book-cover-data.js');
const dialogueRaw = fs.readFileSync(dialogueSource, 'utf8');
const references = new Map();
function r81References(text) {
  const found = new Set();
  for (const match of text.matchAll(/r81\/[\w-]+\.png/g)) {
    let start = match.index;
    while (start > 0 && /[\w./-]/.test(text[start - 1])) start--;
    found.add(text.slice(start, match.index + match[0].length));
  }
  return found;
}
function checkReference(file, reference, resolved) {
  const relative = path.relative(root, resolved).split(path.sep).join('/');
  if (relative.startsWith('../') || path.isAbsolute(relative) || !fs.existsSync(resolved)) {
    errors.push({file, missingPngReference: reference, resolvedPath: relative});
    return null;
  }
  const raw = fs.readFileSync(resolved);
  references.set(`${file}:${reference}:${relative}`, {file, reference, resolvedPath: relative, sha256: hash(raw)});
  return raw;
}
function dialogueReference(reference, assets) {
  const mapped = assets[reference] || assets[reference.replace(/^assets\//, '')];
  return mapped ? path.resolve(preview, mapped) : reference.startsWith('../runtime/') ? path.resolve(preview, reference) : path.resolve(dialogueRoot, reference);
}
const EMBEDDED = /<script\b(?=[^>]*\bid="embedded")[^>]*>[\s\S]*?<\/script>/g;
let standalone = 0;
for (const name of fs.readdirSync(preview).filter(n => n.endsWith('.js')).sort()) {
  try {
    new vm.Script(fs.readFileSync(path.join(preview, name), 'utf8'), {filename: name});
    standalone++;
  } catch (e) { errors.push({file: name, error: e.message}); }
}
const editions = [];
for (const edition of ['Silver', 'Crimson']) {
  const name = `Ouroboros_${edition}_Fix62_PC_Preview.html`;
  const html = fs.readFileSync(path.join(preview, name), 'utf8');
  const rows = [];
  let scripts = 0, embeddedCount = 0, embeddedPayload;
  for (const match of html.matchAll(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    const [, tag, attrs, body] = match;
    const owner = /\bdata-(?:preview-source|r37-light)="([^"]+)"/.exec(attrs);
    if (tag === 'script' && /\bid="embedded"/.test(attrs)) {
      embeddedCount++;
      try { embeddedPayload = JSON.parse(body); }
      catch (e) { errors.push({file: name, invalidEmbeddedJson: e.message}); }
    }
    if (tag === 'script' && body.trim() && !/\btype="(?:application\/json|importmap)"/.test(attrs)) {
      try { new vm.Script(body, {filename: `${name}:block-${scripts + 1}`}); scripts++; }
      catch (e) { errors.push({file: name, owner: owner?.[1], error: e.message}); }
    }
    if (!owner) continue;
    const local = path.join(preview, owner[1]);
    if (!fs.existsSync(local)) { errors.push({file: name, missingSource: owner[1]}); continue; }
    const raw = fs.readFileSync(local, 'utf8');
    const expected = tag === 'script' ? raw.replace(/<\/script/g, '<\\/script') : raw;
    const preserved = inheritedOwners.get(owner[1]);
    let comparison = 'current-source';
    if (preserved) {
      comparison = 'exact-inherited-R81-pair';
      if (preserved.type !== tag || preserved.sourceSha256 !== hash(raw) || preserved.editionBodySha256?.[edition] !== hash(body)) {
        errors.push({file: name, changedInheritedTransformPair: owner[1], sourceSha256: hash(raw), bodySha256: hash(body)});
      }
    } else if (body.trim() !== expected.trim()) errors.push({file: name, staleBundledSource: owner[1]});
    const declared = /\bdata-sha256="([^"]+)"/.exec(attrs);
    if (declared && declared[1] !== hash(raw)) errors.push({file: name, staleDeclaredHash: owner[1]});
    rows.push({source: owner[1], type: tag, sha256: hash(raw), bodySha256: hash(body), comparison});
  }
  for (const source of inheritedOwners.keys()) if (rows.filter(row => row.source === source).length !== 1) errors.push({edition, requiredSingleInheritedOwner: source});
  for (const name of ['concept-world-r62.css', 'concept-system-r62.css', 'fix61-magic.js']) {
    if (rows.filter(r => r.source === name).length !== 1) errors.push({edition, requiredSingleOwner: name});
  }
  if (!html.includes(`<title>Ouroboros UI R82 — ${edition}</title>`)) errors.push({edition, staleDocumentTitle: true});
  const embeddedScripts = [];
  if (embeddedCount !== 1) errors.push({edition, embeddedOwnerCount: embeddedCount});
  if (embeddedPayload) {
    const embedded = embeddedPayload.dialogue?.js?.['book-cover-data.js'];
    if (embedded !== dialogueRaw) errors.push({edition, staleEmbeddedRuntimeScript: 'dialogue.js/book-cover-data.js'});
    if (typeof embedded === 'string') {
      try { new vm.Script(embedded, {filename: `${name}:dialogue/book-cover-data.js`}); }
      catch (e) { errors.push({edition, invalidEmbeddedRuntimeScript: e.message}); }
      embeddedScripts.push({owner: 'dialogue.js/book-cover-data.js', source: path.relative(root, dialogueSource).split(path.sep).join('/'), sha256: hash(embedded), matchesRuntime: embedded === dialogueRaw});
      try {
        const assignment = /window\.OuroborosSpeechBookData=(\{[\s\S]*\});\s*$/.exec(embedded);
        if (!assignment) throw new Error('Missing dialogue book metadata assignment');
        const metadata = JSON.parse(assignment[1]), assets = embeddedPayload.dialogue.assets;
        for (const [role, descriptor] of [...Object.entries(metadata.materials), ['frame', metadata.frame]]) {
          const resolved = dialogueReference(descriptor.asset, assets);
          const png = checkReference(name, descriptor.asset, resolved);
          if (!png) continue;
          if (png.length < 24 || png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' || png.readUInt32BE(16) !== descriptor.width || png.readUInt32BE(20) !== descriptor.height || hash(png) !== descriptor.sha256) {
            errors.push({edition, staleEmbeddedPngMetadata: role, reference: descriptor.asset});
          }
        }
        for (const reference of r81References(JSON.stringify(embeddedPayload.dialogue))) checkReference(name, reference, dialogueReference(reference, assets));
      } catch (e) { errors.push({edition, invalidDialogueAssetReferences: e.message}); }
    }
    const other = {...embeddedPayload}; delete other.dialogue;
    for (const reference of r81References(JSON.stringify(other))) checkReference(name, reference, path.resolve(preview, reference));
  }
  editions.push({edition, executableBlocksParsed: scripts, namedSources: rows.length, inheritedTransformsVerified: rows.filter(row => row.comparison === 'exact-inherited-R81-pair').length, embeddedScripts, sources: rows, sha256: hash(html)});
}
for (const name of fs.readdirSync(preview).filter(n => /\.(?:js|css|html)$/.test(n))) {
  const text = fs.readFileSync(path.join(preview, name), 'utf8').replace(EMBEDDED, '');
  for (const reference of r81References(text)) checkReference(name, reference, path.resolve(preview, reference));
}
const report = {revision: 82, standaloneScriptsParsed: standalone, inheritedTransformManifest: inheritedFile, inheritedTransformManifestSha256: hash(fs.readFileSync(path.join(root, inheritedFile))), editions, resolvedPngReferences: [...references.values()], errors, passed: errors.length === 0, browserExecuted: false};
const output = path.join(root, 'docs/qa-r82/preview-script-checks.json');
fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({standalone, editions: editions.map(({edition, executableBlocksParsed, namedSources}) => ({edition, executableBlocksParsed, namedSources})), errors, passed: report.passed}, null, 2));
process.exitCode = errors.length ? 1 : 0;
