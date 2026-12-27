#!/usr/bin/env python3
"""Rasterize the accepted HUD's static SVG masks for Ultralight 1.4.

The SVG masters in compat-art preserve the Fix 30 geometry and reference its
unchanged PNG artwork. Only static metal and already-authored colour transforms
are baked. Live resource values and motion stay in hud-design.js. Inkscape is
an authoring dependency, never a dependency of Skyrim or RUN-ME.bat.
"""
from pathlib import Path
import hashlib
import json
import shutil
import subprocess
import tempfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT.parents[1] / 'runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets'
XLINK = '{http://www.w3.org/1999/xlink}href'

def explicit_crops(tree):
    """Keep nested SVG viewBox crops explicit across authoring renderers."""
    ns = '{http://www.w3.org/2000/svg}'
    serial = 0
    for parent in list(tree.iter()):
        for index, node in enumerate(list(parent)):
            if node.tag.split('}')[-1] != 'svg':
                continue
            serial += 1
            x, y, w, h = (float(node.get(k, '0')) for k in ('x', 'y', 'width', 'height'))
            bx, by, bw, bh = map(float, node.get('viewBox').split())
            group = ET.Element(ns + 'g')
            defs = ET.SubElement(group, ns + 'defs')
            clip = ET.SubElement(defs, ns + 'clipPath', {'id': 'raster-crop-' + str(serial), 'clipPathUnits': 'userSpaceOnUse'})
            ET.SubElement(clip, ns + 'rect', dict(x=str(x), y=str(y), width=str(w), height=str(h)))
            clipped = ET.SubElement(group, ns + 'g', {'clip-path': 'url(#raster-crop-' + str(serial) + ')'})
            transformed = ET.SubElement(clipped, ns + 'g', {'transform': 'translate(%s %s) scale(%s %s) translate(%s %s)' % (x, y, w / bw, h / bh, -bx, -by)})
            transformed.extend(list(node))
            parent.remove(node)
            parent.insert(index, group)

def build():
    inkscape = shutil.which('inkscape')
    if not inkscape:
        raise SystemExit('Inkscape is required to regenerate compatibility textures.')
    inputs, outputs = {}, {}
    with tempfile.TemporaryDirectory(prefix='ouroboros-hud-compat-') as work:
        for source in sorted((ROOT / 'tools/compat-art').glob('*.svg')):
            tree = ET.parse(source)
            explicit_crops(tree)
            for node in tree.iter():
                for key in ('href', XLINK):
                    href = node.get(key)
                    if href and href.startswith('assets/'):
                        asset = ASSETS / href.removeprefix('assets/')
                        inputs[asset.name] = hashlib.sha256(asset.read_bytes()).hexdigest()
                        node.set(key, asset.as_uri())
            document = Path(work) / source.name
            tree.write(document, encoding='utf-8', xml_declaration=True)
            width = float(tree.getroot().get('width'))
            height = float(tree.getroot().get('height'))
            # HUD component art fits a 2048px sheet within the 1440p viewport.
            scale = min(2048 / width, 1440 / height)
            output = ASSETS / (source.stem + '.png')
            subprocess.run([inkscape, str(document), '--export-type=png',
                            '--export-area-page', '--export-width=' + str(round(width * scale)),
                            '--export-filename=' + str(output)], check=True)
            outputs[output.name] = hashlib.sha256(output.read_bytes()).hexdigest()
    (ROOT / 'tools/compat-art/manifest.json').write_text(json.dumps({
        'source': 'Existing Fix 30 artwork; no redesign or rescaling of layout',
        'max_texture_dimensions': [2048, 1440],
        'inputs_sha256': inputs, 'outputs_sha256': outputs,
    }, indent=2) + '\n')

if __name__ == '__main__':
    build()
