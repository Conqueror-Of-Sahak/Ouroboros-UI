"""Build V13 material libraries, the shared silver frame, and passive wrappers.

The version 3 catalogue is authoritative. Source PNG bytes are never edited.
Already-dark full-resolution materials and the alpha-only shared
frame stay at authored exposure. Original controllers and rim movies remain
byte-identical, while passive runtime wrappers replace their visual owners.
"""
from pathlib import Path
import argparse
import hashlib
import json
import math
import re
import struct
import subprocess
import tempfile
import zlib

from swf import Movie, rect, tag, tags
from build_movies import Art

ROOT = Path(__file__).resolve().parents[1]
ART_ROOT = 'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/'
OUT = ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'
STYLES = ('ash-silver', 'broken-umber', 'carved-walnut', 'moss-emerald',
          'storm-slate', 'ember-codex', 'dusk-parchment')
SURFACES = ('wide', 'upper', 'party', 'footer', 'compact')
CORNERS = ('topLeft', 'topRight', 'bottomLeft', 'bottomRight')
SIDES = ('top', 'bottom', 'left', 'right')
TOOLTIP_TIERS = ('common','uncommon','rare','exquisite','gold')
MAX_TEXTURE_EXTENT = 2560  # R72: 2K output, preserving authored slice coordinates.


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def movie(art, width, height):
    header = rect([0, round(width*20), 0, round(height*20)]) + struct.pack('<HH', 30*256, 1)
    return Movie(8, header, list(tags(b''.join(art.defs) + tag(1) + tag(0))))


def compile_movie(mtasc, std, target, main):
    raw = target.read_bytes()
    if raw[:3] == b'CWS':
        target.write_bytes(b'FWS' + raw[3:8] + zlib.decompress(raw[8:]))
    subprocess.run([str(mtasc), '-cp', str(std), '-cp', str(std.parent/'std8'),
                    '-cp', str(ROOT/'authoring/theme'), '-cp', str(main.parent),
                    '-swf', str(target), '-version', '8', '-main', str(main)], check=True)
    Movie.read(target).write(target)


def validate_image(data, expected=None):
    assert data['asset'].startswith(ART_ROOT), data['asset']
    if expected is not None:
        assert data['asset'] == expected, data['asset']
    path = ROOT/data['asset']
    png = path.read_bytes()
    assert png[:8] == b'\x89PNG\r\n\x1a\n' and png[12:16] == b'IHDR', path
    assert struct.unpack('>II', png[16:24]) == (data['width'], data['height']), path
    assert 0 < max(data['width'], data['height']) <= MAX_TEXTURE_EXTENT, path
    assert png[24] == 8 and png[25] in (2, 6), path
    assert hashlib.sha256(png).hexdigest() == data['sha256'], path
    return data


def validate_rect(source, image):
    assert len(source) == 4
    x, y, w, h = source
    assert all(math.isfinite(v) for v in source)
    assert x >= 0 and y >= 0 and w > 0 and h > 0
    assert x+w <= image['width'] and y+h <= image['height'], (source, image['asset'])


def validate_clip(clip, image):
    if clip['type'] == 'polygon':
        points = clip['points']
        assert 3 <= len(points) <= 16
        turns = []
        for i, point in enumerate(points):
            x, y = point
            assert math.isfinite(x) and math.isfinite(y)
            assert 0 <= x <= image['width'] and 0 <= y <= image['height']
            b, c = points[(i+1) % len(points)], points[(i+2) % len(points)]
            turns.append((b[0]-x)*(c[1]-b[1])-(b[1]-y)*(c[0]-b[0]))
        assert all(n > 0 for n in turns) or all(n < 0 for n in turns), 'Use a convex material clip'
    else:
        assert clip['type'] == 'inset' and len(clip['referenceInsets']) == 4
        assert all(math.isfinite(v) and v >= 0 for v in clip['referenceInsets'])


def validate_profile(profile):
    assert 2 <= len(profile) <= 32
    assert all(len(row) == 4 and all(math.isfinite(v) and 0 <= v <= 255 for v in row) for row in profile)


