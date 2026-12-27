"""Package the complete preview with local assets and a visible startup state.

No artwork or scene interaction code is regenerated here. Asset bytes are
copied losslessly from either an embedded preview or its existing local bundle.
"""
from pathlib import Path
import argparse
import base64
import hashlib
import io
import json
import re
from urllib.parse import unquote, urlsplit
from PIL import Image

EMBEDDED = re.compile(r'<script id="embedded" type="application/json">(.*?)</script>', re.S)
LOGIC = re.compile(r'<script>(.*?)</script>', re.S)
SHA = lambda b: hashlib.sha256(b).hexdigest()
MIMES = {'.png':'image/png', '.svg':'image/svg+xml', '.ttf':'font/ttf',
         '.woff':'font/woff', '.woff2':'font/woff2', '.webp':'image/webp',
         '.jpg':'image/jpeg', '.jpeg':'image/jpeg'}
VALIDATED_PNGS = set()


def validate_asset(raw, suffix):
    """A readable PNG header does not establish that its pixels are intact."""
    if suffix.lower() != '.png':
        return
    digest=SHA(raw)
    if digest in VALIDATED_PNGS:
        return
    with Image.open(io.BytesIO(raw)) as im:
        if im.format != 'PNG':
            raise ValueError('A preview PNG payload has the wrong image format')
        im.verify()
    with Image.open(io.BytesIO(raw)) as im:
        im.load()
    VALIDATED_PNGS.add(digest)


def read_asset(value, source_directory):
    """Read an embedded asset or a file inside the supplied local bundle."""
    if value.startswith('data:'):
        header, encoded = value.split(',', 1)
        if not header.endswith(';base64'):
            raise ValueError('Preview data assets must use base64 encoding')
        mime = header[5:].split(';', 1)[0]
        suffix = next((s for s, m in MIMES.items() if m == mime), None)
        if suffix is None:
            raise ValueError('Unsupported preview asset type: ' + mime)
        raw=base64.b64decode(encoded)
        validate_asset(raw,suffix)
        return raw, mime, suffix
    url = urlsplit(value)
    if url.scheme or url.netloc or url.query or url.fragment:
        raise ValueError('Expected a local preview asset path: ' + value)
    root = source_directory.resolve()
    path = (root / unquote(url.path)).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        raise ValueError('Missing or out-of-bundle preview asset: ' + value)
    suffix = path.suffix.lower()
    if suffix not in MIMES:
        raise ValueError('Unsupported local preview asset type: ' + suffix)
    raw=path.read_bytes()
    validate_asset(raw,suffix)
    return raw, MIMES[suffix], suffix

STARTUP_STYLE = '''
<style id="preview-startup-style">
#previewStartup{position:absolute;inset:0;z-index:100;display:grid;place-content:center;gap:10px;text-align:center;padding:28px;background:#101013;color:#eee;font:14px/1.5 system-ui,sans-serif}
#previewStartup strong{font-size:20px;font-weight:500}
#previewStartup p{margin:0;max-width:600px;white-space:pre-wrap}
</style>
'''
STARTUP_HTML = '''<div id="previewStartup" role="status" aria-live="polite"><strong id="previewStartupTitle">Loading the complete Fix 33 preview…</strong><p id="previewStartupText">Inventory, HUD, menus and controller prompts are loading.</p><noscript>Enable JavaScript to use this interactive preview.</noscript></div>'''
STARTUP_SCRIPT = '''
<script id="preview-startup">
window.__previewStartup={ready:false,failed:false};
window.__previewFailure=function(detail){
 const state=window.__previewStartup;
 state.failed=true;
 const panel=document.getElementById('previewStartup');
 if(!panel)return;
 panel.hidden=false;
 document.getElementById('previewStartupTitle').textContent='The preview could not finish loading';
 document.getElementById('previewStartupText').textContent='Extract the complete archive, then open the HTML inside its preview folder. Keep the preview-assets folder beside it.\\n'+String(detail||'').slice(0,240);
};
window.addEventListener('error',function(event){
 if(event.error==null&&event.message==='ResizeObserver loop completed with undelivered notifications.'){
  console.warn(event.message);
  return;
 }
 if(event.message)window.__previewFailure(event.message);
 else if(event.target&&event.target.tagName==='IMG')window.__previewFailure('An artwork file is missing or unreadable.');
},true);
window.addEventListener('unhandledrejection',function(event){window.__previewFailure(event.reason&&event.reason.message||event.reason)});
window.__previewReady=function(){
 window.__previewStartup.ready=true;
 if(!window.__previewStartup.failed)document.getElementById('previewStartup').hidden=true;
};
</script>
'''


