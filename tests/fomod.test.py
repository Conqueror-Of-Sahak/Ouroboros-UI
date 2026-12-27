"""Bounded FOMOD merge and rejection tests; fixtures are never shipped as DLLs."""
from pathlib import Path
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as E

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'build-tools'))
from make_fomod import generate
from validate_package import validate_installer, expected_settings
from r81_asset_fixtures import make_asset_fixture


class FomodTests(unittest.TestCase):
    def test_character_select_is_automatic_only_when_dll_is_present(self):
        for filename in ('build-tools/Compatibility-Fomod.xml', 'installer/fomod/ModuleConfig.xml'):
            tree = E.parse(ROOT / filename)
            plugin = next(p for p in tree.iter('plugin') if p.get('name') == 'Character Select — automatic support')
            descriptor = plugin.find('typeDescriptor/dependencyType')
            for state, expected in [('Missing', 'NotUsable'), ('Inactive', 'Required'), ('Active', 'Required')]:
                actual = descriptor.find('defaultType').get('name')
                for pattern in descriptor.findall('patterns/pattern'):
                    deps = pattern.find('dependencies')
                    self.assertEqual(deps.get('operator'), 'Or')
                    matches = []
                    for dep in deps:
                        self.assertEqual(dep.get('file'), r'SKSE\Plugins\CharSelect.dll')
                        matches.append(dep.get('state') == state)
                    if any(matches):
                        actual = pattern.find('type').get('name')
                self.assertEqual(actual, expected, (filename, state))
            self.assertIsNone(plugin.find('files'), 'Built-in compatibility must not replace Character Select files')

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='ouroboros-fomod-test-')
        self.addCleanup(self.temp.cleanup)
        self.work = Path(self.temp.name)
        self.spec = json.loads((ROOT / 'build-tools/FixedPackage.json').read_text())
        self.asset = 'SKSE/Plugins/GridInventory_ink/material-fixture.png'
        for material in self.spec['installer']['groups'][2]['options']:
            material['assetFiles'] = [self.asset]
        self.installer = generate(ROOT, self.work / 'installer', spec=self.spec)
        self.basefiles = {}
        view = 'PrismaUI/views/OuroborosHUD/'
        for name in ['hud-options.js', 'hud-layout-option.js', 'hud-artwork-option.js',
                     'material-option.js']:
            self.base_file(view + name, b'// fixture base default\n')
        self.base_file('SKSE/Plugins/OuroborosCrimsonMaterial.ini', b'[Material]\nTheme=crimson\n')
        self.base_file('PrismaUI/views/OuroborosDialogue/material-option.js',
                       b"window.OuroborosCrimsonMaterial = 'crimson';\n")
        self.base_file('PrismaUI/views/OuroborosDialogue/index.html',
                       b'<script src="material-option.js"></script>\n<script src="dialogue.js"></script>')
        self.base_file(view + 'index.html', ('\n'.join(
            f'<script src="{name}"></script>' for name in
            ['hud-options.js', 'hud-layout-option.js', 'hud-artwork-option.js',
             'material-option.js', 'hud.js'])).encode())
        for group in self.spec['installer']['groups']:
            for key, content in expected_settings(group, group['default']).items():
                self.base_file(key, content if isinstance(content, bytes) else content.encode())
            for choice in group['options']:
                for image in choice['images'].values():
                    p = self.installer / image
                    p.parent.mkdir(parents=True, exist_ok=True)
                    p.write_bytes(b'artwork path fixture')
        # A unique marker makes it possible to prove every option retains the
        # base file. This is a test fixture, not an executable or compiled claim.
        self.base_file('SKSE/Plugins/GridInventory.dll', b'fixture-only-not-a-PE-DLL')
        self.base_file(self.asset, b'crimson-art-fixture')
        for material in self.spec['installer']['groups'][2]['options']:
            silver_asset = self.installer / material['source'] / self.asset
            silver_asset.parent.mkdir(parents=True, exist_ok=True)
            silver_asset.write_bytes((material['id']+'-art-fixture').encode())

    def base_file(self, relative, content):
        path = self.work / 'base' / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
        self.basefiles[relative.lower()] = path

    def edit_xml(self, edit):
        path = self.installer / 'fomod/ModuleConfig.xml'
        tree = E.parse(path)
        edit(tree.getroot())
        tree.write(path, encoding='utf-8', xml_declaration=True)

    def validate(self):
        return validate_installer(self.spec, self.basefiles, self.installer)

    def test_all_576_installations_keep_the_unrelated_base(self):
        result = self.validate()
        self.assertEqual({(c['layout'], c['character'], c['material']) for c in result['combinations']},
                         {(layout, art, material) for layout in ('bars', 'orb')
                          for art in ('dragon', 'paladin', 'kawa')
                          for material in ('ultra-silver','crimson')})
        self.assertTrue(result['all_installations_valid'])
        self.assertEqual(result['combination_count'], 576)
        self.assertEqual(len({(c['camera'],c['time'],c['pose']) for c in result['combinations']}),8)
        self.assertTrue(all(c['undeclared_base_files_preserved'] and c['setting_overrides'] == 10
                            for c in result['combinations']))
        self.assertTrue(all(c['material_asset_overrides'] == 1
                            for c in result['combinations']))

    def test_powershell_checks_all_576_installations(self):
        shell = os.environ.get('OUROBOROS_PWSH') or shutil.which('pwsh') or shutil.which('powershell.exe')
        if not shell:
            self.skipTest('PowerShell is needed to exercise the Windows build validator')
        # Run the actual shipped validator, not the Python reimplementation.
        # The small fixture includes both pose options and an unrelated base
        # marker. No synthetic executable enters the runtime or repair package.
        for source in self.basefiles.values():
            target = self.installer / self.spec['installer']['baseFolder'] / source.relative_to(self.work / 'base')
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
        spec_file = self.work / 'spec.json'
        spec_file.write_text(json.dumps(self.spec), encoding='utf-8')
        driver = self.work / 'validate.ps1'
        driver.write_text('''param([string]$Root,[string]$SpecFile,[string]$Stage)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
. (Join-Path $Root 'build-tools/Stage-FixedPackage.ps1')
$spec=Get-Content -LiteralPath $SpecFile -Raw -Encoding UTF8 | ConvertFrom-Json
Assert-FomodTemplate $Root $spec $Stage
''', encoding='ascii')
        result = subprocess.run([shell, '-NoLogo', '-NoProfile', '-ExecutionPolicy', 'Bypass',
                                 '-File', str(driver), '-Root', str(ROOT),
                                 '-SpecFile', str(spec_file), '-Stage', str(self.installer)],
                                capture_output=True, text=True, timeout=60)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn('FOMOD validated: all 576 choices', result.stdout)

    def test_production_stager_accepts_own_plugins_and_rejects_unknown(self):
        shell = os.environ.get('OUROBOROS_PWSH') or shutil.which('pwsh')
        if not shell:
            self.skipTest('PowerShell required for production package staging')
        project = self.work / 'project'
        spec = self.spec.copy()
        spec['required'] = [str(p.relative_to(self.work / 'base')) for p in self.basefiles.values()] + ['SKSE/Plugins/OuroborosHUD.dll', 'SKSE/Plugins/OuroborosDialogue.dll', 'SKSE/Plugins/OuroborosHUD.ini']
        (project / 'build-tools').mkdir(parents=True)
        (project / 'build-tools/FixedPackage.json').write_text(json.dumps(spec))
        shutil.copy2(ROOT / 'build-tools/Compatibility-Fomod.xml', project / 'build-tools/Compatibility-Fomod.xml')
        shutil.copytree(self.installer, project / spec['installer']['source'])
        make_asset_fixture(project)
        shutil.copy2(ROOT / 'build-tools/Assert-R81Assets.ps1', project / 'build-tools/Assert-R81Assets.ps1')
        for name in spec['components']:
            (project / 'runtime' / name).mkdir(parents=True)
        component = project / 'runtime/11-Crimson-Inventory'
        for source in self.basefiles.values():
            target=component/source.relative_to(self.work/'base')
            target.parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(source,target)
        (component / 'SKSE/Plugins/OuroborosHUD.dll').write_bytes(b'fixture-hud-not-a-PE')
        (component / 'SKSE/Plugins/OuroborosDialogue.dll').write_bytes(b'fixture-dialogue-not-a-PE')
        (component / 'SKSE/Plugins/OuroborosHUD.ini').write_text('SuppressOriginalFlasks=0\nWheelKeys=0\n')
        driver=self.work/'stage.ps1'
        driver.write_text("param([string]$Script,[string]$Project,[string]$Stage)\n$ErrorActionPreference='Stop'\n. $Script\n$null=Stage-FixedPackage $Project $Stage\n", encoding='ascii')
        def stage(suffix):
            dest=self.work/suffix
            dest.mkdir()
            return subprocess.run([shell,'-NoLogo','-NoProfile','-File',str(driver),'-Script',str(ROOT/'build-tools/Stage-FixedPackage.ps1'),'-Project',str(project),'-Stage',str(dest)],capture_output=True,text=True,timeout=60)
        ok=stage('stage-valid')
        self.assertEqual(ok.returncode,0,ok.stdout+ok.stderr)
        self.assertIn('all 576 choices',ok.stdout)
        unexpected=component/'SKSE/Plugins/UnexpectedLegacyPlugin.dll'
        unexpected.write_bytes(b'fixture-only')
        bad=stage('stage-reject')
        self.assertNotEqual(bad.returncode,0)
        self.assertIn('Unexpected native plugin',bad.stderr)

    def test_rejects_nonexclusive_choice(self):
        self.edit_xml(lambda root: root.find('./installSteps/installStep[2]//group').set('type', 'SelectAny'))
        with self.assertRaisesRegex(AssertionError, 'exactly one'):
            self.validate()

    def test_rejects_base_priority_winning_over_choice(self):
        self.edit_xml(lambda root: root.find('./installSteps/installStep[2]//plugin/files/folder').set('priority', '1'))
        with self.assertRaisesRegex(AssertionError, 'priority'):
            self.validate()

    def test_rejects_dll_inside_an_option(self):
        path = self.installer / 'options/layout-orb/SKSE/Plugins/GridInventory.dll'
        path.parent.mkdir(parents=True)
        path.write_bytes(b'forbidden-test-marker')
        with self.assertRaisesRegex(AssertionError, 'only its own setting'):
            self.validate()

    def test_rejects_one_choice_resetting_the_other(self):
        path = self.installer / 'options/character-kawa/PrismaUI/views/OuroborosHUD/hud-artwork-option.js'
        path.write_text(path.read_text() + "window.OuroborosHUDOptions.layout = 'bars';\n")
        with self.assertRaisesRegex(AssertionError, 'only its own field'):
            self.validate()

    def test_rejects_missing_selected_artwork(self):
        choice = next(c for c in self.spec['installer']['groups'][1]['options'] if c['id'] == 'kawa')
        (self.installer / choice['image']).unlink()
        with self.assertRaisesRegex(AssertionError, 'Missing artwork preview'):
            self.validate()

    def test_material_is_first_and_only_matching_preview_pages_are_visible(self):
        root = E.parse(self.installer / 'fomod/ModuleConfig.xml').getroot()
        steps = list(root.find('installSteps'))[1:]
        self.assertEqual(steps[0].get('name'), '1 - UI material')
        for material in ('ultra-silver','crimson'):
            visible = [s for s in steps if s.find('visible') is None or
                       s.find('visible/flagDependency').get('value') == material]
            self.assertEqual(len(visible), 7)
            self.assertEqual([s.find('.//group').get('name') for s in visible],
                ['UI material', 'HUD layout', 'Character artwork', 'Inventory character display',
                 'Inventory game time', 'Random idle pose button',
                 'Words beside the focused button'])
            for step in visible[1:]:
                for image in step.findall('.//image'):
                    prefix=material+'/'
                    self.assertIn('/'+prefix, image.get('path').replace('\\', '/'))

    def test_rejects_crimson_image_on_a_silver_page(self):
        self.edit_xml(lambda root: root.find('./installSteps/installStep[3]//image').set(
            'path', self.spec['installer']['groups'][0]['options'][0]['images']['crimson']))
        with self.assertRaisesRegex(AssertionError, 'Artwork preview path/theme'):
            self.validate()

    def test_rejects_hidden_branch_that_ignores_material(self):
        self.edit_xml(lambda root: root.find('./installSteps/installStep[3]/visible/flagDependency').set('value', 'crimson'))
        with self.assertRaisesRegex(AssertionError, 'Theme visibility must match'):
            self.validate()

    def test_rejects_path_traversal(self):
        self.edit_xml(lambda root: root.find('./installSteps/installStep[2]//plugin/files/folder').set('source', '../outside'))
        with self.assertRaisesRegex(AssertionError, 'Unsafe package path'):
            self.validate()

    def test_rejects_extra_qa_payload(self):
        (self.installer / 'fomod/qa-screenshot.png').write_bytes(b'not-for-installation')
        with self.assertRaisesRegex(AssertionError, 'Unexpected or missing installer payload'):
            self.validate()

    def test_rejects_loading_settings_after_hud(self):
        path = self.basefiles['prismaui/views/ouroboroshud/index.html']
        path.write_text(path.read_text().replace('hud-options.js', 'placeholder.js')
                        .replace('hud.js', 'hud-options.js').replace('placeholder.js', 'hud.js'))
        with self.assertRaisesRegex(AssertionError, 'agreed order'):
            self.validate()

    def test_rejects_missing_silver_asset(self):
        (self.installer / 'options/material-ultra-silver' / self.asset).unlink()
        with self.assertRaisesRegex(AssertionError, 'declared artwork'):
            self.validate()

    def test_rejects_silver_without_a_real_payload(self):
        self.spec['installer']['groups'][2]['options'][0]['assetFiles'] = []
        with self.assertRaisesRegex(AssertionError, 'requires authored material assets'):
            self.validate()

    def test_rejects_a_material_choice_changing_hud_settings(self):
        path = self.installer / 'options/material-ultra-silver/PrismaUI/views/OuroborosHUD/material-option.js'
        path.write_text(path.read_text() + "window.OuroborosHUDOptions.character = 'dragon';\n")
        with self.assertRaisesRegex(AssertionError, 'only its own field'):
            self.validate()

    def test_rejects_material_dll_even_if_manifest_declares_it(self):
        self.spec['installer']['groups'][2]['options'][0]['assetFiles'] = ['SKSE/Plugins/GridInventory.dll']
        with self.assertRaisesRegex(AssertionError, 'approved PNG/SVG/SWF artwork'):
            self.validate()

    def test_cno_quest_skin_is_declared_art_and_keeps_all_installations_valid(self):
        name='Interface/InfinityUI/HUDMenu/HUDMovieBaseInstance/QuestItemList.swf'
        self.spec['installer']['groups'][2]['options'][0]['assetFiles'].append(name)
        self.base_file(name,b'crimson-cno-art-fixture')
        target=self.installer/'options/material-ultra-silver'/name
        target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(b'silver-cno-art-fixture')
        self.assertEqual(self.validate()['combination_count'],576)

    def test_unrelated_infinity_ui_replacement_is_not_a_material_asset(self):
        self.spec['installer']['groups'][2]['options'][0]['assetFiles']=[
            'Interface/InfinityUI/HUDMenu/HUDMovieBaseInstance/Compass.swf']
        with self.assertRaisesRegex(AssertionError,'approved PNG/SVG/SWF artwork'):
            self.validate()

    def test_rejects_material_javascript_even_if_manifest_declares_it(self):
        self.spec['installer']['groups'][2]['options'][0]['assetFiles'] = [
            'PrismaUI/views/OuroborosHUD/art-cache.js']
        with self.assertRaisesRegex(AssertionError, 'approved PNG/SVG/SWF artwork'):
            self.validate()

    def test_rejects_material_art_without_the_base_equivalent(self):
        self.basefiles.pop(self.asset.lower())
        with self.assertRaisesRegex(AssertionError, 'matching base artwork'):
            self.validate()

    def test_rejects_material_option_with_an_undeclared_extra_file(self):
        path = self.installer / 'options/material-ultra-silver/Interface/controls/pc/controlmap.txt'
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text('forbidden fixture')
        with self.assertRaisesRegex(AssertionError, 'declared artwork'):
            self.validate()

    def test_rejects_dialogue_settings_loaded_after_runtime(self):
        path = self.basefiles['prismaui/views/ouroborosdialogue/index.html']
        path.write_text('<script src="dialogue.js"></script><script src="material-option.js"></script>')
        with self.assertRaisesRegex(AssertionError, 'Dialogue material setting'):
            self.validate()


if __name__ == '__main__':
    unittest.main()