def catalogue():
    value = json.loads((ROOT/'authoring/book-cover-variants.json').read_text())
    assert value['version'] == 3 and value['default'] in STYLES
    render = value['rendering']
    assert render['materialBrightness'] == 1 and render['frameBrightness'] == 1
    assert render['upperMaterialAlpha'] == .8 and render['upperMaterialFeather'] == [72, 12]
    assert render['ornamentTiling'] is False and render['anisotropicArtworkScaling'] is False
    assert tuple(v['id'] for v in value['variants']) == STYLES
    for item in value['variants']:
        material = validate_image(item['material'], ART_ROOT+'book-covers/'+item['id']+'-material.png')
        validate_rect(material['sourceRect'], material)
        assert material['sourceRect'] == [0, 0, material['width'], material['height']]
        if 'crest' in item:
            assert item['id'] in ('storm-slate', 'ember-codex')
            validate_image(item['crest'], ART_ROOT+'book-covers/'+item['id']+'-bindings.png')
            validate_rect(item['crest']['sourceRect'], item['crest'])
    family = value['frameFamily']
    assert set(family['assets']) == {'wide', 'bindings'}
    for key, image in family['assets'].items():
        validate_image(image, ART_ROOT+'book-covers/frame-silver-'+key+'.png')
        assert (ROOT/image['asset']).read_bytes()[25] == 6, 'Shared frames require source alpha'
    assert set(family['surfaces']) == set(SURFACES)
    for name, surface in family['surfaces'].items():
        image = family['assets'][surface['image']]
        validate_rect(surface['sourceRect'], image)
        assert len(surface['referenceSize']) == 2 and all(v > 0 for v in surface['referenceSize'])
        validate_clip(surface['materialClip'], image)
        if surface.get('fit') == 'assembled':
            assembly = surface['assembly']
            assert set(assembly['corners']) == set(CORNERS)
            assert set(assembly['rails']) == set(SIDES)
            for corner in assembly['corners'].values():
                validate_rect(corner['sourceRect'], image)
                assert 0 < corner['referenceScale'] <= 1
            for rail in assembly['rails'].values():
                validate_rect(rail['sourceRect'], image)
                assert rail['method'] == 'continuousProfile'
                validate_profile(rail['profileRgba'])
            if name == 'wide':
                magic = assembly['roleProfiles']['magic']
                assert 0 < magic['upperCornerMultiplier'] <= 1
                assert len(magic['protectedRect']) == 4 and all(v > 0 for v in magic['protectedRect'])
                assert magic['minimumAlpha16ClearanceReference'] > 0
        else:
            assert surface['fit'] == 'intact'
    dynamic = family['dynamic']; image = family['assets'][dynamic['image']]
    validate_rect(dynamic['sourceRect'], image); validate_clip(dynamic['materialClip'], image)
    assert set(dynamic['corners']) == set(CORNERS) and set(dynamic['cleanRails']) == set(SIDES)
    for source in [*dynamic['corners'].values(), *dynamic['cleanRails'].values()]:
        validate_rect(source, image)
    assert dynamic['railStyle']['method'] == 'continuousProfile'
    for profile in dynamic['railStyle']['profilesRgba'].values():
        validate_profile(profile)
    return value


def cpp_float(value):
    result = f'{float(value):.10g}'
    if '.' not in result and 'e' not in result:
        result += '.0'
    return result+'f'


def values(numbers):
    return '{'+','.join(cpp_float(v) for v in numbers)+'}'


def region(image, source=None, reference=None):
    return 'Region{"'+image['asset'][len(ART_ROOT):]+'",'+cpp_float(image['width'])+','+cpp_float(image['height'])+','+values(source or image['sourceRect'])+','+values(reference or image['referenceSize'])+'}'


def frame_rail(source, thickness, inset, overlap, join, profile):
    samples = '{{'+','.join(values(row) for row in profile)+'}}'
    return 'FrameRail{'+values(source)+','+','.join(cpp_float(v) for v in (thickness,inset,overlap,join))+','+samples+','+str(len(profile))+'}'


