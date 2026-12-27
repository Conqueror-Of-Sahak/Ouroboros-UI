"""Refresh the complete eight-scene preview from the current runtime artwork.

Usage: python authoring/build_preview.py preview/Ouroboros_Fix_33_Preview.html
Embedded and locally packaged complete previews are supported. This script
retains their scene controls; it never constructs a reduced demonstration.
"""
from pathlib import Path
import argparse, base64, hashlib, json, re, struct, tempfile
import xml.etree.ElementTree as E
import build_movies
from build_movies import Art, ROOT, ART
from build_theme import movie, journal_surface
from skin_svg import skin_svg
from swf import Movie, place, rect, tag, tags
from package_preview import package as package_preview, read_asset
from refresh_preview_runtime import refresh as refresh_runtime_preview
from optimize_preview import optimize as optimize_preview

OUT = ROOT / 'preview/Ouroboros_Fix_33_Preview.html'


def uri(data, mime='image/svg+xml'):
    if isinstance(data, str): data=data.encode()
    return 'data:'+mime+';base64,'+base64.b64encode(data).decode()


def as_svg(a, w, h, ids, tx=0, ty=0):
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp)/'skin.swf'
        movie(a,w,h,[place(cid,i+1,tx=tx*20,ty=ty*20) for i,cid in enumerate(ids)]).write(p)
        return skin_svg(p)


def native_frame(w,h,d,main):
    a=Art();return as_svg(a,w,h,a.frame((0,w,0,h),19*1865/1280))


VISUAL_SKINS = (
    'journal_panel','journal_frame','journal_surface','journal_well',
    'dialogue_choices','dialogue_selection','dialogue_exit','message_panel',
    'selection_plate','prompt_plate','scroll_thumb','meter',
    'ornate_rail_h','ornate_rail_v','ornate_rail_tile','ornate_rail_centre',
)


def locked_cell_svg(value, source_directory):
    # One precomposited marker carries the same 153/255 alpha as Grid.cpp.
    bitmap=uri((ART/'ouroboros_lock_x_v035.png').read_bytes(),'image/png')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><image href="{bitmap}" width="192" height="192" opacity="0.6"/></svg>'


