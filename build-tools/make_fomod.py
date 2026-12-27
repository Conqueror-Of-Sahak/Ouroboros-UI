"""Generate the shipped installer XML and settings; Windows only copies them.

Material artwork is authored separately. This command never fabricates missing
artwork or replaces either HUD choice with a combined setting.
"""
from pathlib import Path
import argparse
import base64
import json
import re
import shutil
import xml.etree.ElementTree as E

ROOT = Path(__file__).resolve().parents[1]


def option_script(field, value):
    assert field in ('layout', 'character'), field
    assert re.fullmatch(r'[a-z]+', value), value
    return ('window.OuroborosHUDOptions = window.OuroborosHUDOptions || {};\n'
            f"window.OuroborosHUDOptions.{field} = '{value}';\n")


def material_script(value):
    assert value in ('ultra-silver', 'crimson'), value
    return f"window.OuroborosCrimsonMaterial = '{value}';\n"


def material_ini(value):
    assert value in ('ultra-silver', 'crimson'), value
    return f"[Material]\nTheme={value}\n"


def setting_payloads(group, choice):
    if group['field'] == 'maintext':
        return {group['movie']: base64.b64decode(choice['movieBase64'], validate=True)}
    if group['field'] == 'layout':
        return {group['script']: option_script('layout', choice['id']),
                group['movie']: base64.b64decode(choice['movieBase64'], validate=True)}
    if group['field'] == 'background':
        return {group['ini']:f"[Background]\nTransparency={choice['transparency']}\n",
                group['script']:f"window.OuroborosBackgroundOpacity = {(100-choice['transparency'])/100:g};\n"}
    if group['field'] == 'material':
        return {group['ini']: material_ini(choice['id']),
                **{script: material_script(choice['id']) for script in group['scripts']}}
    if group['field'] in ('camera', 'time', 'pose', 'fog', 'bookcover'):
        return {group['ini']: choice['content']}
    return {group['script']: option_script(group['field'], choice['id'])}


def el(parent, tag, text=None, **attributes):
    node = E.SubElement(parent, tag, attributes)
    if text is not None:
        node.text = text
    return node


def display_options(group):
    return sorted(group['options'], key=lambda choice: choice['id'] != group['default']) if group['field']=='material' else group['options']


def installer_pages(installer):
    """Material first; subsequent pages have mutually exclusive theme branches."""
    groups = installer['groups']
    yield groups[2], None, groups[2]['step']
    for group in [*groups[:2], *groups[3:]]:
        materials=sorted(groups[2]['options'],key=lambda choice:choice['id']!=groups[2]['default'])
        for choice in materials:
            yield group, choice['id'], group['step'] + ' - ' + choice['previewLabel']


def preview_image(choice, material):
    return choice['images'][material] if material else choice['image']

def option_description(choice, material):
    return choice.get('descriptions',{}).get(material,choice['description'])


def generate(root=ROOT, output=None, spec=None):
    spec = spec or json.loads((root / 'build-tools/FixedPackage.json').read_text(encoding='utf-8'))
    installer = spec['installer']
    output = Path(output) if output else root / installer['source']
    fomod = output / 'fomod'
    fomod.mkdir(parents=True, exist_ok=True)
    compatibility_source = root / installer['source'] / 'options/compat-diablorim'
    compatibility_target = output / 'options/compat-diablorim'
    if compatibility_source.resolve() != compatibility_target.resolve():
        shutil.copytree(compatibility_source, compatibility_target, dirs_exist_ok=True)
    config = E.Element('config', {
        'xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance',
        'xsi:noNamespaceSchemaLocation': 'http://qconsulting.ca/fo3/ModConfig5.0.xsd'})
    el(config, 'moduleName', 'Ouroboros UI - ' + spec['version'])
    compatibility = E.parse(root / 'build-tools/Compatibility-Fomod.xml').getroot()
    config.append(compatibility.find('moduleDependencies'))
    required = el(config, 'requiredInstallFiles')
    el(required, 'folder', source=installer['baseFolder'], destination='',
       priority=str(installer['basePriority']))
    steps = el(config, 'installSteps', order='Explicit')
    steps.append(compatibility.find('installStep'))
    for group, material, name in installer_pages(installer):
        step = el(steps, 'installStep', name=name)
        if material:
            el(el(step, 'visible'), 'flagDependency',
               flag=installer['groups'][2]['flag'], value=material)
        groups = el(step, 'optionalFileGroups', order='Explicit')
        plugins = el(el(groups, 'group', name=group['name'], type='SelectExactlyOne'),
                     'plugins', order='Explicit')
        for choice in display_options(group):
            plugin = el(plugins, 'plugin', name=choice['name'])
            el(plugin, 'description', option_description(choice,material))
            el(plugin, 'image', path=preview_image(choice, material).replace('/', '\\'))
            el(el(plugin, 'files'), 'folder', source=choice['source'].replace('/', '\\'),
               destination='', priority=str(group['priority']))
            el(el(plugin, 'conditionFlags'), 'flag', choice['id'], name=group['flag'])
            el(el(plugin, 'typeDescriptor'), 'type',
               name='Recommended' if choice['id'] == group['default'] else 'Optional')
    # Shared option payloads are written once, independent of preview branches.
    for group in installer['groups']:
        for choice in group['options']:
            for relative, content in setting_payloads(group, choice).items():
                setting = output / choice['source'] / relative
                setting.parent.mkdir(parents=True, exist_ok=True)
                if setting.exists() and setting.stat().st_nlink > 1:
                    setting.unlink()
                if isinstance(content, bytes):
                    setting.write_bytes(content)
                else:
                    setting.write_text(content, encoding='utf-8')
    E.indent(config)
    E.ElementTree(config).write(fomod / 'ModuleConfig.xml', encoding='utf-8',
                               xml_declaration=True)
    info = E.Element('fomod')
    el(info, 'Name', 'Ouroboros UI - ' + spec['version'])
    el(info, 'Author', 'Amanj / original authors credited in Docs/CREDITS.txt')
    el(info, 'Version', spec['packageVersion'])
    el(info, 'Description',
       'Ouroboros UI, with seven independent choice groups and automatic mod detection: '
       'Crystal Bars or Orb; Dragon, Paladin or Kawa HUD artwork; '
       'Silver or Crimson presentation; player camera; live or paused inventory; '
       'a small material-matched star pose button or no pose button; '
       'and six main-menu companion text choices. Inventory, Magic, Journal, System '
       'and General Stats share the approved weathered silver frame, blackened '
       'recesses, dark ragged bottom and fixed dark leather. The active menu '
       'artwork exports use a 2K longest edge with proportional placement. '
       'Item rarity tooltips retain their live native model viewport, and dialogue '
       'retains its NPC portrait. Silver is the recommended presentation. '
       'All inventory, menu, dialogue and compatibility components are required.')
    E.indent(info)
    E.ElementTree(info).write(fomod / 'info.xml', encoding='utf-8',
                             xml_declaration=True)
    return output


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    print(generate(output=args.output))
