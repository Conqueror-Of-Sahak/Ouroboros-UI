"""Validate the required base, real FOMOD paths and all declared installations.

Source validation may report pending Windows DLL/font slots. It never represents
those slots as compiled DLLs or produces an installable archive.
"""
from pathlib import Path
from itertools import product
import argparse
import hashlib
import json
import math
import re
import xml.etree.ElementTree as E
from make_fomod import installer_pages, preview_image, option_description, display_options

ROOT = Path(__file__).resolve().parents[1]
COMPONENTS = ['00-Documentation', '10-Ouroboros-Inventory', '11-Crimson-Inventory',
              '15-Ouroboros-Menu-Theme', '20-Main-Menu', '30-Loading-Menu',
              '41-Ouroboros-HUD', '45-Dialogue']
BUILDS = {
    'skse/plugins/gridinventory.dll': '11-Crimson-Inventory',
    'skse/plugins/ouroboroshud.dll': '41-Ouroboros-HUD',
    'skse/plugins/ouroborosdialogue.dll': '45-Dialogue',
    'skse/plugins/gridinventory_fonts/skyrim_ui.ttf': '10-Ouroboros-Inventory',
    'skse/plugins/gridinventory_fonts/skyrim_ui_bold.ttf': '10-Ouroboros-Inventory',
    'prismaui/views/ouroboroshud/assets/skyrim_ui.ttf': '41-Ouroboros-HUD',
    'prismaui/views/ouroboroshud/assets/skyrim_ui_bold.ttf': '41-Ouroboros-HUD',
    'interface/ouroboros/dragon_script.swf': '15-Ouroboros-Menu-Theme',
}
MATERIAL_INI = 'SKSE/Plugins/OuroborosCrimsonMaterial.ini'
MATERIAL_SCRIPTS = ['PrismaUI/views/OuroborosHUD/material-option.js',
                    'PrismaUI/views/OuroborosDialogue/material-option.js']


def check(condition, message):
    if not condition:
        raise AssertionError(message)


def relative_path(value):
    value = value.replace('\\', '/')
    check(value and not value.startswith('/') and ':' not in value and
          all(part not in ('', '.', '..') for part in value.split('/')),
          'Unsafe package path: ' + value)
    return value


def files_under(root, ignored_prefixes=()):
    result = {}
    for path in sorted(root.rglob('*')):
        if path.is_file():
            key = path.relative_to(root).as_posix().lower()
            if key.startswith(ignored_prefixes):
                continue
            check(not path.name.startswith('.') and path.suffix.lower() != '.writing',
                  'Unfinished build file in package: ' + key)
            check(key not in result, 'Case-colliding package path: ' + key)
            result[key] = path
    return result


def canonical_option(field, value):
    return ('window.OuroborosHUDOptions = window.OuroborosHUDOptions || {};\n'
            f"window.OuroborosHUDOptions.{field} = '{value}';\n")


def expected_settings(group, value):
    if group['field'] == 'maintext':
        import base64
        check(group['movie'] == 'Interface/Ouroboros/main_menu_text.swf', 'Main-menu text movie contract')
        choice = next(c for c in group['options'] if c['id'] == value)
        return {group['movie'].lower(): base64.b64decode(choice['movieBase64'], validate=True)}
    if group['field'] == 'layout':
        import base64
        check(group['movie'] == 'Interface/Ouroboros/hud_layout.swf', 'HUD layout movie contract')
        choice = next(c for c in group['options'] if c['id'] == value)
        return {group['script'].lower(): canonical_option('layout', value),
                group['movie'].lower(): base64.b64decode(choice['movieBase64'], validate=True)}
    if group['field']=='background':
        choice=next(c for c in group['options'] if c['id']==value)
        return {group['ini'].lower():f"[Background]\nTransparency={choice['transparency']}\n",
                group['script'].lower():f"window.OuroborosBackgroundOpacity = {(100-choice['transparency'])/100:g};\n"}
    if group['field'] == 'material':
        return {MATERIAL_INI.lower(): f'[Material]\nTheme={value}\n',
                **{path.lower(): f"window.OuroborosCrimsonMaterial = '{value}';\n"
                   for path in MATERIAL_SCRIPTS}}
    if group['field'] in ('camera', 'time', 'pose', 'fog', 'bookcover'):
        choice = next(c for c in group['options'] if c['id'] == value)
        return {relative_path(group['ini']).lower(): choice['content']}
    return {relative_path(group['script']).lower(): canonical_option(group['field'], value)}


