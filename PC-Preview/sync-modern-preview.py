#!/usr/bin/env python3
"""Synchronize audited local source modules into both standalone HTML entries.
The embedded JSON runtime/HUD payload is deliberately not rewritten here.
"""
from pathlib import Path
import hashlib,json,re,importlib.util
spec=importlib.util.spec_from_file_location("preview_source_sync",Path(__file__).resolve().parent.parent/"authoring/update_party_header.py")
source_sync=importlib.util.module_from_spec(spec);spec.loader.exec_module(source_sync)
ROOT=Path(__file__).resolve().parent
m=json.loads((ROOT.parent/'authoring/modern-arpg-assets.json').read_text())
p=ROOT/'modern-arpg.js';s=p.read_text();s=re.sub(r'/\* modern-arpg-manifest:start \*/.*?/\* modern-arpg-manifest:end \*/',lambda _: '/* modern-arpg-manifest:start */'+json.dumps(m,separators=(',',':'))+'/* modern-arpg-manifest:end */',s,flags=re.S);p.write_text(s)
pattern=re.compile(r'<(?P<tag>script|style)\b(?P<attrs>[^>]*data-preview-source="(?P<name>[^"]+)"[^>]*)>(?P<body>.*?)</(?P=tag)>',re.S)
for path in [ROOT/'Ouroboros_Silver_Fix62_PC_Preview.html']:
 text=path.read_text();before=len(pattern.findall(text));seen=set()
 def replace(match):
  name=match.group('name');file=ROOT/name
  if name not in {'fix61-magic.js', 'fix61-preview-launch.js', 'fix46-controls.js', 'loading-reveal-r42.js', 'modern-arpg.js', 'character-stats-overlay.js', 'inventory-tooltip-art.js', 'reference-layout-r34.js', 'unified-menu-r44.js', 'book-cover-backgrounds.js', 'inventory-inspect-r57.js', 'modern-arpg.css','item-model-bridge.js','item-details-r61.js','concept-art-r62.js','concept-art-r62.css','concept-inventory-r62.js','concept-inventory-r62.css','concept-system-r62.js','concept-system-r62.css','concept-world-r62.js','concept-world-r62.css','concept-tooltip-r63.js','concept-tooltip-r63.css','edge-review-r64.js','edge-review-r64.css'} or not file.is_file():return match.group(0)
  if name in seen:return ''
  seen.add(name);body=file.read_text();digest=hashlib.sha256(file.read_bytes()).hexdigest()
  return f'<{match.group("tag")} data-preview-source="{name}" data-sha256="{digest}">{body}\n</{match.group("tag")}>'
 text=pattern.sub(replace,text)
 blocks=[]
 for name,tag in [('modern-arpg.css','style'),('modern-arpg.js','script'),('item-model-bridge.js','script'),('item-details-r61.js','script'),('concept-art-r62.css','style'),('concept-inventory-r62.css','style'),('concept-system-r62.css','style'),('concept-world-r62.css','style'),('concept-art-r62.js','script'),('concept-inventory-r62.js','script'),('concept-system-r62.js','script'),('concept-world-r62.js','script'),('concept-tooltip-r63.css','style'),('concept-tooltip-r63.js','script'),('edge-review-r64.css','style'),('edge-review-r64.js','script')]:
  if name in seen:continue
  file=ROOT/name
  if not file.is_file():continue
  digest=hashlib.sha256(file.read_bytes()).hexdigest();blocks.append(f'<{tag} data-preview-source="{name}" data-sha256="{digest}">{file.read_text()}\n</{tag}>')
 if blocks:text=text.replace('</body>','\n'+'\n'.join(blocks)+'\n</body>')
 text=source_sync.sync_dialogue_payload(text,json.loads((ROOT.parent/'authoring/book-cover-variants.json').read_text()))
 payload_match=re.search(r'(<script id="embedded" type="application/json">)(.*?)(</script>)',text,re.S)
 payload=payload_match[2];a,b=source_sync.json_member_span(payload,'dialogue');ha,hb=source_sync.json_member_span(payload,'hud');hud=payload[ha:hb];dialogue=json.loads(payload[a:b])
 runtime=ROOT.parent/'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue'
 for name in re.findall(r'<link[^>]*href="([^"]+\.css)"',dialogue['html']):dialogue['css'][name]=(runtime/name).read_text()
 payload=payload[:a]+json.dumps(dialogue,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+payload[b:]
 pa,pb=source_sync.json_member_span(payload,'previewBuild');meta=json.loads(payload[pa:pb]);meta['version']='R68 Magic Navigation / Live Preview / Pedestal — Full Source';payload=payload[:pa]+json.dumps(meta,ensure_ascii=False,separators=(',',':'))+payload[pb:]
 ha,hb=source_sync.json_member_span(payload,'hud');assert payload[ha:hb]==hud,'Locked HUD payload changed'
 text=text[:payload_match.start(2)]+payload+text[payload_match.end(2):]
 path.write_text(text);print(path.name, 'synchronized',len(seen),'modules; added',len(blocks))
