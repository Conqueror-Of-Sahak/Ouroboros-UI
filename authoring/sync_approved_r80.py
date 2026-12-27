#!/usr/bin/env python3
"""Embed current R85 modules in both complete previews without changing fixtures."""
from pathlib import Path
import re,json,hashlib
R=Path(__file__).resolve().parents[1];P=R/'PC-Preview'
modules={'fix47-surfaces.js','fix61-magic.js','inventory-art-catalog-r50.js','inventory-art-model-r50.js','inventory-restoration-r50.js','inventory-tooltip-art.js','concept-art-r62.css','modern-arpg.css','modern-arpg.js','fix61-preview-launch.js','original-assets-r81.js','book-cover-backgrounds.js','preview-core-r45.js','concept-world-r62.js','concept-system-r62.js','concept-tooltip-r63.js','inventory-inspect-r57.js','item-details-r61.js','item-model-bridge.js','nordic-frame-r71.js','concept-art-r62.js','concept-inventory-r62.js','concept-inventory-r62.css','inventory-navigation-r57.js','reference-layout-r34.js','fix34-reference.js','fix43-party.js','reference-controls34.js'}
# All R80 source files with tag ownership are known and stable. Optional names
# simply are absent; required controllers below must have one owner.
modules.update({'load-portal-r51.js','menu-interiors-r46.js','concept-world-r62.css','concept-system-r62.css'})
modules.add('loot-frames.js')
required={'original-assets-r81.js','load-portal-r51.js','fix61-preview-launch.js','preview-core-r45.js','concept-world-r62.js','concept-system-r62.js','concept-tooltip-r63.js','inventory-inspect-r57.js','item-details-r61.js','item-model-bridge.js','nordic-frame-r71.js','concept-art-r62.js','concept-inventory-r62.js','reference-layout-r34.js'}
required.add('loot-frames.js')
TAG=re.compile(r'<(?P<tag>script|style)\b(?P<attrs>[^>]*)>(?P<body>.*?)</(?P=tag)>',re.S)
dialogue_source='runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/book-cover-data.js'
dialogue_script=(R/dialogue_source).read_text()
def refresh_dialogue_metadata(body):
 """Replace one JSON string token; preserve every other embedded fixture byte."""
 payload=json.loads(body)
 old=payload['dialogue']['js']['book-cover-data.js']
 matches=list(re.finditer(r'(?<!\\)"book-cover-data\.js"\s*:\s*',body))
 assert len(matches)==1,'One embedded dialogue book metadata owner is required'
 start=matches[0].end();decoded,length=json.JSONDecoder().raw_decode(body[start:])
 assert decoded==old
 encoded=json.dumps(dialogue_script,ensure_ascii=False).replace('</','<\\/')
 updated=body[:start]+encoded+body[start+length:]
 payload['dialogue']['js']['book-cover-data.js']=dialogue_script
 assert json.loads(updated)==payload
 return updated,old!=dialogue_script
reports=[]
for edition in ['Silver','Crimson']:
 p=P/f'Ouroboros_{edition}_Fix62_PC_Preview.html';html=p.read_text();seen=set();embedded=[]
 def replace(m):
  if m['tag']=='script' and re.search(r'\bid="embedded"',m['attrs']):
   body,changed=refresh_dialogue_metadata(m['body'])
   embedded.append({'owner':'dialogue.js/book-cover-data.js','source':dialogue_source,'sha256':hashlib.sha256(dialogue_script.encode()).hexdigest(),'updated':changed})
   return f'<script{m["attrs"]}>{body}</script>'
  source=re.search(r'data-(?:preview-source|r37-light)="([^"]+)"',m['attrs'])
  if not source or source[1] not in modules:return m[0]
  name=source[1];assert name not in seen;seen.add(name);raw=(P/name).read_text();digest=hashlib.sha256(raw.encode()).hexdigest();attrs=re.sub(r'\sdata-sha256="[^"]*"','',m['attrs']);body=raw.replace('</script','<\\/script') if m['tag']=='script' else raw
  return f'<{m["tag"]}{attrs} data-sha256="{digest}">{body}</{m["tag"]}>'
 html=TAG.sub(replace,html);assert required<=seen,(edition,required-seen);assert len(embedded)==1,(edition,'embedded metadata owner count',len(embedded))
 for old in ('R79 Weathered Silver','R80 Approved Menu Source','R81 Original Menu Assets','R82 Approved Frame and Menu Layouts'):
  html=html.replace(old,'R85 Recessed Inventory and Menu Parity')
 html=re.sub(r'<title>.*?</title>',f'<title>Ouroboros UI R85 — {edition}</title>',html,count=1,flags=re.S)
 html=re.sub(r'(Fix\s*62\s*)R(?:82|83|84)\b',r'\1R85',html,flags=re.I)
 p.write_text(html);reports.append({'edition':edition,'modules':sorted(seen),'embeddedScripts':embedded,'sha256':hashlib.sha256(html.encode()).hexdigest(),'browserVerified':False})
out=R/'docs/qa-r85';out.mkdir(exist_ok=True,parents=True);(out/'preview-sync.json').write_text(json.dumps(reports,indent=2)+'\n');print('Updated both bundled previews:',len(seen),'modules each')