def native_metadata(value):
    path = ROOT/'native/GridInventory/src/ui/OuroborosBookCoverAssets.h'
    family = value['frameFamily']
    lines = ['#pragma once', '#include "ui/OuroborosBookCoverStyles.h"', '',
             '// Generated from the validated V13 book-cover-variants.json.',
             '// Materials and alpha-only frames keep their native PNG pixels.',
             '// Full corner ornaments are uniform; straight metal never repeats.',
             'namespace FUI::OuroborosBookCoverAssets {',
             'using namespace OuroborosBookCoverStyles;',
             'inline constexpr float MagicUpperCornerMultiplier = '+cpp_float(family['surfaces']['wide']['assembly']['roleProfiles']['magic']['upperCornerMultiplier'])+';',
             'inline constexpr std::array<Region,7> Materials{{']
    lines += ['    '+region(item['material'])+',' for item in value['variants']]
    lines += ['}};', 'inline constexpr std::array<Region,7> Crests{{']
    lines += ['    '+(region(item['crest']) if 'crest' in item else 'Region{}')+',' for item in value['variants']]
    lines += ['}};', 'inline constexpr std::array<FrameSpec,5> Frames{{']
    for role in SURFACES:
        surface = family['surfaces'][role]; image = family['assets'][surface['image']]
        assembled = surface.get('fit') == 'assembled'; clip = surface['materialClip']
        points = clip.get('points', []); inset = clip.get('referenceInsets', [0,0,0,0])
        point_init = '{{'+','.join(values(p) for p in points)+'}}'
        corners = '{}'; rails = '{}'
        if assembled:
            a = surface['assembly']
            corners = '{{'+','.join('FrameCorner{'+values(a['corners'][k]['sourceRect'])+','+cpp_float(a['corners'][k]['referenceScale'])+'}' for k in CORNERS)+'}}'
            rails = '{{'+','.join(frame_rail(a['rails'][k]['sourceRect'], a['rails'][k]['referenceThickness'], a['rails'][k]['referenceInset'], a['rails'][k]['referenceOverlap'], a['rails'][k]['referenceJoinLength'], a['rails'][k]['profileRgba']) for k in SIDES)+'}}'
        lines.append('    FrameSpec{'+region(image, surface['sourceRect'], surface['referenceSize'])+','+str(assembled).lower()+','+point_init+','+str(len(points))+','+values(inset)+','+corners+','+rails+'}, // '+role)
    d = family['dynamic']; style = d['railStyle']; image = family['assets'][d['image']]
    dynamic_rails = '{{'+','.join(frame_rail(d['cleanRails'][k], style['referenceThickness'], style['referenceInset'], style['referenceOverlap'], style['referenceJoinLength'], style['profilesRgba'][k]) for k in SIDES)+'}}'
    lines += ['}};', 'inline constexpr DynamicSpec Dynamic{'+region(image,d['sourceRect'],[480,300])+',{{'+','.join(values(d['corners'][k]) for k in CORNERS)+'}},'+dynamic_rails+','+values(d['materialClip']['referenceInsets'])+','+','.join(cpp_float(v) for v in (d['profiles']['dialogue']['cornerReferenceExtent'],d['profiles']['dialogue']['outsetReferencePixels'],d['profiles']['roomy']['cornerReferenceExtent']))+'};',
              'inline constexpr const Region& Material(std::size_t style) {return Materials[style<Styles.size()?style:Default];}',
              'inline constexpr const Region& Crest(std::size_t style) {return Crests[style<Styles.size()?style:Default];}',
              'inline constexpr const FrameSpec& Frame(SurfaceKind kind) {const auto i=static_cast<std::size_t>(kind);return Frames[i<Frames.size()?i:0];}', '}', '']
    path.write_text('\n'.join(lines))
    return path


def as2_literal(value):
    return re.sub(r'"([A-Za-z_][A-Za-z_0-9]*)":', r'\1:', json.dumps(value,separators=(',',':')))


