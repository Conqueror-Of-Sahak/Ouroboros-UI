"""Refresh the complete preview from production web views without rebuilding its UI.

The native-menu scenes remain explicitly identified HTML simulations. This
updater retains every scene/control, copies production asset bytes unchanged,
and deliberately uses the real potion fallback path rather than preview-only
sample images. It is safe to rerun after any runtime edit.
"""
from pathlib import Path
import argparse
import hashlib
import json
import re
import struct
import tempfile

from swf import Movie, place, read_rect, rect, tag, tags
from skin_svg import skin_svg
from startmenu_layout import PLACEMENTS as START_PLACEMENTS
from loading_layout import PLACEMENTS as LOAD_PLACEMENTS
from package_preview import validate_asset, MIMES

ROOT = Path(__file__).resolve().parents[1]
DEFAULT = ROOT / 'preview/Ouroboros_Fix_33_Preview.html'
EMBEDDED = re.compile(r'(<script id="embedded" type="application/json">)(.*?)(</script>)', re.S)
RUNTIMES = {
    'hud': ROOT / 'runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD',
    'dialogue': ROOT / 'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue',
}

INLINE_RUNTIME = r'''function inlineRuntime(kind){
 const r=DATA[kind],map={};
 Object.keys(A).forEach(n=>map[n]=asset(n));
 Object.entries(r.assets||{}).forEach(([n,url])=>map[n]=new URL(url,document.baseURI).href);
 map['character-face.png']=asset('avatar.png');
 // The build PC extracts the licensed game fonts; this offline file uses a
 // browser substitute. It cannot certify native text-field measurements.
 map['SKYRIM_UI.TTF']='';map['SKYRIM_UI_BOLD.TTF']='';
 let page=r.html;
 page=page.replace(/<link[^>]*href="([^"]+)"[^>]*>/g,(_,n)=>'<style>'+r.css[n].replace(/url\(['"]?assets\/([^'"\)]+)['"]?\)/g,(_,name)=>map[name]?'url("'+map[name]+'")':'local("Arial")')+'</style>');
 page=page.replace(/((?:src|href|xlink:href)=")assets\/([^"]+)(")/g,(_,before,n,after)=>before+(map[n]||'')+after);
 page=page.replace(/<script src="([^"]+)"><\/script>/g,(_,n)=>{
  let code=r.js[n];
  code=code.replace(/"assets\/hud-energy-'\+colour\+'-v31\.png"/g, "\"'+window.PreviewAsset('hud-energy-'+colour+'-v31.png')+'\"");
  code=code.split("const sampleSource=previewPotions?' src=\"assets/'+potionAssets[i]+'\"':'';").join("const sampleSource=previewPotions?' src=\"'+window.PreviewAsset(potionAssets[i])+'\"':'';");
  code=code.replace(/assets\/([A-Za-z0-9_.-]+\.(?:png|webp|jpe?g|svg|ttf))/gi,(_,name)=>map[name]||'');
  code=code.replace(/'assets\/'\+name/g,'window.PreviewAsset(name)');
  code=code.replace(/'assets\/'\+potionAssets\[i\]/g,'window.PreviewAsset(potionAssets[i])');
  return '<script>'+code+'<\/script>';
 });
 // No OuroborosPotionModelPreview override: pending/unavailable model captures
 // must show exactly the same fallback behavior as the installed web view.
 const pre='<script>window.PreviewAsset=n=>parent.__previewRuntimeAsset('+JSON.stringify(kind)+',n);<\/script>';
 return page.replace('<head>','<head><meta name="color-scheme" content="dark"><style>:root{color-scheme:dark}html,body{background:transparent!important}</style>').replace('<body>','<body>'+pre);
}
window.__previewRuntimeAsset=(kind,n)=>{
 if(n==='character-face.png')return asset('avatar.png');
 const url=DATA[kind].assets&&DATA[kind].assets[n];
 return url?new URL(url,document.baseURI).href:asset(n);
};
window.__previewAsset=n=>asset(n==='character-face.png'?'avatar.png':n);
'''

