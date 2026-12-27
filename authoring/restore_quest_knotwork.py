"""Reskin the complete original quest-title knotwork without redrawing it.

Each category keeps the exact SWF edge-record bytes, both original sides,
their asymmetry, and the original open title gap. Only the fill material and
subpixel relief copies change. No category is replaced by a generic badge.
"""
from pathlib import Path
import base64, hashlib, json, struct
from build_movies import Art
from build_quest_emblems import records, path_data, NAMES
from swf import Movie, matrix, place, rect, tag, tags, Writer, nbits

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'authoring/upstream/quest_emblems_source.swf'
OUT=ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'
VARIANT='crimson'

def shape(cid,bounds,raw,fill):
    return tag(32,struct.pack('<H',cid)+rect(bounds)+b'\x01'+fill+b'\x00'+raw)

def solid(colour):
    return b'\x00'+bytes(colour)

def main(write_gallery=True):
    original=Movie.read(SOURCE)
    shapes={int.from_bytes(d[:2],'little'):d for c,d in original.tags if c==2}
    timeline=next(d for c,d in original.tags if c==39)
    frames=[];label=None
    for c,d in tags(timeline[4:]):
        if c==43:label=d.rstrip(b'\0').decode()
        if c==26:frames.append((label,int.from_bytes(d[3:5],'little')))
    assert [label for label,_ in frames]==list(NAMES)
    art=Art()
    from quest_backing_r24 import backing
    card_bounds=(-275,275,-50,50)
    card=backing(art,card_bounds)
    def card_place(cid,depth):
        return place(cid,depth)
    # Keep the default book for HUD notices, but expose it separately so the
    # journal can fit a proportional book skin to the content's real bounds.
    book_id=art.id()
    from structural_art_r26 import marker
    art.defs.append(tag(39,struct.pack('<HH',book_id,1)+b''.join(card_place(cid,j+1) for j,cid in enumerate(card))+tag(12,marker())+tag(1)+tag(0)))
    def named(cid,depth,name):
        return tag(26,b'\x26'+struct.pack('<HH',depth,cid)+matrix()+name.encode()+b'\0')
    # Reuse the same real metal texture as the inventory housing. The exact
    # native outline clips that material; the picture never defines the shape.
    bid,w,h=art.bitmap('ouroboros_quest_metal_v035.png')
    fx,fy=art.physical['ouroboros_quest_metal_v035.png']
    fill=b'\x40'+struct.pack('<H',bid)+matrix(10/fx,10/fy,-5500,-1000)
    definitions=list(art.defs);timeline_tags=[];gallery=[];proof=[]
    colours=((9,2,5,240),(110,74,71,220),(53,8,17,0)) if VARIANT=='crimson' else ((4,5,8,240),(96,89,91,220),(31,34,42,0))
    from build_movies import ART
    material_path=ART/'ouroboros_quest_metal_v035.png'
    material_uri='data:image/png;base64,'+base64.b64encode(material_path.read_bytes()).decode()
    for i,(label,cid) in enumerate(frames):
        bounds,raw=records(shapes[cid]);path=path_data(raw)
        ids=[1+i*4+j for j in range(4)]
        fills=[solid(colours[0]),solid(colours[1]),fill,solid(colours[2])]
        for ident,paint in zip(ids,fills):definitions.append(shape(ident,bounds,raw,paint))
        timeline_tags.append(tag(43,label.encode()+b'\0'))
        if i:timeline_tags.append(tag(28,struct.pack('<H',100)))
        else:timeline_tags.append(named(book_id,1,'BookContainer'))
        # Keep 550x100 and centre (0,0), matching the existing loader contract.
        # A single translation centres the ORIGINAL 50px artwork viewport.
        ornament_id=art.id()
        contour_places=[place(ids[0],1,tx=14,ty=-336),place(ids[1],2,tx=-9,ty=-361),place(ids[2],3,ty=-350),place(ids[3],4,ty=-350)]
        definitions.append(tag(39,struct.pack('<HH',ornament_id,1)+b''.join(contour_places)+tag(1)+tag(0)))
        timeline_tags.extend([named(ornament_id,100,'Ornament'),tag(12,b'\x07\x00'),tag(1)])
        svg=(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5500 -1000 11000 2000">'
             f'<defs><pattern id="metal-{VARIANT}-{label}" patternUnits="userSpaceOnUse" x="-5500" y="-1000" width="{w*10}" height="{h*10}"><image href="{material_uri}" width="{w*10}" height="{h*10}" preserveAspectRatio="none"/></pattern></defs>'
             f'<path d="{path}" fill="rgb{colours[0][:3]}" fill-opacity="{colours[0][3]/255}" fill-rule="evenodd" transform="translate(14 -336)"/>'
             f'<path d="{path}" fill="rgb{colours[1][:3]}" fill-opacity="{colours[1][3]/255}" fill-rule="evenodd" transform="translate(-9 -361)"/>'
             f'<path d="{path}" fill="url(#metal-{VARIANT}-{label})" fill-rule="evenodd" transform="translate(0 -350)"/>'
             f'<path d="{path}" fill="rgb{colours[2][:3]}" fill-opacity="{colours[2][3]/255}" fill-rule="evenodd" transform="translate(0 -350)"/></svg>')
        geometry_hash=hashlib.sha256(raw).hexdigest()
        gallery.append({'label':label,'name':NAMES[label],'svg':svg,'source_shape':cid,'bounds_twips':bounds,'authored_size':[550,100],'title_centre':[0,0],'style':'original-left-right-knotwork','shape_record_sha256':geometry_hash})
        proof.append({'label':label,'source_shape':cid,'source_bounds_twips':bounds,'source_shape_record_sha256':geometry_hash,'all_contours_preserved':True})
    result=Movie(8,rect([-5500,5500,-1000,1000])+struct.pack('<HH',30*256,11),list(tags(b''.join(definitions+timeline_tags+[tag(0)]))))
    OUT.mkdir(parents=True,exist_ok=True);result.write(OUT/'quest_emblems.swf')
    # Compare all 44 generated material/relief shapes with the source records.
    output_shapes=[d for c,d in Movie.read(OUT/'quest_emblems.swf').tags if c==32 and int.from_bytes(d[:2],'little')<100]
    assert len(output_shapes)==44
    from swf import read_rect,read_matrix
    for i,d in enumerate(output_shapes):
        _,off=read_rect(d[2:]);off+=2
        assert d[off]==1;off+=1
        kind=d[off];off+=1
        if kind==0:off+=4
        else:
            assert kind==64;off+=2;_,size=read_matrix(d[off:]);off+=size
        assert d[off]==0;off+=1
        expected=proof[i//4]['source_shape_record_sha256']
        assert hashlib.sha256(d[off:]).hexdigest()==expected
    if write_gallery:
        (ROOT/'authoring/quest_emblems.json').write_text(json.dumps(gallery,indent=2)+'\n')
    report={'variant':VARIANT,'categories':len(frames),'shape_records_checked':44,'source_file_sha256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'geometry_exact':True,'generic_arch_removed':True,'categories_preserved':proof,'in_game_tested':False}
    (ROOT/f'docs/FIX35-QUEST-KNOTWORK-{VARIANT}.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({k:v for k,v in report.items() if k!='categories_preserved'}))
    return report

if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