def as2_metadata(value):
    """Baked geometry only; split classes stay below AVM1's 32K class limit."""
    path = ROOT/'authoring/theme/OuroborosBookCoverData.as'
    family = value['frameFamily']
    lines = ['// Generated from book-cover-variants.json; no source bitmap edits.',
             'class OuroborosBookCoverData {']
    for role in SURFACES:
        source = family['surfaces'][role]
        name = 'OuroborosBookCover'+role.title()+'Data'
        (path.parent/(name+'.as')).write_text(
            '// Generated measured geometry. Original PNG pixels remain unchanged.\n'
            'class '+name+' {\n    static function get():Object {return '+as2_literal(source)+';}\n}\n')
        lines.append('    static function '+role+'():Object {return '+name+'.get();}')
    (path.parent/'OuroborosBookCoverDynamicData.as').write_text(
        '// Generated measured geometry. Original PNG pixels remain unchanged.\n'
        'class OuroborosBookCoverDynamicData {\n    static function get():Object {return '+as2_literal(family['dynamic'])+';}\n}\n')
    lines.append('    static function dynamicSpec():Object {return OuroborosBookCoverDynamicData.get();}')
    lines += ['    static function frame(role:String):Object {',
              '        if(role=="upper")return upper();if(role=="party")return party();',
              '        if(role=="footer")return footer();if(role=="compact")return compact();',
              '        return wide();', '    }', '}', '']
    path.write_text('\n'.join(lines))
    return path


def unchanged_menu_movies():
    result = []
    for base in ('runtime/15-Ouroboros-Menu-Theme', 'runtime/30-Loading-Menu',
                 'installer/options/material-ultra-silver', 'installer/options/material-crimson',
                 'installer/options/material-crimson-silver'):
        for name in ('journal_frame_r43', 'ouroboros_theme', 'loading_backdrop_r7'):
            path = ROOT/base/'Interface/Ouroboros'/(name+'.swf')
            if path.is_file():
                result.append({'path':path.relative_to(ROOT).as_posix(),'sha256':sha256(path)})
    assert len(result) == 12, 'Protect all original controller/rim/backdrop movies'
    return result