def material_asset_key(path):
    """Permit declared artwork, the exact R61 world image and Ironbound font, never plugins."""
    key = relative_path(path).lower()
    allowed = (
        key.startswith('skse/plugins/gridinventory_ink/') and key.endswith('.png') or
        key.startswith('prismaui/views/ouroboroshud/assets/') and key.endswith('.png') or
        key.startswith('prismaui/views/ouroborosdialogue/assets/') and key.endswith(('.png', '.svg')) or
        key.startswith('interface/ouroboros/') and key.endswith('.swf') or
        key in ('interface/startmenu.swf', 'interface/loadingmenu.swf', 'interface/ouroboros/modern-arpg/main-world.jpg', 'interface/ouroboroshud/compass-backdrop.swf', 'interface/infinityui/hudmenu/hudmoviebaseinstance/questitemlist.swf',
                'prismaui/views/ouroborosdialogue/dialogue.css',
                'prismaui/views/ouroboroshud/hud-design.css',
                'prismaui/views/ouroborosdialogue/assets/ouroboros-ironbound-regular.ttf'))
    check(allowed, 'Material asset must be approved PNG/SVG/SWF artwork, the exact R61 main world image, or the exact Ironbound font: ' + path)
    return key


def child_tags(node, expected, context):
    check([child.tag for child in node] == expected, 'Unexpected ' + context)


