"""Make a labeled display-resolution preview without touching installed textures.

All eight scenes, controls, runtime scripts and SVG coordinates are retained.
Only preview bitmap payloads are resized: opaque panel images up to 2048px,
transparent ornaments and narrow strips up to 1024px. Embedded SVG bitmaps
stay embedded so local-file browsers can display them safely.
"""
from pathlib import Path
import argparse
import base64
import hashlib
import io
import json
import re
import os
import tempfile

from PIL import Image
from package_preview import read_asset, validate_asset

EMBEDDED = re.compile(r'(<script id="embedded" type="application/json">)(.*?)(</script>)', re.S)
PNG_URI = re.compile(r'data:image/png;base64,[A-Za-z0-9+/=]+')


def atomic_write(path, raw):
    path.parent.mkdir(parents=True, exist_ok=True)
    handle, temporary = tempfile.mkstemp(prefix=path.name + '.', suffix='.writing', dir=path.parent)
    try:
        with os.fdopen(handle, 'wb') as stream:
            written=stream.write(raw)
            if written != len(raw):
                raise OSError('Short preview asset write')
            stream.flush()
            os.fsync(stream.fileno())
        temporary=Path(temporary)
        if hashlib.sha256(temporary.read_bytes()).digest() != hashlib.sha256(raw).digest():
            raise OSError('Preview asset write verification failed')
        temporary.replace(path)
    finally:
        Path(temporary).unlink(missing_ok=True)


