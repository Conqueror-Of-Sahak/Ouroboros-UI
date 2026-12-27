"""Install the generated full-image masters without resampling or pixel edits."""
from pathlib import Path
import hashlib, json, shutil
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
GENERATED=ROOT.parents[1]/'generated_images'
THEME=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2'
INVENTORY=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'

def main():
    data=json.loads((ROOT/'authoring/background-generation-r75.json').read_text())
    catalogue=json.loads((ROOT/'authoring/book-cover-variants.json').read_text())
    records=[]
    for entry in data['assets']:
        source=GENERATED/entry['source']
        if not source.is_file():
            # An unpacked source release already owns its generated masters.
            continue
        target=entry['target']
        material=target.endswith('-material.png') and target!='black-leather-r62.png'
        paths=[INVENTORY/'book-covers'/target] if material else [THEME/target]
        if target in ('black-leather-r62.png','main-world-r62.png'):
            peer=INVENTORY/'concepts-v2'/target
            if peer.exists():paths.append(peer)
        if target=='black-leather-r62.png':paths.append(INVENTORY/'book-covers/ash-silver-material.png')
        with Image.open(source) as image:
            width,height=image.size;mode=image.mode
        assert max(width,height)<=2560 and width>=1600
        digest=hashlib.sha256(source.read_bytes()).hexdigest()
        for destination in paths:
            destination.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(source,destination)
            assert hashlib.sha256(destination.read_bytes()).hexdigest()==digest
            records.append({'path':destination.relative_to(ROOT).as_posix(),'width':width,'height':height,'sha256':digest})
        for variant in catalogue['variants']:
            if variant['material']['asset'].endswith('/'+target) or (target=='black-leather-r62.png' and variant['id']=='ash-silver'):
                variant['material'].update(width=width,height=height,mode=mode,sourceRect=[0,0,width,height],sha256=digest,generated_source_filename=source.name,native_resolution_preserved=True)
        entry.update(width=width,height=height,sha256=digest,installed=[p.relative_to(ROOT).as_posix() for p in paths])
    catalogue['rendering']['materialExposure']='R75 freshly generated full-image masters. Each surface uses one proportionally fitted image; no tile, mirror or repeat.'
    (ROOT/'authoring/book-cover-variants.json').write_text(json.dumps(catalogue,indent=2)+'\n')
    (ROOT/'authoring/background-generation-r75.json').write_text(json.dumps(data,indent=2)+'\n')
    (ROOT/'docs/qa-r75/backgrounds.json').write_text(json.dumps({'revision':75,'resampled':False,'tiled':False,'records':records},indent=2)+'\n')
    print('Installed',len(records),'full-image background owners without raster edits')

if __name__=='__main__':main()