FIDELITY_JS = '''// Fix33: describe the actual renderer used by each retained scene.
const previewFidelity={
 main:'Native menu simulation · Sample saves and controls',
 inventory:'Native inventory simulation · Sample items and controls',
 dialogue:'Production subtitle panel · Simulated choices · Sample dialogue',
 hud:'Production HUD · Sample values · Same pending-model fallback as the game',
 pause:'Native journal / MCM simulation · Sample quests and settings',
 questart:'Exported quest artwork · Gallery view',
 loading:'Native loading-layout simulation · Sample model and location',
 messages:'Native message simulation · Sample message and controls'
};
function updateFidelityNote(){const note=$('runtimeFidelity');if(note)note.textContent=previewFidelity[current]||'';}
'''

LOADING_TIP_JS = '''// Fix33: use the authored text size and populated-frame visibility.
function updateLoadingTipPreview(){
 const field=$('loadingTipText');if(!field)return;
 const populated=field.textContent.replace(/\\s/g,'').length>0;
 field.parentElement.hidden=!populated;
 if(!populated)return;
 field.style.fontSize=Number(field.dataset.nativeFontSize)+'px';
}
if($('loadingTipText')){
 new MutationObserver(updateLoadingTipPreview).observe($('loadingTipText'),{childList:true,subtree:true,characterData:true});
 updateLoadingTipPreview();document.fonts.ready.then(updateLoadingTipPreview);
}
'''


def copy_asset(raw, suffix, directory):
    validate_asset(raw,suffix)
    name = hashlib.sha256(raw).hexdigest()[:24] + suffix.lower()
    target = directory / name
    if not target.exists() or target.read_bytes() != raw:
        target.write_bytes(raw)
    return 'preview-assets/' + name


def runtime_bundle(directory, asset_directory, override=None):
    def source(name):
        candidate=override/name if override else None
        return candidate if candidate and candidate.is_file() else directory/name
    html = source('index.html').read_text()
    css = {name: source(name).read_text()
           for name in re.findall(r'<link[^>]+href="([^"]+)"', html)}
    js = {name: source(name).read_text()
          for name in re.findall(r'<script\s+src="([^"]+)"', html)}
    assets = {}
    def usable(p,root):return p.is_file() and not any(part.startswith('.') for part in p.relative_to(root).parts)
    files={p.relative_to(directory/'assets').as_posix():p for p in (directory/'assets').rglob('*') if usable(p,directory/'assets')}
    if override:
        files.update({p.relative_to(override/'assets').as_posix():p for p in (override/'assets').rglob('*') if usable(p,override/'assets')})
    for name,file in sorted(files.items()):
        if file.is_file():
            if file.suffix.lower() not in MIMES:
                raise ValueError('Unsupported or unfinished web-view artwork file: '+str(file))
            assets[name] = copy_asset(
                file.read_bytes(), file.suffix, asset_directory)
    return {'html': html, 'css': css, 'js': js, 'assets': assets}


def spinner_art(asset_directory, movie_path=None):
    """Export the actual first spinner frame; keep its production bitmap."""
    movie = Movie.read(movie_path or ROOT / 'runtime/30-Loading-Menu/Interface/loadingmenu.swf')
    definitions = [(c, d) for c, d in movie.tags
                   if c in (32, 36) and int.from_bytes(d[:2], 'little') in (1002, 1003)]
    if len(definitions) != 2:
        raise ValueError('Expected the loading movie spinner bitmap and shape')
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / 'spinner.swf'
        movie = Movie(8, rect([0, 1120, 0, 1120]) + struct.pack('<HH', 30 * 256, 1),
                      definitions + list(tags(place(1003, 1) + tag(1) + tag(0))))
        movie.write(path)
        return copy_asset(skin_svg(path).encode(), '.svg', asset_directory)


def loading_tip_art(asset_directory, movie_path=None):
    """Export the shipped 1217 decoration and only its bitmap dependencies."""
    movie = Movie.read(movie_path or ROOT / 'runtime/30-Loading-Menu/Interface/loadingmenu.swf')
    definitions = {int.from_bytes(d[:2], 'little'): (c, d)
                   for c, d in movie.tags if c in (32, 36, 39)}
    required = set()

    def include(cid):
        if cid in required:
            return
        required.add(cid)
        code, data = definitions[cid]
        if code == 39:
            for c, d in tags(data[4:]):
                if c == 26:
                    assert d[0] == 6, 'Expected static authored tip-frame art'
                    include(int.from_bytes(d[3:5], 'little'))
        elif code == 32:
            _, count = read_rect(data[2:])
            offset = 2 + count
            assert data[offset] == 1, 'Expected one authored fill style'
            if data[offset + 1] in (64, 65, 66, 67):
                include(int.from_bytes(data[offset + 2:offset + 4], 'little'))

    include(1217)
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / 'tip.swf'
        Movie(8, rect([0, 8000, 0, 2860]) + struct.pack('<HH', 30 * 256, 1),
              [entry for cid, entry in definitions.items() if cid in required] +
              list(tags(place(1217, 1) + tag(1) + tag(0)))).write(path)
        return copy_asset(skin_svg(path).encode(), '.svg', asset_directory)