def tooltip_metadata():
    """Validate the independently authored rarity atlases and emit their bounds.

    This path changes no PNGs or SWFs and can run before the seven menu-cover
    styles are finalized. Item rarity is read from live native data, never
    inferred from the selected optional book background or a tempering name.
    """
    manifest = ROOT/'authoring/rarity-tooltip-variants.json'
    provenance = json.loads(manifest.read_text())
    assert provenance['version']==1
    rendering = provenance['rendering']
    assert rendering['referenceWidth']==360
    assert math.isfinite(rendering['materialBrightness']) and 0<rendering['materialBrightness']<=1
    assert rendering['frameBrightness']==1.0
    assert rendering['titleFontReferencePixels']==22 and rendering['bodyFontReferencePixels']==17
    assert 0<rendering['joinFadeReferencePixels']<=20
    assert 20<=rendering['joinSideProtectionReferencePixels']<=60
    material=provenance['materialAsset']
    assert material['asset']==ART_ROOT+'book-covers/inventory-tooltip-material.png'
    material_path=ROOT/material['asset']
    material_png=material_path.read_bytes()
    assert material_png[:8]==b'\x89PNG\r\n\x1a\n' and material_png[12:16]==b'IHDR'
    assert struct.unpack('>II',material_png[16:24])==(material['width'],material['height'])
    assert material_png[24]==8 and material_png[25] in (2,6)
    assert 0<max(material['width'],material['height'])<=MAX_TEXTURE_EXTENT
    assert hashlib.sha256(material_png).hexdigest()==material['sha256']
    mx,my,mw,mh=material['sourceRect']
    assert all(math.isfinite(n) for n in (mx,my,mw,mh))
    assert mx>=0 and my>=0 and mw>0 and mh>0
    assert mx+mw<=material['width'] and my+mh<=material['height']
    variants = provenance['tiers']
    assert tuple(v['id'] for v in variants)==TOOLTIP_TIERS
    records = []
    for variant in variants:
        asset = variant['asset']
        assert asset['asset']==ART_ROOT+f"book-covers/inventory-tooltip-{variant['id']}.png"
        source = ROOT/asset['asset']
        png = source.read_bytes()
        assert png[:8]==b'\x89PNG\r\n\x1a\n' and png[12:16]==b'IHDR'
        assert struct.unpack('>II',png[16:24])==(asset['width'],asset['height'])
        assert png[24]==8 and png[25] in (2,6)
        assert 0<max(asset['width'],asset['height'])<=MAX_TEXTURE_EXTENT
        assert hashlib.sha256(png).hexdigest()==asset['sha256']
        assert set(variant['surfaces'])=={'header','footer','material'}
        for name,surface in variant['surfaces'].items():
            x,y,w,h = surface['sourceRect']
            assert all(math.isfinite(v) for v in (x,y,w,h))
            assert x>=0 and y>=0 and w>0 and h>0
            assert x+w<=asset['width'] and y+h<=asset['height'], (variant['id'],name)
        layout = variant['layout']
        assert all(math.isfinite(layout[k]) for k in ('titleTop','sideInset','railInset'))
        assert 0<=layout['titleTop']<=150
        assert 12<=layout['sideInset']<=80 and 0<=layout['railInset']<layout['sideInset']
        assert isinstance(layout['railColor'],str) and len(layout['railColor'])==7 and layout['railColor'][0]=='#'
        assert 0<=int(layout['railColor'][1:],16)<=0xffffff
        for key in ('headerRailInset','footerRailInset'):
            value=layout.get(key,layout['railInset'])
            assert math.isfinite(value) and 0<=value<layout['sideInset']
        records.append(variant)
    lines = ['#pragma once','#include "ui/OuroborosTooltipLayout.h"','#include <array>',
        '#include <cstddef>','',
        '// Generated by authoring/build_book_cover_backgrounds.py --tooltips-only',
        '// from authoring/rarity-tooltip-variants.json. Each tier uses original art.',
        'namespace FUI::OuroborosTooltipArt {','using Rect=OuroborosTooltipLayout::Rect;',
        f'inline constexpr float MaterialBrightness={cpp_float(rendering["materialBrightness"])};',
        'inline constexpr unsigned MaterialChannel=static_cast<unsigned>(MaterialBrightness*255.f+.5f);',
        f'inline constexpr float TitleFontSize={cpp_float(rendering["titleFontReferencePixels"])};',
        f'inline constexpr float BodyFontSize={cpp_float(rendering["bodyFontReferencePixels"])};',
        f'inline constexpr float JoinFade={cpp_float(rendering["joinFadeReferencePixels"])};',
        f'inline constexpr float JoinSideProtection={cpp_float(rendering["joinSideProtectionReferencePixels"])};',
        'struct MaterialSource {const char* asset;float imageWidth,imageHeight;Rect source;};',
        f'inline constexpr MaterialSource Material{{"{material["asset"][len(ART_ROOT):]}",'
        f'{cpp_float(material["width"])},{cpp_float(material["height"])},'
        '{'+','.join(cpp_float(n) for n in material['sourceRect'])+'}};',
        'struct Artwork {','    const char* id;','    const char* asset;',
        '    float imageWidth,imageHeight;','    Rect header,footer,material;',
        '    float titleTop=34,sideInset=30,railInset=8;',
        '    float headerRailInset=-1,footerRailInset=-1;',
        '    unsigned railColour=0x534c43;','};',
        'inline constexpr std::array<Artwork,5> Styles{{']
    for variant in records:
        asset = variant['asset']
        boxes = [','.join(cpp_float(n) for n in variant['surfaces'][role]['sourceRect'])
                 for role in ('header','footer','material')]
        layout = variant['layout']
        values = ','.join(cpp_float(layout[k]) for k in ('titleTop','sideInset','railInset'))
        values += ','+','.join(cpp_float(layout.get(k,layout['railInset'])) for k in ('headerRailInset','footerRailInset'))
        values += ',0x'+layout['railColor'][1:]
        lines.append(f'    {{"{variant["id"]}","{asset["asset"][len(ART_ROOT):]}",'
                     f'{cpp_float(asset["width"])},{cpp_float(asset["height"])},'
                     +','.join('{'+box+'}' for box in boxes)+','+values+'},')
    lines += ['}};','constexpr const Artwork& For(unsigned tier) {return Styles[(std::min)(tier,4u)];}',
        'inline OuroborosTooltipLayout::Metrics Metrics(unsigned tier) {',
        '    const auto& art=For(tier);','    OuroborosTooltipLayout::Metrics m;',
        '    m.headerHeight=m.width*art.header.h/art.header.w;',
        '    m.footerHeight=m.width*art.footer.h/art.footer.w;',
        '    m.titleTop=art.titleTop;m.sideInset=art.sideInset;','    return m;','}','}','']
    path = ROOT/'native/GridInventory/src/ui/OuroborosTooltipArt.h'
    path.write_text('\n'.join(lines))
    return {'manifest':manifest.relative_to(ROOT).as_posix(),'manifest_sha256':sha256(manifest),
            'native_header':path.relative_to(ROOT).as_posix(),'native_header_sha256':sha256(path),
            'tiers':records,'frame_brightness':1.0,'material_brightness':rendering['materialBrightness'],
            'rendering':rendering,
            'shared_material_asset':material,
            'ornament_fit':'whole header and footer; one uniform scale per piece',
            'body_fit':'one tall material; constant width-fit scale; vertical crop only; quiet 12px join fade; narrow antique double rules',
            'font_reduced_to_fit':False,'description_truncated':False}



