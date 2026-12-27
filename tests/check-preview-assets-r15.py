"""Validate the delivered asset manifest, not a test-only asset() substitute."""
from pathlib import Path
import hashlib,json,re,sys
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
preview=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT/'PC-Preview'
config=json.loads((preview/'main-buttons-config-r14.js').read_text().split('window.OuroborosMainButtonsConfigR14=')[1].strip().rstrip(';'))
editions={'Ultra_Silver':'installer/options/material-ultra-silver',
          'Silver':'installer/options/material-crimson-silver',
          'Crimson':'runtime/10-Ouroboros-Inventory'}
report={'revision':'R15','result':'passed','editions':[]}
for edition,source in editions.items():
 text=(preview/f'Ouroboros_{edition}_Fix62_PC_Preview.html').read_text()
 data=json.loads(re.search(r'<script id="embedded" type="application/json">(.*?)</script>',text,re.S)[1])
 count=0
 for bundle in [data,data['hud'],data['dialogue']]:
  for name,url in bundle['assets'].items():
   if url.startswith('data:'):continue
   assert (preview/url).is_file(),f'{edition}: missing {name}: {url}'
   count+=1
 buttons=[]
 for b in config['buttons']:
  name=f"ouroboros_main_button_{b['key']}_pc.png"
  url=data['assets'].get(name)
  assert url,f'{edition}: unregistered button {name}'
  file=preview/url;original=ROOT/source/'SKSE/Plugins/GridInventory_ink'/name
  assert file.read_bytes()==original.read_bytes(),f'{edition}: altered native lettering {name}'
  with Image.open(file) as image:assert image.size==(800,200);image.load()
  buttons.append({'key':b['key'],'path':url,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()})
 assert data['previewBuild']['buttonAssetRevision']=='R15'
 report['editions'].append({'material':edition,'mapped_assets':count,'buttons':buttons})
print(json.dumps(report,indent=2))