def validate_installer(spec, basefiles, installer_root, package_root=False):
    """Resolve actual XML install folders, then merge each selected file set.

    basefiles maps case-insensitive Data paths to paths (or a pending build slot).
    installer_root is either the shipped template or a complete staged FOMOD.
    """
    install = spec['installer']
    check(spec['packageType'] == 'fomod', 'Expected FOMOD package type')
    check(spec['components'] == COMPONENTS, 'All existing base components must remain required in order')
    base = relative_path(install['baseFolder'])
    config = E.parse(installer_root / 'fomod/ModuleConfig.xml').getroot()
    check(config.tag == 'config', 'FOMOD config root')
    child_tags(config, ['moduleName', 'moduleDependencies', 'requiredInstallFiles', 'installSteps'], 'installer sections')
    compatibility = E.parse(ROOT / 'build-tools/Compatibility-Fomod.xml').getroot()
    def signature(node):
        return (node.tag, node.attrib, (node.text or '').strip(), tuple(signature(c) for c in node))
    check(signature(config.find('moduleDependencies')) == signature(compatibility.find('moduleDependencies')), 'Compatibility detection contract')
    check(config.findtext('moduleName') == 'Ouroboros UI - ' + spec['version'], 'Installer version')
    required = config.find('requiredInstallFiles')
    child_tags(required, ['folder'], 'required base folders')
    check(required[0].attrib == {'source': base, 'destination': '',
          'priority': str(install['basePriority'])}, 'Required base mapping/priority')
    steps = config.find('installSteps')
    check(steps.attrib == {'order': 'Explicit'}, 'Installer step order')
    check(signature(steps[0]) == signature(compatibility.find('installStep')), 'Compatibility page contract')
    steps = list(steps)[1:]
    groups = install['groups']
    check([(g['field'], len(g['options'])) for g in groups] ==
          [('layout', 2), ('character', 3), ('material', 2), ('camera', 2), ('time', 2), ('pose', 2), ('maintext',6)], 'Expected seven independent groups')
    check([[choice['id'] for choice in g['options']] for g in groups] ==
          [['bars', 'orb'], ['dragon', 'paladin', 'kawa'], ['ultra-silver', 'crimson'],
           ['player', 'current'], ['live', 'paused'], ['star', 'off'], ['journey','road','veil','embers','poe','off']],
          'Supported independent option values')
    check([g['default'] for g in groups] == ['bars', 'dragon', 'ultra-silver', 'player', 'live', 'star', 'journey'],
          'Default choices')
    check([g['script'] for g in groups[:2]] == [
          'PrismaUI/views/OuroborosHUD/hud-layout-option.js',
          'PrismaUI/views/OuroborosHUD/hud-artwork-option.js'], 'HUD option script contract')
    check(groups[2]['ini'] == MATERIAL_INI and groups[2]['scripts'] == MATERIAL_SCRIPTS,
          'Shared native/HUD/dialogue material setting contract')
    setting_sets = [set(expected_settings(g, g['default'])) for g in groups]
    check(len(set.union(*setting_sets)) == sum(map(len, setting_sets)),
          'Independent groups must use different setting files')
    pages = list(installer_pages(install))
    check(len(steps) == 1+(len(groups)-1)*len(groups[2]['options']), 'Material first and six mutually exclusive pages per material are required')
    expected_template = {'fomod/moduleconfig.xml', 'fomod/info.xml'}
    compat_files = files_under(installer_root / 'options/compat-diablorim')
    check(set(compat_files) == {'skse/plugins/diabloloot.ini','skse/plugins/diabloloot_affixes.csv'}, 'Optional loot payload contract')
    expected_template.update('options/compat-diablorim/' + key for key in compat_files)
    payload_by_field = {}
    for step, (group, material, name) in zip(steps, pages):
        check(step.tag == 'installStep' and step.attrib == {'name': name}, 'Installer page')
        child_tags(step, (['visible'] if material else []) + ['optionalFileGroups'], 'page sections')
        if material:
            visible = step.find('visible')
            check(not visible.attrib, 'Theme visibility attributes')
            child_tags(visible, ['flagDependency'], 'theme visibility')
            check(visible[0].attrib == {'flag': groups[2]['flag'], 'value': material},
                  'Theme visibility must match the selected material')
        holder = step.find('optionalFileGroups')
        check(holder.attrib == {'order': 'Explicit'}, 'Group order')
        child_tags(holder, ['group'], 'page groups')
        actual_group = holder[0]
        check(actual_group.attrib == {'name': group['name'], 'type': 'SelectExactlyOne'},
              'Each installer group must select exactly one option')
        child_tags(actual_group, ['plugins'], 'group sections')
        plugins = actual_group[0]
        check(plugins.attrib == {'order': 'Explicit'}, 'Option order')
        check(len(plugins) == len(group['options']), 'Option count')
        check(sum(choice['id'] == group['default'] for choice in group['options']) == 1,
              'Exactly one default is required per group')
        check(group['priority'] > install['basePriority'], 'Option priority must override base defaults')
        for setting_key in expected_settings(group, group['default']):
            check(setting_key in basefiles and basefiles[setting_key] is not None,
                  'Required base default missing: ' + setting_key)
        choices = []
        for plugin, choice in zip(plugins, display_options(group)):
            check(plugin.tag == 'plugin' and plugin.attrib == {'name': choice['name']}, 'Option name')
            tags = ['description', 'image']
            child_tags(plugin, tags + ['files', 'conditionFlags', 'typeDescriptor'], 'option sections')
            check(plugin.findtext('description') == option_description(choice,material), 'Option description')
            image = relative_path(plugin.find('image').get('path', ''))
            theme = material or choice['id']
            check(image == preview_image(choice, material) and
                  image.startswith('fomod/images/book-covers/' if group['field']=='bookcover' else 'fomod/images/fix62/' + theme + '/'), 'Artwork preview path/theme')
            check((installer_root / image).is_file(), 'Missing artwork preview: ' + image)
            expected_template.add(image.lower())
            installs = plugin.find('files')
            child_tags(installs, ['folder'], 'option install files')
            folder = installs[0]
            source = relative_path(folder.get('source', ''))
            check(source == choice['source'], 'Option source')
            check(folder.attrib == {'source': choice['source'].replace('/', '\\'),
                  'destination': '', 'priority': str(group['priority'])}, 'Option mapping/priority')
            flags = plugin.find('conditionFlags')
            child_tags(flags, ['flag'], 'option flags')
            check(flags[0].attrib == {'name': group['flag']} and flags[0].text == choice['id'],
                  'Option flag')
            descriptor = plugin.find('typeDescriptor')
            child_tags(descriptor, ['type'], 'option type')
            check(descriptor[0].attrib == {'name': 'Recommended' if choice['id'] == group['default']
                  else 'Optional'}, 'Recommended default')
            sourcefiles = files_under(installer_root / source)
            settings = expected_settings(group, choice['id'])
            assets = []
            if group['field'] == 'material':
                assets = [material_asset_key(path) for path in choice.get('assetFiles', [])]
                check(len(assets) == len(set(assets)), 'Duplicate material asset path')
                check(bool(assets),
                      'Each edition requires authored material assets')
                check(not (set(assets) & set.union(*setting_sets)),
                      'Material artwork must not overwrite independent settings')
                for key in assets:
                    check(key in basefiles and basefiles[key] is not None and basefiles[key].is_file(),
                          'Material overlay requires matching base artwork: ' + key)
            allowed = set(settings) | set(assets)
            check(set(sourcefiles) == allowed,
                  ('Material option must contain only its settings and declared artwork: '
                   if group['field'] == 'material' else 'Option may contain only its own setting: ') + source)
            for key, expected in settings.items():
                check((sourcefiles[key].read_bytes() if isinstance(expected, bytes) else sourcefiles[key].read_text(encoding='utf-8')) == expected,
                      'Option must change only its own field: ' + source)
            expected_template.update(source.lower() + '/' + key for key in allowed)
            choices.append((choice['id'], int(folder.get('priority')), sourcefiles))
        if group['field'] in payload_by_field:
            check(payload_by_field[group['field']] == choices, 'Theme branches must install identical option settings')
        payload_by_field[group['field']] = choices
    payloads = [payload_by_field[g['field']] for g in groups]
    info = E.parse(installer_root / 'fomod/info.xml').getroot()
    check(info.tag == 'fomod' and info.findtext('Version') == spec['packageVersion'],
          'FOMOD metadata version')
    ignored=() if package_root else ('options/material-crimson-silver/', 'fomod/images/fix62/crimson-silver/')
    actual_template = set(files_under(installer_root,ignored))
    if package_root:
        actual_template = {p for p in actual_template if not p.startswith(base.lower() + '/')}
    check(actual_template == expected_template, 'Unexpected or missing installer payload files')
    index = basefiles.get('prismaui/views/ouroboroshud/index.html')
    check(index is not None, 'HUD index is required')
    script_names = re.findall(r'<script\b[^>]*\bsrc=[\"\x27]([^\"\x27]+)',
                              index.read_text(encoding='utf-8'), re.I)
    script_names = [s.split('?')[0].split('/')[-1] for s in script_names]
    ordered = ['hud-options.js', 'hud-layout-option.js', 'hud-artwork-option.js',
               'material-option.js', 'hud.js']
    check(all(script_names.count(name) == 1 for name in ordered), 'HUD option scripts loaded once')
    check([script_names.index(name) for name in ordered] == sorted(script_names.index(name) for name in ordered),
          'HUD defaults/options must load before hud.js in the agreed order')
    dialogue = basefiles.get('prismaui/views/ouroborosdialogue/index.html')
    check(dialogue is not None, 'Dialogue index is required')
    dialogue_names = re.findall(r'<script\b[^>]*\bsrc=[\"\x27]([^\"\x27]+)',
                               dialogue.read_text(encoding='utf-8'), re.I)
    dialogue_names = [s.split('?')[0].split('/')[-1] for s in dialogue_names]
    check(dialogue_names.count('material-option.js') == 1 and
          dialogue_names.count('dialogue.js') == 1 and
          dialogue_names.index('material-option.js') < dialogue_names.index('dialogue.js'),
          'Dialogue material setting must load once before dialogue.js')
    combinations = []
    for selections in product(*payloads):
        installed = dict(basefiles)
        for _, _, overlay in sorted(selections, key=lambda selected: selected[1]):
            installed.update(overlay)
        for group, selected in zip(groups, selections):
            for key, expected in expected_settings(group, selected[0]).items():
                check(installed[key] == selected[2][key], 'Selected option lost precedence')
            check(all(installed[key] == path for key, path in selected[2].items()),
                  'Selected material artwork lost precedence')
        allowed_overrides = set().union(*(set(selected[2]) for selected in selections))
        check(all(installed[key] == path for key, path in basefiles.items() if key not in allowed_overrides),
              'Optional selection changed an undeclared required base file')
        check(set(installed) == set(basefiles), 'An optional choice added a non-base runtime file')
        combinations.append({**{g['field']: selection[0] for g, selection in zip(groups, selections)},
                             'setting_overrides': sum(map(len, setting_sets)),
                             'material_asset_overrides': len(selections[2][2]) - 3,
                             'nonmaterial_runtime_files_preserved': True,
                             'undeclared_base_files_preserved': True})
    return {'choices': {g['field']: [c['id'] for c in g['options']] for g in groups},
            'defaults': {g['field']: g['default'] for g in groups},
            'combinations': combinations, 'combination_count': len(combinations), 'all_installations_valid': len(combinations) == math.prod(len(g['options']) for g in install['groups']),
            'installer_previews': sum(len(c['images']) for g in groups for c in g['options']),
            'visible_pages_per_material': 6, 'material_first': True,
            'qa_screenshots_in_installer': False,
            'preview_provenance': 'Retained installer illustrations identify deferred HUD/main-menu choices; these are not R81 runtime captures. Menu background alternatives were removed.'}


