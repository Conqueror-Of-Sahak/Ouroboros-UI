#!/usr/bin/env python3
"""Render a dimensional comparison of existing PNGs; never edit their pixels."""
from pathlib import Path
import json
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/frame-review-r83'
NS = 'http://www.w3.org/2000/svg'
XL = 'http://www.w3.org/1999/xlink'
ET.register_namespace('', NS)
ET.register_namespace('xlink', XL)

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rows = json.loads((ROOT/'authoring/frame-thickness-review-r83/measurements.json').read_text())['rows']
    svg = ET.Element(f'{{{NS}}}svg', {'width':'2048','height':'1152','viewBox':'0 0 2048 1152'})
    def el(parent, tag, **attrs):
        return ET.SubElement(parent, f'{{{NS}}}{tag}', {k.replace('_','-'):str(v) for k,v in attrs.items()})
    def text(value,x,y,size=25,colour='#d7dce0',weight='normal'):
        n=el(svg,'text',x=x,y=y,font_family='DejaVu Sans',font_size=size,fill=colour,font_weight=weight);n.text=value
    def frame(parent,row):
        x,y,w,h=row['fittedImage']
        n=el(parent,'image',x=x,y=y,width=w,height=h,preserveAspectRatio='xMidYMid meet')
        n.set(f'{{{XL}}}href',str(Path(row['path']).resolve()))
    el(svg,'rect',width=2048,height=1152,fill='#101316')
    text('Frame thickness comparison',56,76,42,'#f2f0e9','bold')
    text('The approved silver and charcoal design, corrected to the old rail thickness.',56,121,24)
    titles=['Old thickness','Thick version','Corrected candidate']
    colours=['#d4d6d8','#e6aa87','#9cd1d4']
    for i,row in enumerate(rows):
        x=40+i*672
        el(svg,'rect',x=x,y=159,width=648,height=866,rx=12,fill='#181d21',stroke='#343c42')
        text(titles[i],x+24,204,28,colours[i],'bold')
        thumb=el(svg,'svg',x=x+16,y=229,width=616,height=347,viewBox='0 0 1672 941')
        el(thumb,'rect',width=1672,height=941,fill='#0b0d0f')
        frame(thumb,row)
        text('Top rail · same display scale',x+24,619,22)
        # Equal crop width and scale in canonical layout coordinates.
        top=row['opticalRect'][1]
        crop=el(svg,'svg',x=x+24,y=641,width=600,height=169,viewBox=f'450 {top-8} 400 112.6666667')
        el(crop,'rect',x=450,y=top-8,width=400,height=113,fill='#0b0d0f')
        defs=el(crop,'defs')
        clip=el(defs,'clipPath',id='rail-crop-'+str(i),clipPathUnits='userSpaceOnUse')
        el(clip,'rect',x=450,y=top-8,width=400,height=112.6666667)
        frame(el(crop,'g',clip_path='url(#rail-crop-'+str(i)+')'),row)
        text(f'Top: {row["top"]:.1f} design px',x+24,850,29,colours[i],'bold')
        text(f'Left: {row["left"]:.1f}     Right: {row["right"]:.1f}',x+24,891,23)
        note=['Thickness reference only.','Top is almost twice the old thickness.','Whole image; uniform proportional fit.'][i]
        text(note,x+24,956,20)
    text('Measured from the opaque rail at the same 1672 × 941 design scale; 2K export shown.',56,1070,23)
    text('Review render · browser and Skyrim verification remain outstanding.',56,1110,22,'#9ca8b1')
    source=OUT/'Ouroboros_Frame_Thickness_Comparison_R83.svg'
    ET.ElementTree(svg).write(source,encoding='utf-8',xml_declaration=True)
    target=source.with_suffix('.png')
    subprocess.run(['inkscape',str(source),'--export-type=png','--export-filename='+str(target)],check=True,capture_output=True)
    print(target)

if __name__=='__main__':main()