def loading_outer_referenced():
    """Unused, unexported art is not a visible loading-screen frame.

    Check every nested timeline and dynamic export rather than presuming that
    the existence of authored sprite 1001 makes it appear in Skyrim.
    """
    movie = Movie.read(ROOT / 'runtime/30-Loading-Menu/Interface/loadingmenu.swf')

    def inspect(entries):
        for code, data in entries:
            if code == 39 and inspect(tags(data[4:])):
                return True
            if code == 4 and int.from_bytes(data[:2], 'little') == 1001:
                return True
            if code in (26, 70) and data[0] & 2:
                offset = 3 if code == 26 else 4
                if code == 70 and (data[1] & 8 or data[1] & 16):
                    offset = data.index(0, offset) + 1
                if int.from_bytes(data[offset:offset + 2], 'little') == 1001:
                    return True
            if code == 56:  # ExportAssets is required by AVM1 attachMovie.
                count, offset = int.from_bytes(data[:2], 'little'), 2
                for _ in range(count):
                    if int.from_bytes(data[offset:offset + 2], 'little') == 1001:
                        return True
                    offset = data.index(0, offset + 2) + 1
            if code == 59 and int.from_bytes(data[:2], 'little') == 1001:
                return True
        return False

    return inspect(movie.tags)


def geometry_style(loading_outer):
    # Shared authored main-menu coordinates are relative to the bottom-right
    # anchored Menu_mc. The native confirmation backing is 600 x 200.
    confirm = START_PLACEMENTS[590][96]
    buttons = START_PLACEMENTS[590][200]
    x, y = confirm.get('x', -940) + 1280, confirm['y'] + 720
    bx, by = buttons['x'] + 1280 - x, buttons['y'] + 720 - y
    # Loading frame art is authored at [-340,-60] x [55,100] relative to the
    # native TR safe anchor. This sample uses a 20px inset, never browser-wide
    # absolute coordinates. The level frame follows its actual 244 x 64 box.
    safe = 20
    tx = LOAD_PLACEMENTS[164][3]['x']
    ty = LOAD_PLACEMENTS[164][3]['y']
    return f'''<style id="fix33-preview-parity">
.statusline{{flex-wrap:wrap;gap:6px 20px}}
#runtimeFidelity{{color:#c8b4bc;font-size:12px}}
.popup{{left:{x:g}px;top:{y:g}px;width:600px;height:200px;padding:28px}}
.popup h2{{font-size:19px;font-weight:400;margin:0;line-height:1.4}}
.popup p:empty{{display:none}}
.popup p{{font-size:14px;margin:8px 0}}
.popup .buttons{{position:absolute;left:{bx:g}px;top:{by:g}px;gap:18px;justify-content:flex-start}}
.popup .buttons button{{min-width:150px;font-size:16px;padding:7px 20px;line-height:20px}}
.popup .buttons .key{{margin-right:8px}}
#scene-loading .level-banner{{left:{safe+2.5:g}px;top:{safe-8.1:g}px;width:244px;height:64px;padding:8px 21px}}
#scene-loading .level-banner label{{font-size:18px;line-height:24px;justify-content:center;gap:10px;color:#fff}}
#scene-loading .level-banner label span:last-child{{font-size:24px}}
#scene-loading .level-banner .xp-track{{width:194px;margin-top:5px}}
#scene-loading .level-banner .xp-cavity{{--xp-cavity-width:177px}}
#scene-loading .location-banner{{left:{1280-safe-340:g}px;top:{safe+55:g}px;width:280px;height:45px;padding:0 {tx+340:g}px;font-size:20px;line-height:1;display:flex;align-items:center;justify-content:flex-end;color:#fff}}
#scene-loading .load-spinner{{left:1079px;top:642px;bottom:auto;width:56px;height:56px;font-size:0;animation-duration:12s}}
#scene-loading .load-spinner img{{width:100%;height:100%;display:block}}
#scene-loading .loading-outer{{display:{'block' if loading_outer else 'none'}}}
#scene-loading .load-caption{{left:848px;top:276px;right:auto;bottom:auto;width:400px;height:143px;font-size:17.28px;line-height:1.2}}
#scene-loading .loading-tip-frame{{position:absolute;inset:0;width:400px;height:143px;pointer-events:none}}
#scene-loading .loading-tip-text{{position:absolute;left:36.9962539673px;top:23.0010070801px;width:325.9939468384px;height:113.3985900879px;display:flex;align-items:center;justify-content:center;text-align:center;overflow:hidden;font-family:'Futura CondensedLight','Arial Narrow',Arial,sans-serif;color:#fff;font-size:17.28px;line-height:1.2}}
#scene-loading .loading-tip-text>span{{display:block;width:100%;overflow-wrap:break-word}}
</style>'''


