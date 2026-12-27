"""Fix 34: retain the four original SWF nav plate placements and their input.

The 688 sprite used one character (801) for all four display depths. We
substitute only the second, third and fourth art references with three new
characters; control sprite 621, menu controller 579, actions and instance
names remain untouched. The CONTINUE plate keeps its original approved art.
"""
import struct
from swf import tag,tags

DEPTH_TO_ID={3:29001,4:29002,5:29003}
DEPTH_TO_NAME={2:'continue',3:'new_game',4:'load',5:'quit'}

def patch_buttons(items):
    result=[];found=[]
    for kind,data in items:
        if kind==39 and struct.unpack_from('<H',data)[0]==688:
            out=[]
            for c,d in tags(data[4:]):
                if c==26 and d[0]&2:
                    depth=struct.unpack_from('<H',d,1)[0]
                    if depth in DEPTH_TO_ID:
                        previous=struct.unpack_from('<H',d,3)[0]
                        if previous!=801:raise ValueError(f'Unexpected art symbol at depth {depth}: {previous}')
                        d=d[:3]+struct.pack('<H',DEPTH_TO_ID[depth])+d[5:]
                        found.append(depth)
                    if depth in DEPTH_TO_NAME:
                        assert d[0]==6, 'Inspect existing name/colour before naming artwork'
                        d=bytes([d[0]|32])+d[1:]+('__OuroborosPlate'+DEPTH_TO_NAME[depth]).encode()+b'\0'
                out.append(tag(c,d))
            data=data[:4]+b''.join(out)
        result.append((kind,data))
    assert sorted(found)==[3,4,5],found
    return result