def add_export(art, exports, image, source, name):
    x, y, width, height = source
    shape = art.picture((0,width,0,height), image['asset'][len(ART_ROOT):],
                        (x,x+width,y,y+height))
    sprite = art.id(); art.defs.append(art.sprite(sprite,[shape]))
    exports.append((sprite,name))


def finish_exports(art, exports):
    art.defs.append(tag(56, struct.pack('<H',len(exports))+b''.join(
        struct.pack('<H',cid)+name.encode()+b'\0' for cid,name in exports)))


def bitmap_sizes(path):
    return [list(struct.unpack('<HH',data[3:7])) for code,data in Movie.read(path).tags if code==36]


def stage_wrapper(target):
    paths = [target]
    for material in ('material-ultra-silver','material-crimson'):
        overlay = ROOT/'installer/options'/material/'Interface/Ouroboros'/target.name
        if overlay.exists():
            overlay.write_bytes(target.read_bytes()); paths.append(overlay)
    return paths


def build(mtasc, std):
    value = catalogue()
    assert all(v['material'].get('authored_dark') is True for v in value['variants']), 'Final generated-dark materials are required'
    before = unchanged_menu_movies()
    protected = {}
    tooltip_manifest = ROOT/'authoring/rarity-tooltip-variants.json'
    if tooltip_manifest.exists():
        tip = json.loads(tooltip_manifest.read_text())
        paths = [tooltip_manifest,ROOT/'native/GridInventory/src/ui/OuroborosTooltipArt.h']
        paths += [ROOT/v['asset']['asset'] for v in tip['tiers']]+[ROOT/tip['materialAsset']['asset']]
        protected = {p.relative_to(ROOT).as_posix():sha256(p) for p in paths}
    native = native_metadata(value); data = as2_metadata(value)
    OUT.mkdir(parents=True,exist_ok=True); (OUT/'book-covers').mkdir(exist_ok=True)
    libraries = []; family = value['frameFamily']; shared = Art(); exports = []
    for role in ('upper','party','footer','compact'):
        surface = family['surfaces'][role]
        add_export(shared,exports,family['assets'][surface['image']],surface['sourceRect'],'Frame_'+role)
    for name,spec in family['surfaces']['wide']['assembly']['corners'].items():
        add_export(shared,exports,family['assets']['wide'],spec['sourceRect'],'Frame_wide_'+name)
    for name,source in family['dynamic']['corners'].items():
        add_export(shared,exports,family['assets'][family['dynamic']['image']],source,'Frame_dynamic_'+name)
    assert len(shared.images)==2
    finish_exports(shared,exports)
    target = OUT/'book-covers/shared-silver-frame.swf'
    movie(shared,1642.9333333333,865).write(target)
    compile_movie(mtasc,std,target,ROOT/'authoring/theme/OuroborosBookCoverFrameLibrary.as')
    assert sorted(bitmap_sizes(target)) == sorted([[a['width'],a['height']] for a in family['assets'].values()])
    frame_record = {'movie':target.relative_to(ROOT).as_posix(),'sha256':sha256(target),
                    'assets':family['assets'],'exports':[name for cid,name in exports],
                    'embedded_bitmaps':bitmap_sizes(target),'brightness':1.0,
                    'whole_corner_pixels':True,'continuous_profile_rails':True}
    with tempfile.TemporaryDirectory(prefix='ouroboros-v13-material-') as work:
        for variant in value['variants']:
            art = Art(); exported = []; material = variant['material']
            add_export(art,exported,material,material['sourceRect'],'Material')
            sizes = {'material':[material['sourceRect'][2],material['sourceRect'][3]]}
            if 'crest' in variant:
                crest = variant['crest']; add_export(art,exported,crest,crest['sourceRect'],'Crest')
                sizes['crest'] = crest['sourceRect'][2:]
            assert len(art.images)==len(sizes)
            finish_exports(art,exported)
            target = OUT/'book-covers'/(variant['id']+'.swf')
            movie(art,material['width'],material['height']).write(target)
            name = 'OuroborosMaterial'+''.join(x.title() for x in variant['id'].split('-'))
            entry = Path(work)/(name+'.as')
            entry.write_text('class '+name+' {\n    static function main(mc:MovieClip):Void {\n'
                             '        mc.__bookMaterial=new OuroborosBookCoverRaster(mc,'+as2_literal(sizes)+');\n'
                             '    }\n}\n')
            compile_movie(mtasc,std,target,entry)
            expected = [[material['width'],material['height']]]
            if 'crest' in variant: expected.append([variant['crest']['width'],variant['crest']['height']])
            assert sorted(bitmap_sizes(target))==sorted(expected)
            libraries.append({'theme':variant['id'],'material':material,'crest':variant.get('crest'),
                              'movie':target.relative_to(ROOT).as_posix(),'sha256':sha256(target),
                              'embedded_bitmaps':bitmap_sizes(target),'exports':[n for cid,n in exported],
                              'material_brightness':1.0,'material_rgb_transform':False})
    wrappers = []
    entries = [
        ('journal_surface',1178,648,'OuroborosBook59Surface.as','wide material, host aligned'),
        ('journal_panel',1232,664,'OuroborosBook59Panel.as','material plus shared frame in original edging holder'),
        ('book_cover_loading',1280,720,'OuroborosBookCoverLoading.as','material at BlackR42; shared frame replaces LoadingOuterFrameR42 contents'),
        ('message_panel_r43',480,300,'NordicFit43_message_panel.as','shared dynamic frame and authored material'),
        ('dialogue_choices_r43',360,200,'NordicFit43_dialogue_choices.as','shared dynamic frame and authored material')]
    for name,width,height,entry,scope in entries:
        target = OUT/(name+'.swf'); movie(Art(),width,height).write(target)
        compile_movie(mtasc,std,target,ROOT/'authoring/theme'/entry)
        assert bitmap_sizes(target)==[], 'Passive wrappers must not embed any old frame or leather'
        for path in stage_wrapper(target):
            wrappers.append({'path':path.relative_to(ROOT).as_posix(),'sha256':sha256(path),
                             'entry_class':entry,'scope':scope,'embedded_bitmaps':0})
    # The new generation can never silently mutate protected original movies,
    # tooltip artwork, or source pixels while it compiles its passive wrappers.
    for row in before:
        assert sha256(ROOT/row['path'])==row['sha256'], row['path']
    for name,sha in protected.items():
        assert sha256(ROOT/name)==sha, name
    assert catalogue()==value, 'Catalogue or PNGs changed during compilation'
    source_files = [ROOT/'authoring/build_book_cover_backgrounds.py']
    source_files += [ROOT/'authoring/theme'/name for name in (
        'OuroborosBookCoverData.as','OuroborosBookCoverFrameRaster.as','OuroborosBookCoverFrameLibrary.as',
        'OuroborosBookCoverRaster.as','OuroborosBookCoverSurface.as','OuroborosBookCoverFramedPanel.as',
        'OuroborosBookCoverJournal.as','OuroborosBookCoverLoading.as','OuroborosBook59Surface.as',
        'OuroborosBook59Panel.as','NordicFit43_message_panel.as','NordicFit43_dialogue_choices.as')]
    source_files += [ROOT/'authoring/theme'/('OuroborosBookCover'+role.title()+'Data.as')
                     for role in (*SURFACES, 'dynamic')]
    report = {'revision':13,'compiler':'MTASC 1.14','catalogue_sha256':sha256(ROOT/'authoring/book-cover-variants.json'),
              'shared_frame_library':frame_record,'libraries':libraries,'wrappers':wrappers,
              'native_metadata':{'path':native.relative_to(ROOT).as_posix(),'sha256':sha256(native)},
              'as2_metadata':{'path':data.relative_to(ROOT).as_posix(),'sha256':sha256(data)},
              'source_files':[{'path':p.relative_to(ROOT).as_posix(),'sha256':sha256(p)} for p in source_files],
              'material_brightness':1.0,'frame_brightness':1.0,'materials_authored_dark':True,
              'runtime_material_darkening':False,'source_bitmaps_unmodified':True,
              'upper_material_opacity':.8,'upper_native_material_fade':[72,12],
              'uniform_corner_fitting':True,'ornament_tiling':False,'anisotropic_artwork_scaling':False,
              'single_crop_material':True,'frame_style_shared_between_finish_editions':True,
              'retired_per_theme_frames_exported':False,'retained_old_bindings_usage':'Only declared optional crest crops for Storm Slate and Ember Codex',
              'old_main_perimeter_visual_owner_replaced':True,
              'journal_owner':'Original __OuroborosEdging holder; old art child hidden; shared frame child follows live registration',
              'loading_owner':'Original LoadingOuterFrameR42 instance; only contents replaced; controller alpha and fog-mask driver retained',
              'unchanged_original_movies':before,'protected_rarity_assets':protected,
              'windows_dll_built':False,'skyrim_tested':False}
    path = ROOT/'docs/Book-Cover-Scaleform-QA.json';path.write_text(json.dumps(report,indent=2)+'\n')
    return report



if __name__ == '__main__':
    raise SystemExit('Retired generator: use build_original_assets_r81.py and build_original_movies_r81.py. Older generators restore superseded artwork.')
if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--mtasc',type=Path);parser.add_argument('--std',type=Path)
    parser.add_argument('--metadata-only',action='store_true',help='Validate final V3 artwork and emit shared native/AS2 geometry; no SWFs')
    parser.add_argument('--tooltips-only',action='store_true',help='Validate the independent rarity atlases and emit their native header; no book-art changes')
    args=parser.parse_args()
    if args.tooltips_only:
        result=tooltip_metadata()
    elif args.metadata_only:
        value=catalogue();native=native_metadata(value);data=as2_metadata(value)
        result={'version':3,'native_header':str(native),'sha256':sha256(native),'as2_data':str(data),'as2_sha256':sha256(data)}
    else:
        if args.mtasc is None or args.std is None:
            parser.error('--mtasc and --std are required unless a metadata-only mode is selected')
        result=build(args.mtasc.resolve(),args.std.resolve())
    print(json.dumps(result,indent=2))