def grid_lattice_svg(columns=22, rows=12, cell=42.75):
    """Native Grid::DrawCellLattice at the preview's reference scale."""
    width, height = columns*cell, rows*cell
    rw, rh = Art.metrics['ouroboros_vine_rail.png']
    thickness, shadow = 1.9, 2.65
    step = thickness*rw/rh
    bitmap = uri((ART/'ouroboros_vine_rail.png').read_bytes(), 'image/png')
    defs=(f'<image id="rail" width="{rw}" height="{rh}" href="{bitmap}"/>'
          f'<pattern id="h" patternUnits="userSpaceOnUse" width="{step}" height="{thickness}"><use href="#rail" transform="scale({thickness/rh})"/></pattern>'
          f'<pattern id="v" patternUnits="userSpaceOnUse" width="{thickness}" height="{step}"><use href="#rail" transform="translate({thickness} 0) rotate(90) scale({thickness/rh})"/></pattern>')
    pieces=[]
    for column in range(columns+1):
        x=column*cell
        pieces.append(f'<path d="M{x} 0V{height}" stroke="#040505" stroke-opacity="{110/255}" stroke-width="{shadow}"/>')
        pieces.append(f'<svg x="{x-thickness/2}" y="0" width="{thickness}" height="{height}" overflow="hidden"><rect width="{thickness}" height="{height}" fill="url(#v)" opacity="0.412"/></svg>')
    for row in range(rows+1):
        y=row*cell
        pieces.append(f'<path d="M0 {y}H{width}" stroke="#040505" stroke-opacity="{110/255}" stroke-width="{shadow}"/>')
        pieces.append(f'<svg x="0" y="{y-thickness/2}" width="{width}" height="{thickness}" overflow="hidden"><rect width="{width}" height="{thickness}" fill="url(#h)" opacity="0.412"/></svg>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}"><defs>{defs}</defs>'+''.join(pieces)+'</svg>'


def refresh_xp_frames(assets):
    """Keep each existing preview cavity while refreshing its authored material."""
    for key, width in (('fix23_hud_xp_frame.svg',320), ('fix23_loading_xp_frame.svg',252)):
        a=Art(); assets[key]=uri(as_svg(a,width,20,a.level_frame((0,width,0,20),(8,width-8,4,16))))
    # RasterLevelBar keeps the original 302x40 inventory box and its exact
    # 100/124 and 41/124 inset ratios. Its decorative frame follows that cavity.
    width,height=302,40
    cx0,cx1,cy0,cy1=100*height/124,width-100*height/124,41*height/124,height-41*height/124
    unit=(cy1-cy0)/12
    frame=(cx0-8*unit,cx1+8*unit,cy0-4*unit,cy1+4*unit)
    a=Art();assets['fix24_inventory_xp_frame.svg']=uri(as_svg(a,width,height,a.level_frame(frame,(cx0,cx1,cy0,cy1))))


FIX33_STYLE = r'''
<style id="fix33-material-only">
.quest-card:before{background:none}
.quest-card img{left:20px;right:auto;top:50%;width:calc(100% - 40px);height:100px;object-fit:contain;transform:translateY(-50%);pointer-events:none}
.quest-card h2{top:50%;left:8%;width:84%;transform:translateY(-50%)}
.quest-heading{height:64px}
.quest-heading img{left:0;top:50%;width:100%;height:100px;object-fit:contain;transform:translateY(-50%)}
.pause-right .quest-heading h2{top:50%;left:8%;width:84%;transform:translateY(-50%)}
.pause-head:after,.pause-right>h2:after,.spell-details>.rule:after{display:none;background:none}
.board{background:rgba(0,0,0,0.5490196078431373)}
.board-inner{background:var(--grid-lattice) 0 0/940.5px 513px no-repeat;border:0}
#scene-dialogue .choice-list button{font-size:14px}
</style>
'''


def build(source, destination=None, variant='crimson'):
    global ART
    silver=ROOT/'installer/options/material-crimson-silver'
    ART=(silver/'SKSE/Plugins/GridInventory_ink' if variant=='silver' else
         ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink')
    build_movies.ART=ART
    out=destination or OUT
    skins=(silver/'Interface/Ouroboros' if variant=='silver' else
           ROOT/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros')
    main_movie=(silver/'Interface/startmenu.swf' if variant=='silver' else
                ROOT/'runtime/20-Main-Menu/Interface/startmenu.swf')
    original=source.read_text()
    match=re.search(r'<script id="embedded" type="application/json">(.*?)</script>',original,re.S)
    if not match: raise ValueError('Expected the complete preview with embedded HUD and dialogue metadata')
    data=json.loads(match[1]);assets=data['assets']
    original_logic=re.findall(r'<script>(.*?)</script>',original,re.S)[-1]
    assert all('scene-'+name in original for name in ('main','inventory','dialogue','hud','pause','questart','loading','messages'))
    assert 'promptMode' in original and 'hud' in data and 'dialogue' in data
    for name,value in list(assets.items()):
        if not value.startswith('data:'):
            raw,mime,_=read_asset(value,source.parent)
            assets[name]=uri(raw,mime)
    # The old preview also used inventory textures directly, outside its SWF
    # exports. Refresh those bytes so no old brown material remains by accident.
    for name in list(assets):
        path=ART/name
        if path.is_file() and path.suffix.lower()=='.png':
            assets[name]=uri(path.read_bytes(),'image/png')
    # CSS border-image slices are logical pixels too. An intrinsic-size SVG
    # wrapper preserves their old bounds while displaying the complete 2K PNG.
    name='ouroboros_raster_equipment_source.png';lw,lh=Art.metrics[name]
    assets['fix33_equipment_logical.svg']=uri(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{lw}" height="{lh}" viewBox="0 0 {lw} {lh}">'
        f'<image width="{lw}" height="{lh}" preserveAspectRatio="none" href="{assets[name]}"/></svg>')
    for name in VISUAL_SKINS:
        assets[name+'.svg']=uri(skin_svg(skins/(name+'.swf')))
    dialogue=(silver/'PrismaUI/views/OuroborosDialogue' if variant=='silver' else
              ROOT/'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue')
    assets['ouroboros_menu_frame_v26.svg']=uri((dialogue/'assets/ouroboros_menu_frame_v26.svg').read_bytes())
    assets['ouroboros_menu_carved_v030.png']=uri((ART/'ouroboros_menu_carved_v030.png').read_bytes(),'image/png')
    assets['fix18_locked_cell.svg']=uri(locked_cell_svg(assets['fix18_locked_cell.svg'],source.parent))
    assets['fix33_grid_lattice.svg']=uri(grid_lattice_svg())
    refresh_xp_frames(assets)
    for name in ('ouroboros_housing_arch.png','ouroboros_housing_frame.png'):
        assets[name]=uri((ART/name).read_bytes(),'image/png')
    data['dialogue']['css']['dialogue.css']=(ROOT/'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/dialogue.css').read_text()
    data['questEmblems']=json.loads((ROOT/'authoring/quest_emblems_both.json').read_text())[variant]
    for item in data['questEmblems']: assets['quest_'+item['label']+'.svg']=uri(item['svg'])
    for key,w,h,bounds,px,translate in (
        ('fix26_loading_outer.svg',1240,684,(20,1260,18,702),18,(-20,-18)),
        ('fix26_loading_location.svg',280,45,(-340,-60,55,100),9,(340,-55)),
        ('fix26_loading_level.svg',244,64,(-122,122,-32,32),12.8,(122,32)),
    ):
        a=Art();assets[key]=uri(as_svg(a,w,h,a.frame(bounds,px),*translate))
    a=Art();assets['fix26_main_load.svg']=uri(as_svg(a,1152,286,a.panel((0,1152,0,286))))
    a=Art();ids=journal_surface(a,(8,591,5,95))+a.frame((0,599,0,100),15)
    assets['fix26_quest_gallery.svg']=uri(as_svg(a,599,100,ids))
    for key,w,h,d,main in (
        ('fix26_inventory_board.svg',983.630769231,568.246153846,63,True),
        ('fix26_inventory_stats.svg',398.4,823.6,72,False),
        ('fix26_native_page.svg',1616,504,33,True),
        ('fix26_native_detail.svg',1221,504,33,True),
    ): assets[key]=uri(native_frame(w,h,d,main))
    # Reuse the actual rebuilt main-menu art and the original four placements.
    m=Movie.read(main_movie)
    definitions=[(c,d) for c,d in m.tags if (c in (32,36,39) and int.from_bytes(d[:2],'little')>=30000) or (c==39 and int.from_bytes(d[:2],'little') in (800,801,29001,29002,29003))]
    # The actual logo is static; the four exact plate images are rendered by
    # the HTML buttons below so their pressed/glow layers never double up.
    placements=[place(800,1,sx=10,sy=5.625)]
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp)/'main.swf'
        Movie(8,rect([0,25600,0,14400])+struct.pack('<HH',30*256,1),definitions+list(tags(b''.join(placements)+tag(1)+tag(0)))).write(p)
        main=skin_svg(p)
    def deduplicate(m):
        value=m[0];key='fix30_main_bitmap_'+hashlib.sha256(value.encode()).hexdigest()[:16]
        assets[key]=value
        return '@'+key
    data['mainSVG']=re.sub(r'data:image/png;base64,[A-Za-z0-9+/=]+',deduplicate,main)
    from preview_fix35 import update as update_fix35
    original=update_fix35(original,data,ART,variant)
    match=re.search(r'<script id="embedded" type="application/json">(.*?)</script>',original,re.S)
    # Keep scene controls and bounds; materials are already authored and do
    # not need a second red color matrix or canvas multiplication.
    style=FIX33_STYLE
    # Embedded runtime HTML contains script end-tags; escape them for the
    # outer HTML parser just as Fix27 did. JSON decoding restores the slash.
    packed=json.dumps(data,separators=(',',':')).replace('</','<\\/')
    token='<!-- FIX33_PREVIEW_DATA -->'
    result=original[:match.start()]+token+original[match.end():]
    result=re.sub(r'<style id="fix(?:30|32|33)-material-only">.*?</style>\s*','',result,flags=re.S)
    result=result.replace('filter:url(#crimson)','filter:none').replace('filter:url(#equipment-crimson)','filter:none')
    result=re.sub(r'// Same RGB multiplication as native/OuroborosRaster and the SWF authoring code\.\s*const tinted=.*?plateImage\.src=asset\(\x27ouroboros_tab_plate_v024\.png\x27\);',
                  '// Fix32: material PNGs already contain the final palette.',result,count=1,flags=re.S)
    result=result.replace("'--frame':'ouroboros_raster_equipment_source.png'","'--frame':'fix33_equipment_logical.svg'")
    result=result.replace("'--frame':'fix32_equipment_logical.svg'", "'--frame':'fix33_equipment_logical.svg'")
    if "'--grid-lattice':" not in result:
        result=result.replace("'--locked-cell-art':", "'--grid-lattice':'fix33_grid_lattice.svg','--locked-cell-art':",1)
    result=result.replace('All 11 original motifs · Crimson metal faces, engraved highlights and stronger rims.',
                          '11 original quest-title ornament pairs · All native contours preserved.')
    result=result.replace("q.name+' crimson emblem'", "q.name+' original quest knotwork'")
    # These two decorative SVG images live outside the asset metadata. Their
    # source pixels also need refreshing; never retain a baked old vine/tint.
    for identifier,name in (('compassRailSource','ouroboros_vine_rail.png'),
                            ('compassLeafSource','ouroboros_grape_leaf_centre.png')):
        def replace_inline(m):
            image_tag=re.sub(r'href="data:[^"]+"', 'href="'+assets[name]+'"', m[0])
            return image_tag.replace('filter="url(#previewCompassJournalTint)"','')
        result=re.sub(r'<image id="'+identifier+r'"[^>]+>',replace_inline,result)
    result=result.replace('</head>',style+'</head>',1)
    result=re.sub(r'Fix (?:27|30|31|32) preview','Fix 33 preview',result)
    result=re.sub(r'<b>FIX (?:27|30|31|32)</b>','<b>FIX 33</b>',result)
    result=result.replace('Fix 27 artwork · Sample game data','Fix 33 materials · Sample game data')
    result=result.replace('Fix 32 materials · Sample game data','Fix 33 materials · Sample game data')
    result=result.replace(token,'<script id="embedded" type="application/json">'+packed+'</script>',1)
    assert result.count('id="scene-')==original.count('id="scene-')
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(result)
    report={'baseline':source.name,'version':35,'material':variant,'original_scene_controls_retained':True,
            'native_material_filters_removed':True,'all_8_scenes_retained':True,
            'logical_texture_geometry_retained':True,
            'all_visual_swf_skins_refreshed':list(VISUAL_SKINS),
            'locked_x_uses_production_bitmap_at_alpha_153':True,
            'grid_black_alpha':140,
            'original_quest_pairs_keep_clear_title_gap':True,
            'duplicate_heading_vines_removed':True,
            'original_logic_sha256':hashlib.sha256(original_logic.encode()).hexdigest()}
    # Keep the downloadable kit quick to open: exact artwork sits next to a
    # small HTML entry point, with startup/error feedback instead of a blank UI.
    package_preview(out,out)
    # Re-read production web views after packaging; never retain an old HUD
    # bundle merely because the original Fix27 interaction shell is preserved.
    refreshed=refresh_runtime_preview(out,variant=variant,version=35)
    report['original_interaction_script_byte_identical']=False
    report['asset_loader_only_changed']=False
    report['interaction_code_after_asset_loader_identical']=False
    report['runtime_refresh']=refreshed
    report['native_menu_scenes_are_html_simulations']=True
    report['original_scene_controls_retained']=True
    report['display_resolution_preview']=optimize_preview(out,ornament_limit=2048)
    (ROOT/f'docs/PREVIEW-FIX-35-{variant.upper()}-PRESERVATION.json').write_text(json.dumps(report,indent=2)+'\n')
    print(out,out.stat().st_size,flush=True)


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
