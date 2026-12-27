"""Narrow the existing stats rails without repainting or moving live fields."""
from pathlib import Path
import json,re
ROOT=Path(__file__).resolve().parents[1]

def main():
    if (ROOT/'authoring/approved-reference-chrome-r79.json').exists():
        print('Reference silhouettes and rail proportions are authoritative; historical slimming is retired.')
        return
    path=ROOT/'authoring/recovered-silver-r79.json'
    data=json.loads(path.read_text());stats=data['inventory']['stats']
    layout=json.loads((ROOT/'authoring/approved-inventory-layout-r79.json').read_text())
    scale=layout['transform']['scale'];off=layout['transform']['offset'][0]
    def remap(v,anchors):
        for (a,x),(b,y) in zip(anchors,anchors[1:]):
            if a-1e-5<=v<=b+1e-5:return x+(v-a)*(y-x)/(b-a)
        return v
    # Expand interiors into rail space; outer bounds and all live fields stay fixed.
    xs=[(714,714),(716,715.5),(722,719.5),(812,814),(818,818),
        (823,821.5),(909,911.5),(916,916),(921,919.5),
        (1011,1012.5),(1015,1015),(1019,1019)]
    ys=[(215,215),(219,219),(230,227),(310,311),(314,314),
        (322,320),(406,407),(409,409),(647,647)]
    if not stats.get('slimRails79'):
        for piece in stats['slices']:
            x,y,w,h=piece['target'];sx=(x-off)/scale;sy=y/scale
            a=remap(sx,xs);b=remap(sx+w/scale,xs)
            c=remap(sy,ys);d=remap(sy+h/scale,ys)
            piece['target']=[round(off+a*scale,6),round(c*scale,6),round((b-a)*scale,6),round((d-c)*scale,6)]
        stats['slimRails79']={'sourcePixelsChanged':False,'fieldPositionsChanged':False,
            'horizontalAnchors':xs,'verticalAnchors':ys,
            'purpose':'Reduce heavy dividers and rim widths while retaining the approved arches and silver finish.'}
        path.write_text(json.dumps(data,indent=2)+'\n')
    def f(v):
        s=f'{v:.6f}'.rstrip('0').rstrip('.')
        return (s if '.' in s else s+'.')+'f'
    header=ROOT/'native/GridInventory/src/ui/OuroborosRecoveredSilver79.h'
    body='inline constexpr std::array<Slice,%d> Stats{{\n'%len(stats['slices'])
    for p in stats['slices']:
        body+='    {{'+','.join(map(f,p['source']))+'},{'+','.join(map(f,p['target']))+'}},\n'
    body+='}};'
    text,count=re.subn(r'inline constexpr std::array<Slice,\d+> Stats\{\{.*?\}\};',lambda m:body,header.read_text(),count=1,flags=re.S)
    assert count==1;header.write_text(text)
    preview=ROOT/'PC-Preview/concept-inventory-r62.js'
    text,count=re.subn(r'const SILVER79=.*?;\nfunction recoveredSilver79',lambda m:'const SILVER79='+json.dumps(data['inventory'],separators=(',',':'))+';\nfunction recoveredSilver79',preview.read_text(),count=1,flags=re.S)
    assert count==1;preview.write_text(text)
    print('Updated 130 stats slices; image bytes, text positions and outer bounds retained.')

if __name__=='__main__':main()