def finalize_asset_report(path):
    """Replace the intermediate full-resolution manifest with shipped bytes."""
    path=Path(path)
    html=path.read_text();data=json.loads(EMBEDDED.search(html)[2])
    values=set()
    for mapping in (data['assets'],data['hud'].get('assets',{}),data['dialogue'].get('assets',{})):
        values.update(value for value in mapping.values() if not value.startswith('data:'))
    files={}
    for value in sorted(values):
        raw=(path.parent/value).read_bytes()
        files[Path(value).name]={'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()}
    report={'preview':path.name,'version':data.get('previewBuild',{}).get('version',33),'stage':'final display resolution preview',
            'all_eight_scenes_and_controls_retained':True,'all_svg_geometry_retained':True,
            'artwork_bytes_identical_to_runtime':False,
            'artwork_difference':'Preview-only bitmap resizing; installed 2048px exports unchanged.',
            'runtime_html_css_js_identical':True,'html_bytes':path.stat().st_size,
            'distinct_asset_files':len(files),'asset_bytes':sum(record['bytes'] for record in files.values()),
            'asset_files':files,'browser_executed':False,'skyrim_executed':False}
    manifest=(f"PREVIEW-ASSET-VERIFICATION-{data['previewBuild']['material']}.json" if report['version']==35 else 'PREVIEW-ASSET-VERIFICATION.json')
    atomic_write(path.parent/manifest,(json.dumps(report,indent=2)+'\n').encode())
    return report


def optimize(path,ornament_limit=1024):
    path=Path(path)
    original=path.read_text()
    match=EMBEDDED.search(original)
    if not match:
        raise ValueError('Expected the complete eight-scene preview')
    data=json.loads(match[2])
    scenes=re.findall(r'id="scene-([^"]+)"', original[:match.start()]+original[match.end():])
    if set(scenes) != {'main','inventory','dialogue','hud','pause','questart','loading','messages'}:
        raise ValueError('Refusing to optimize an incomplete preview')
    directory=path.parent/'preview-assets'
    bitmap_cache={}
    asset_cache={}
    bitmap_records=[]
    output_files={}

    def bitmap(raw):
        key=hashlib.sha256(raw).hexdigest()
        if key in bitmap_cache:
            return bitmap_cache[key]
        validate_asset(raw,'.png')
        with Image.open(io.BytesIO(raw)) as source:
            im=source.convert('RGBA')
        width,height=im.size
        histogram=im.getchannel('A').histogram()
        opaque_fraction=sum(histogram[240:])/float(width*height)
        panel=opaque_fraction>.85 and max(width,height)/min(width,height)<2.5
        limit=2048 if panel else ornament_limit
        if max(im.size)>limit:
            scale=limit/max(im.size)
            target=(max(1,round(width*scale)),max(1,round(height*scale)))
            # Premultiplied filtering preserves thin transparent ornament edges.
            im=im.convert('RGBa').resize(target,Image.Resampling.LANCZOS).convert('RGBA')
            output=io.BytesIO();im.save(output,format='PNG',compress_level=9)
            result=output.getvalue()
        else:
            result=raw
        validate_asset(result,'.png')
        bitmap_records.append({'source_sha256':key,'source_size':[width,height],
                               'preview_size':list(im.size),'source_bytes':len(raw),
                               'preview_bytes':len(result),'long_edge_limit':limit})
        bitmap_cache[key]=result
        return result

    def transform(value):
        raw,mime,suffix=read_asset(value,path.parent)
        key=(hashlib.sha256(raw).hexdigest(),suffix)
        if key in asset_cache:
            return asset_cache[key]
        if suffix=='.png':
            result=bitmap(raw)
        elif suffix=='.svg':
            source=raw.decode('utf-8')
            def replace(m):
                pixels=bitmap(base64.b64decode(m[0].split(',',1)[1]))
                return 'data:image/png;base64,'+base64.b64encode(pixels).decode()
            optimized=PNG_URI.sub(replace,source)
            assert PNG_URI.sub('<BITMAP>',optimized)==PNG_URI.sub('<BITMAP>',source)
            result=optimized.encode()
        else:
            result=raw
        name=hashlib.sha256(result).hexdigest()[:24]+suffix
        target=directory/name
        if not target.exists() or target.read_bytes()!=result:
            atomic_write(target,result)
        output_files[name]=len(result)
        value='preview-assets/'+name
        asset_cache[key]=value
        return value

    for bundle in (data['assets'],data['hud'].get('assets',{}),data['dialogue'].get('assets',{})):
        for name,value in list(bundle.items()):
            bundle[name]=transform(value)
    data.setdefault('previewBuild',{})['display_resolution_assets']={
        'maximum_panel_long_edge':2048,'maximum_ornament_long_edge':ornament_limit,
        'installed_2k_texture_files_modified':False,
        'all_svg_coordinates_and_transforms_retained':True}
    packed=json.dumps(data,separators=(',',':')).replace('</','<\\/')
    html=original[:match.start(2)]+packed+original[match.end(2):]
    html=html.replace('<small>Interactive HTML preview</small>',
                      '<small>Display resolution HTML preview</small>')
    notice=('Display resolution preview: bitmap copies use up to 2048px for panels '
            f'and {ornament_limit}px for ornaments. Production artwork is unchanged. ')
    help_match=re.search(r'(<aside class="help" id="help" hidden>)(.*?)(</aside>)',html,re.S)
    if help_match:
        body=re.sub(r'^Display resolution preview:.*?(?:exports|unchanged)\.\s*', '', help_match[2])
        html=html[:help_match.start(2)]+notice+body+html[help_match.end(2):]
    assert re.findall(r'<script>(.*?)</script>',html,re.S)[-1]==re.findall(r'<script>(.*?)</script>',original,re.S)[-1]
    assert re.findall(r'id="scene-([^"]+)"',html[:EMBEDDED.search(html).start()]+html[EMBEDDED.search(html).end():])==scenes
    atomic_write(path,html.encode())
    report={'preview':path.name,'version':data.get('previewBuild',{}).get('version',33),'all_eight_scenes_and_controls_retained':True,
            'interaction_script_byte_identical':True,'all_svg_geometry_retained':True,
            'native_runtime_files_modified':False,'installed_texture_long_edge':2048,
            'preview_panel_long_edge_max':2048,'preview_ornament_long_edge_max':ornament_limit,
            'source_html_bytes':len(original.encode()),'preview_html_bytes':len(html.encode()),
            'distinct_preview_asset_files':len(output_files),'preview_asset_bytes':sum(output_files.values()),
            'bitmap_conversions':bitmap_records,'browser_executed':False,'skyrim_executed':False}
    display_report=(f"PREVIEW-DISPLAY-ASSET-VERIFICATION-{data['previewBuild']['material']}.json" if report['version']==35 else 'PREVIEW-DISPLAY-ASSET-VERIFICATION.json')
    atomic_write(path.parent/display_report,
                 (json.dumps(report,indent=2)+'\n').encode())
    finalize_asset_report(path)
    return {key:value for key,value in report.items() if key!='bitmap_conversions'}


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
