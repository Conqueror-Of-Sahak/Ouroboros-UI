"""Refit only the existing loading XP art; preserve the installed animation and fonts."""
import hashlib,re,struct
from swf import Movie,tags,tag
from build_movies import Art
DEFINITIONS={2,6,7,10,11,14,20,21,22,32,33,34,35,36,37,39,46,48,60,75,83,84,87,90,91}
MARKER=b'<ouroboros-fit52 definitions="'

def build(path):
    movie=Movie.read(path);remove=set()
    for code,data in movie.tags:
        if code==77 and data.startswith(MARKER):
            remove.update(map(int,re.search(br'definitions="([0-9,]+)"',data)[1].split(b',')))
    original=[(c,d) for c,d in movie.tags if not(c==77 and d.startswith(MARKER)) and not(c in DEFINITIONS and int.from_bytes(d[:2],'little') in remove)]
    art=Art();art.next=max(int.from_bytes(d[:2],'little') for c,d in original if c in DEFINITIONS)
    frame=art.panel((-122,122,-32,32))+art.level_frame((-96.75,96.25,4.5,24.5),(-88.75,88.25,8.5,20.5))
    fill=art.level_fill((0,177,0,12),loading=True)
    replacements={165:next(tags(art.sprite(165,frame))),172:next(tags(art.sprite(172,fill)))}
    definitions=list(tags(b''.join(art.defs)))
    added=[int.from_bytes(d[:2],'little') for c,d in definitions if c in DEFINITIONS]
    assert max(added)<65536
    result=[];inserted=False;changed=[]
    for c,d in original:
        cid=int.from_bytes(d[:2],'little') if c==39 else -1
        if cid in replacements:
            if not inserted:result.extend(definitions);inserted=True
            result.append(replacements[cid]);changed.append(cid)
        elif c==0:
            result.append((77,MARKER+','.join(map(str,added)).encode()+b'"/>\0'));result.append((c,d))
        else:result.append((c,d))
    assert sorted(changed)==[165,172]
    # Everything else in the installed SWF is retained, including the 10s
    # hand loop, its masks and the 140-frame game-driven progress timeline.
    movie.tags=result;movie.write(path)
    return {'symbols':changed,'other_existing_tags_unchanged':True,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
