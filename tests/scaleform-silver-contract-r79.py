"""Check the final R79 main-menu library exports and compiled adapter references.

Reads the actual SWF records. This does not run a Scaleform renderer or Skyrim.
"""
from pathlib import Path
import hashlib
import json
import struct
import sys
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from swf import Movie,read_rect,read_matrix,tags
from build_book_cover_backgrounds import bitmap_sizes

BASE=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'
theme=Movie.read(BASE/'ouroboros_theme.swf')
compiled_code=b''.join(payload for code,payload in theme.tags)
definitions=[
    ('silver-main-plaque-r79','main-plaque.png',[0,521*20,0,941*20]),
    ('silver-main-underline-r79','divider.png',[0,2172*20,0,724*20]),
    ('silver-main-load-r79','main-load-chrome.png',[535*20,1470*20,170*20,755*20]),
]
records=[]
for scene,filename,bounds in definitions:
    assert scene.encode() in compiled_code,'Missing compiled theme reference: '+scene
    path=BASE/'concepts-v2'/(scene+'.swf')
    source=BASE/'r79'/filename
    with Image.open(source) as image:
        actual_bitmap=list(image.size)
    assert bitmap_sizes(path)==[actual_bitmap],(scene,bitmap_sizes(path),actual_bitmap)
    shapes,sprites,exports={},{},{}
    for code,data in Movie.read(path).tags:
        if code==32:
            identifier=struct.unpack_from('<H',data)[0]
            shapes[identifier]=read_rect(data[2:])[0]
        elif code==39:
            identifier=struct.unpack_from('<H',data)[0]
            placed=[value for tag,value in tags(data[4:]) if tag==26]
            assert len(placed)==1 and placed[0][0]==6
            shape=struct.unpack_from('<H',placed[0],3)[0]
            transform,_=read_matrix(placed[0][5:])
            assert transform==[1.,0.,0.,1.,0,0]
            sprites[identifier]=shape
        elif code==56:
            count=struct.unpack_from('<H',data)[0];offset=2
            for _ in range(count):
                identifier=struct.unpack_from('<H',data,offset)[0];offset+=2
                end=data.index(0,offset)
                exports[data[offset:end].decode('ascii')]=identifier;offset=end+1
    assert set(exports)=={'ConceptAtlas'},(scene,exports)
    assert shapes[sprites[exports['ConceptAtlas']]]==bounds,(scene,shapes,bounds)
    records.append({'scene':scene,'path':path.relative_to(ROOT).as_posix(),
                    'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),
                    'source':source.relative_to(ROOT).as_posix(),
                    'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),
                    'bitmapDimensions':actual_bitmap,'shapeBoundsTwips':bounds,
                    'compiledThemeReference':True,'singleUntransformedConceptAtlas':True})

report={'revision':'R79','passed':True,'librariesChecked':len(records),
        'themeSha256':hashlib.sha256((BASE/'ouroboros_theme.swf').read_bytes()).hexdigest(),
        'records':records,'scaleformRuntimeRendered':False,'skyrimTested':False}
(ROOT/'docs/qa-r79/scaleform-silver-contract.json').write_text(json.dumps(report,indent=2)+'\n')
print('Three R79 main-menu libraries retain their authored bitmap sizes and exact logical export bounds; all three are referenced by the compiled theme.')
