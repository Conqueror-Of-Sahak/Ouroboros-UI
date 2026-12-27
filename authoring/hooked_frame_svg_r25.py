"""Responsive dialogue perimeter sampled from the same native PNG."""
import base64
from frame_system_r25 import NAME,SIZE,PARTS

def build(art, out):
    s=29.45*.4/40;d=48*s;t=40*s
    uri='data:image/png;base64,'+base64.b64encode((art/NAME).read_bytes()).decode()
    def piece(key, width, height):
        u,v,w,h=PARTS[key]
        return (f'<svg width="{width}" height="{height}" viewBox="{u} {v} {w} {h}" overflow="hidden">'
                f'<use href="#hooked"/></svg>')
    body=[f'<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" overflow="hidden"><defs><image id="hooked" href="{uri}" width="{SIZE[0]}" height="{SIZE[1]}"/>']
    for key in ['T','B','L','R']:
        _,_,w,h=PARTS[key]
        body.append(f'<pattern id="edge{key}" patternUnits="userSpaceOnUse" width="{w*s}" height="{h*s}">{piece(key,w*s,h*s)}</pattern>')
    body.append('</defs>')
    for bottom in (False,True):
        key='B' if bottom else 'T'
        body.append(f'<svg x="{d}" y="{"100%" if bottom else 0}" width="100%" height="{t}" overflow="visible"><g transform="translate(0,{-t if bottom else 0})"><rect width="100%" height="{t}" style="width:calc(100% - {2*d}px)" fill="url(#edge{key})"/></g></svg>')
    for right in (False,True):
        key='R' if right else 'L'
        body.append(f'<svg x="{"100%" if right else 0}" y="{d}" width="{t}" height="100%" overflow="visible"><g transform="translate({-t if right else 0},0)"><rect width="{t}" height="100%" style="height:calc(100% - {2*d}px)" fill="url(#edge{key})"/></g></svg>')
    for right in (False,True):
        for bottom in (False,True):
            key=('B' if bottom else 'T')+('R' if right else 'L')
            body.append(f'<svg x="{"100%" if right else 0}" y="{"100%" if bottom else 0}" width="{d}" height="{d}" overflow="visible"><g transform="translate({-d if right else 0},{-d if bottom else 0})">{piece(key,d,d)}</g></svg>')
    body.append('</svg>');out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(''.join(body));return out