def refresh(path=DEFAULT,variant='crimson',version=33):
    path = Path(path)
    original = path.read_text()
    match = EMBEDDED.search(original)
    if not match:
        raise ValueError('Expected the complete packaged preview')
    data = json.loads(match[2])
    required_scenes = ('main', 'inventory', 'dialogue', 'hud', 'pause', 'questart', 'loading', 'messages')
    if not all('id="scene-' + scene + '"' in original for scene in required_scenes):
        raise ValueError('Refusing to update an incomplete preview')
    asset_directory = path.parent / 'preview-assets'
    asset_directory.mkdir(exist_ok=True)
    for name, directory in RUNTIMES.items():
        override=(ROOT/'installer/options/material-crimson-silver/PrismaUI/views'/directory.name) if variant=='silver' else None
        data[name] = runtime_bundle(directory, asset_directory,override)
    loading_movie=ROOT/'installer/options/material-crimson-silver/Interface/loadingmenu.swf' if variant=='silver' else None
    data['assets']['fix33_loading_spinner.svg'] = spinner_art(asset_directory,loading_movie)
    data['assets']['fix33_loading_tip.svg'] = loading_tip_art(asset_directory,loading_movie)
    loading_outer = loading_outer_referenced()
    data['previewBuild'] = {
        'version': version,
        'material': variant,
        'runtime_webviews_refreshed_from_source': True,
        'potion_preview_bypass': False,
        'native_menus_are_simulations': True,
        'in_game_render_verified': False,
        'loading_outer_frame_referenced_by_movie': loading_outer,
        'loading_tip_frame_bounds': [848, 276, 400, 143],
        'loading_tip_text_bounds': [884.9962539673, 299.0010070801, 325.9939468384, 113.3985900879],
        'loading_tip_font_size': 17.27978515625,
    }
    # Placeholder prevents replacements accidentally modifying the embedded
    # production source. Escape script end tags when inserting the JSON again.
    token = '<!-- FIX33_EMBEDDED_PAYLOAD -->'
    html = original[:match.start()] + token + original[match.end():]
    html = re.sub(r'Fix (?:30|31|32)', 'Fix 33', html)
    html = re.sub(r'FIX (?:30|31|32)', 'FIX 33', html)
    html = html.replace('title="Fix 27 subtitle panel"', 'title="Production subtitle panel with sample dialogue"')
    html = html.replace('title="Fix 27 HUD"', 'title="Production HUD with sample game state"')
    html = re.sub(r'<style id="fix(?:31|32|33)-preview-parity">.*?</style>\s*', '', html, flags=re.S)
    html = html.replace('</head>', geometry_style(loading_outer) + '\n</head>', 1)
    html = re.sub(r'function inlineRuntime\(kind\).*?(?=\$\(\'hudRuntime\'\)\.srcdoc)',
                  lambda _: INLINE_RUNTIME, html, count=1, flags=re.S)
    if 'id="runtimeFidelity"' not in html:
        html = re.sub(r'<span>Fix 33 materials · (?:Fix 27 layout and controls · )?Sample game data</span>',
                      '<span id="runtimeFidelity" role="status"></span>', html)
    if 'const previewFidelity=' not in html:
        html = html.replace('function showScene(name){', FIDELITY_JS + 'function showScene(name){', 1)
        html = html.replace("$('screenHint').textContent=hints[name];", "$('screenHint').textContent=hints[name];updateFidelityNote();", 1)
    html = re.sub(r"sampleNote\.textContent='[^']*'", "sampleNote.textContent='Live fallback icons; installed potion captures are unavailable offline.'", html, count=1)
    html = re.sub(r'<div class="load-spinner"[^>]*>.*?</div>',
                  '<div class="load-spinner" aria-label="Loading spinner artwork from the game movie"><img data-asset="fix33_loading_spinner.svg" alt=""></div>', html, count=1, flags=re.S)
    html = html.replace('alt="Illustrative shield in place of the game’s 3D model"',
                        'alt="Sample shield artwork; an installed Skyrim 3D model is not rendered here" title="Sample model artwork"')
    html = html.replace('id="locationLabel">', 'id="locationLabel" title="Sample location">')
    if 'id="loadingTipText"' not in html:
        html = re.sub(r'<div class="load-caption"><h2>(.*?)</h2><div>(.*?)</div></div>',
                      lambda m: '<div class="load-caption"><img class="loading-tip-frame" data-asset="fix33_loading_tip.svg" alt="" aria-hidden="true"><div class="loading-tip-text" id="loadingTipText" data-native-font-size="17.28"><span>' + m[1] + '<br>' + m[2] + '</span></div></div>',
                      html, count=1, flags=re.S)
    html = re.sub(r'data-asset="fix(?:31|32)_loading_tip.svg"', 'data-asset="fix33_loading_tip.svg"', html)
    html = re.sub(r'(id="loadingTipText"\s+data-native-font-size=")[^"]+', r'\g<1>17.28', html)
    if 'function updateLoadingTipPreview()' not in html:
        html = html.replace("$('hudRuntime').srcdoc=inlineRuntime('hud');", LOADING_TIP_JS + "$('hudRuntime').srcdoc=inlineRuntime('hud');", 1)
    html = html.replace('<button id="popupYes">Yes</button><button id="popupNo">Cancel</button>',
                        '<button id="popupYes"><span class="key" data-keyboard="Enter" data-gamepad="A">Enter</span>Yes</button><button id="popupNo"><span class="key" data-keyboard="Tab" data-gamepad="B">Tab</span>No</button>')
    html = html.replace("popup('Begin a new journey?','Preview a new game with the Ouroboros HUD.'", "popup('Start a new game?',''")
    help_text = ('This offline preview preserves all eight scenes and their controls. The HUD and subtitle panel load the current production HTML, CSS and display code with sample game state; the HUD uses its real pending-model fallback. Native menus, inventory, dialogue choices and MCM are interactive HTML simulations using the supplied art, not Skyrim renders. Loading uses sample model artwork and location. Browser fonts and sample controller bindings cannot verify native field fit or input. Runtime loading, masks, native model captures and other-mod interactions still require an in-game check.')
    html = re.sub(r'(<aside class="help" id="help" hidden>).*?(</aside>)', lambda m: m[1] + help_text + m[2], html, count=1, flags=re.S)
    packed = json.dumps(data, separators=(',', ':')).replace('</', '<\\/')
    html = html.replace(token, match[1] + packed + match[3], 1)
    assert html.count('id="scene-') == original.count('id="scene-')
    assert 'window.OuroborosPotionModelPreview=true' not in html
    assert 'id="promptMode"' in html and 'id="board"' in html and 'id="hudRuntime"' in html
    if version==35:
        html=html.replace('Fix 33 preview','Fix 35 PC preview').replace('FIX 33','FIX 35 PC')
        html=html.replace('Loading the complete Fix 33 preview','Loading the complete Fix 35 preview')
    path.write_text(html)
    return {'preview': str(path), 'bytes': path.stat().st_size,
            'scenes_retained': len(required_scenes), 'runtime_views_refreshed': list(RUNTIMES),
            'runtime_asset_entries': {name: len(data[name]['assets']) for name in RUNTIMES},
            'potion_preview_bypass': False, 'native_menu_render_verified': False,
            'loading_outer_frame_referenced_by_movie': loading_outer}


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