def validate(stage=None):
    from validate_original_assets_r81 import validate as validate_original_assets
    artwork = validate_original_assets(ROOT)
    check(artwork['passed'], 'R81 artwork gate: ' + '; '.join(artwork['errors']))
    spec = json.loads((ROOT / 'build-tools/FixedPackage.json').read_text(encoding='utf-8'))
    builder = (ROOT / 'Build-AIO.ps1').read_text(encoding='utf-8')
    guard = re.findall(r"\$packageManifest\.version\s+-ne\s+'([^']+)'", builder)
    check(guard == [spec['version']], 'Builder version guard does not match the runtime manifest')
    launcher = (ROOT / 'RUN-ME.bat').read_text(encoding='utf-8').splitlines()
    check(all(prefix + 'Ouroboros UI - ' + spec['version'] in launcher for prefix in ('title ', 'echo ')),
          'RUN-ME.bat title/banner does not match the runtime manifest')
    winners = {}
    pending = []
    for component in spec['components']:
        source = ROOT / 'runtime' / component
        check(source.is_dir() or component in BUILDS.values(), 'Missing component: ' + component)
        winners.update({key: (component, path) for key, path in files_under(source).items()})
        for key, owner in BUILDS.items():
            if owner == component and (key not in winners or winners[key][0] != owner):
                winners[key] = (component, None)
                pending.append(key)
    for relative in spec['required']:
        check(relative.lower() in winners, 'Required file: ' + relative)
    for key in winners:
        check(not key.startswith(('fomod/', 'prismaui/views/trueflasksng/')) and not any(
              word in key for word in ('trueflasksng.dll', 'blank-flasks', 'magelight')),
              'Conflicting base payload: ' + key)
    check(winners['skse/plugins/gridinventory.dll'][0] == '11-Crimson-Inventory', 'Inventory DLL precedence')
    ini = winners['skse/plugins/ouroboroshud.ini'][1].read_text()
    check('SuppressOriginalFlasks=0' in ini and 'WheelKeys=0' in ini, 'True Flasks NG compatibility')
    surface = winners['skse/plugins/ouroborossurface.ini'][1].read_text()
    check('[Background]' in surface and 'Transparency=10' in surface, 'Shared surface base setting')
    basefiles = {key: path for key, (_, path) in winners.items()}
    installer_root = ROOT / spec['installer']['source']
    staged_installer = stage is not None and (stage / 'fomod').is_dir()
    if stage:
        data_root = stage / spec['installer']['baseFolder'] if staged_installer else stage
        actualfiles = files_under(data_root)
        for key, expected in basefiles.items():
            check(key in actualfiles, 'Staged required base file: ' + key)
            if expected:
                check(hashlib.sha256(actualfiles[key].read_bytes()).digest() ==
                      hashlib.sha256(expected.read_bytes()).digest(), 'Staged content mismatch: ' + key)
        if staged_installer:
            check(not pending, 'A complete installer requires the current Windows DLLs and game fonts')
            installer_root = stage
            basefiles = actualfiles
            provenance_path = data_root / 'BUILD-INFO.json'
            check(provenance_path.is_file(), 'Final installer must include build provenance')
            provenance = json.loads(provenance_path.read_text(encoding='utf-8-sig'))
            check(provenance['version'] == spec['version'] and provenance['nativeCompiled'] is True,
                  'Current native build provenance is required')
            check(set(provenance['nativeBuildTargets']) == {'GridInventory', 'OuroborosHUD', 'OuroborosDialogue'},
                  'All three native targets must have built')
            records = {r['name'].replace('\\', '/').lower(): r['sha256'].lower() for r in provenance['files']}
            for key in ('skse/plugins/gridinventory.dll', 'skse/plugins/ouroboroshud.dll',
                        'skse/plugins/ouroborosdialogue.dll'):
                check(records.get(key) == hashlib.sha256(actualfiles[key].read_bytes()).hexdigest(),
                      'Native provenance hash mismatch: ' + key)
    installer = validate_installer(spec, basefiles, installer_root, staged_installer)
    return {'version': spec['version'], 'archive': spec['archive'], 'package_type': 'fomod',
            'original_artwork': artwork,
            'fixed_components': spec['components'], 'packaged_base_files': len(winners),
            'staged_installer': staged_installer, 'true_flasks_files_overwritten': False,
            'pending_windows_build_or_game_font_extraction': pending, 'installer': installer}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--stage', type=Path)
    args = parser.parse_args()
    result = validate(args.stage)
    (ROOT / 'docs/FIXED-PACKAGE-VALIDATION.json').write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result, indent=2))