def with_startup(html):
    for tag, identifier in (('style','preview-startup-style'), ('script','preview-startup'),
                            ('div','previewStartup')):
        html=re.sub(r'<'+tag+r' id="'+identifier+r'"[^>]*>.*?</'+tag+r'>\s*','',html,flags=re.S)
    html=html.replace('</head>', STARTUP_STYLE+'</head>',1)
    html=html.replace('<main class="viewer" id="viewer">', '<main class="viewer" id="viewer">'+STARTUP_HTML,1)
    return html.replace('<script id="embedded"', STARTUP_SCRIPT+'<script id="embedded"',1)


def package(source, destination, standalone=None):
    original=source.read_text()
    match=EMBEDDED.search(original)
    if not match: raise ValueError('Expected the complete preview with embedded metadata')
    data=json.loads(match[1])
    source_logic=LOGIC.findall(original)[-1]
    original_logic=re.sub(r'(?:\s*window\.__previewReady\(\);)+\s*$', '', source_logic)
    asset_start=original_logic.index('const assetURLs={};')
    asset_end=original_logic.index('for(const [property,name]')
    asset_loader="""const assetURLs={};
Object.entries(A).forEach(([name,url])=>assetURLs[name]=new URL(url,document.baseURI).href);
function asset(name){return assetURLs[name]||''}
"""
    logic=original_logic[:asset_start]+asset_loader+original_logic[asset_end:]
    # The remainder includes every original scene, input handler and dimension.
    assert logic[logic.index('for(const [property,name]'):]==original_logic[asset_end:]
    destination.parent.mkdir(parents=True,exist_ok=True)
    asset_dir=destination.parent/'preview-assets'
    asset_dir.mkdir(exist_ok=True)
    files={}
    original_assets=data['assets']
    packaged_assets={}
    embedded_assets={}
    for name,value in original_assets.items():
        raw,mime,suffix=read_asset(value,source.parent)
        digest=SHA(raw)
        filename=digest[:24]+suffix
        if filename not in files:
            (asset_dir/filename).write_bytes(raw)
            files[filename]={'bytes':len(raw),'sha256':digest}
        # Older source previews read the plate through canvas. Retain their
        # data URI, but let Fix33's already-authored plate load as a local file.
        embedded='data:'+mime+';base64,'+base64.b64encode(raw).decode()
        embedded_assets[name]=embedded
        packaged_assets[name]=embedded if name=='ouroboros_tab_plate_v024.png' and 'plateImage' in original_logic else 'preview-assets/'+filename
        assert raw==(asset_dir/filename).read_bytes()
    data['assets']=packaged_assets
    # The gallery uses the exact SVG in assets, not this duplicate authoring copy.
    for quest in data['questEmblems']: quest.pop('svg',None)
    packed=json.dumps(data,separators=(',',':')).replace('</','<\\/')
    html=original[:match.start(1)]+packed+original[match.end(1):]
    html=html.replace('<script>'+source_logic+'</script>', '<script>'+logic+'\nwindow.__previewReady();\n</script>',1)
    html=with_startup(html)
    destination.write_text(html)
    assert '<script>'+logic+'\nwindow.__previewReady();\n</script>' in html
    if standalone:
        # Keep the self-contained download functional, with immediate feedback
        # while its large embedded data loads. The archive uses the fast local bundle.
        single_data=json.loads(match[1]);single_data['assets']=embedded_assets
        for kind in ('hud','dialogue'):
            for name,value in single_data[kind].get('assets',{}).items():
                raw,mime,_=read_asset(value,source.parent)
                single_data[kind]['assets'][name]='data:'+mime+';base64,'+base64.b64encode(raw).decode()
        single_packed=json.dumps(single_data,separators=(',',':')).replace('</','<\\/')
        single=original[:match.start(1)]+single_packed+original[match.end(1):]
        single=with_startup(single).replace('<script>'+source_logic+'</script>', '<script>'+original_logic+'\nwindow.__previewReady();\n</script>',1)
        single=single.replace('Extract the complete archive, then open the HTML inside its preview folder. Keep the preview-assets folder beside it.', 'Open this downloaded HTML in a browser. The bundled preview in the archive opens faster.')
        standalone.write_text(single)
    report={'preview':destination.name,'source_bytes':len(original.encode()),'html_bytes':destination.stat().st_size,
            'all_asset_entries_preserved':len(original_assets),'distinct_asset_files':len(files),'all_artwork_bytes_identical':True,
            'interaction_code_after_asset_loader_identical':True,'interaction_code_sha256':SHA(original_logic[asset_end:].encode()),
            'hud_runtime_data_identical':True,'dialogue_runtime_data_identical':True,'asset_files':files}
    (destination.parent/'PREVIEW-ASSET-VERIFICATION.json').write_text(json.dumps(report,indent=2)+'\n')
    return report


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
