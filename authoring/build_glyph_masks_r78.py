"""Trace masks over unchanged approved icon pixels; never emit edited bitmaps."""
from pathlib import Path
import json, re
import numpy as np
from PIL import Image
from scipy import ndimage
from build_reference_tooltips_r63 import contour_polygons, mesh, f

ROOT=Path(__file__).resolve().parents[1]

def glyphs(scene,rects):
    image=np.asarray(Image.open(ROOT/'authoring/reference-concepts-v2'/f'{scene}.png').convert('RGB'))
    result=[]
    for x,y,w,h in rects:
        crop=image[y:y+h,x:x+w]
        # Neutral/warm silver only: a blue selection halo can otherwise join
        # the flame or sword to the crop edge and erase the entire emblem.
        mask=(crop.max(axis=2)>86)&(crop[:,:,0].astype(float)>crop[:,:,2]*.93)
        ids,count=ndimage.label(mask);areas=np.bincount(ids.ravel())
        # A row border touching the crop edge is not part of the emblem.
        rejected=set(np.concatenate([ids[0],ids[-1],ids[:,0],ids[:,-1]])) if scene=='03_Magic' else set()
        for i in range(1,count+1):
            yy,xx=np.nonzero(ids==i)
            if len(xx) and xx.max()-xx.min()>w*.85 and yy.max()-yy.min()<5:rejected.add(i)
        good=[i for i in range(1,count+1) if areas[i]>=3 and i not in rejected]
        mask=np.isin(ids,good);mask=ndimage.binary_dilation(mask,iterations=1)
        keep=contour_polygons(mask,(x,y));result.append({'rect':[x,y,w,h],'keep':keep})
    return result

def main():
    # The original icons do not have a fixed stride or equal bounds. In
    # particular, the flame tip and Restoration wings touch the old crop.
    schools=glyphs('03_Magic',[[111,177,53,55],[113,246,49,51],[110,313,55,54],
        [104,375,68,53],[101,439,73,54],[109,505,61,46],[110,564,59,51],
        [110,627,59,58],[110,691,59,59]])
    skills=glyphs('04_Perk_Tree',[[39,round(169+i*34.5),42,38] for i in range(18)])
    data={'schools':schools,'skills':skills}
    (ROOT/'authoring/glyph-masks-r78.json').write_text(json.dumps(data,indent=2)+'\n')
    js=ROOT/'PC-Preview/concept-world-r62.js';text=js.read_text()
    code='const GLYPHS78='+json.dumps(data,separators=(',',':'))+';'
    if 'const GLYPHS78=' in text:text=re.sub(r'const GLYPHS78=.*?;\n',code+'\n',text,count=1)
    else:text=text.replace('const magicPreview73=',code+'\nconst magicPreview73=',1)
    js.write_text(text)
    header=['#pragma once','#include "ui/OuroborosConceptWorldData62.h"','#include "ui/OuroborosLayout.h"','#include <span>',
        'namespace FUI::OuroborosRestoredGlyphs78 {','using Quad=OuroborosConceptWorldData62::Quad;']
    header.append('inline constexpr std::array<OuroborosLayout::Rect,9> SchoolRects{{'+','.join('{'+','.join(f(v) for v in g['rect'])+'}' for g in schools)+'}};')
    for i,g in enumerate(schools):
        q=mesh(g['keep']);header.append('inline constexpr std::array<Quad,'+str(len(q))+'> School'+str(i)+'{{')
        header += ['    {'+','.join(f(v) for v in row)+'},' for row in q];header.append('}};')
    header.append('inline std::span<const Quad> School(int i){switch(i){')
    header += ['case '+str(i)+':return School'+str(i)+';' for i in range(9)]
    header+=['default:return {};}}','}']
    (ROOT/'native/GridInventory/src/ui/OuroborosRestoredGlyphs78.h').write_text('\n'.join(header)+'\n')
    print('Traced 9 original metal school icons and 18 skill icons; source PNGs unchanged.')

if __name__=='__main__':main()
