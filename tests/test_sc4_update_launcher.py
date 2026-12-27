"""Consolidated update integration tests; no Windows compilation or game loading.

OUROBOROS_UPDATE_PAYLOAD: extracted consolidated ZIP
OUROBOROS_OLD_METADATA: original candidate1/candidate2 build metadata fixture
OUROBOROS_PWSH: portable PowerShell or Windows PowerShell
OUROBOROS_TEST_ROOT: optional temporary folder (use a non-system drive on Windows)
"""
from pathlib import Path
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import unittest

SOURCE = Path(__file__).resolve().parents[1]
PAYLOAD = Path(os.environ['OUROBOROS_UPDATE_PAYLOAD']).resolve()
OLD = Path(os.environ['OUROBOROS_OLD_METADATA']).resolve()
SHELL = os.environ.get('OUROBOROS_PWSH') or shutil.which('pwsh') or shutil.which('powershell.exe')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


class ConsolidatedUpdateTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='ouroboros-update-', dir=os.environ.get('OUROBOROS_TEST_ROOT'))
        self.addCleanup(self.temp.cleanup)
        self.work = Path(self.temp.name)
        self.target = self.work / 'Ouroboros Source With Spaces'
        self.target.mkdir()
        shutil.copytree(SOURCE / 'installer', self.target / 'installer')
        (self.target / 'build-tools').mkdir()
        shutil.copy2(SOURCE / 'build-tools/Build-Storage.ps1', self.target / 'build-tools/Build-Storage.ps1')
        for component in ['OuroborosHUD', 'OuroborosDialogue', 'GridInventory']:
            p = self.target / 'native' / component / 'vcpkg.json'
            p.parent.mkdir(parents=True)
            shutil.copy2(SOURCE / 'native' / component / 'vcpkg.json', p)
        # Reproduce the user's actual mixed kit: Candidate 2 launcher/manifest,
        # but the original Candidate 1 builder restored over it.
        shutil.copytree(OLD / 'candidate2', self.target, dirs_exist_ok=True)
        shutil.copy2(OLD / 'candidate1/Build-AIO.ps1', self.target / 'Build-AIO.ps1')
        self.before_builder = digest(self.target / 'Build-AIO.ps1')
        self.cache = self.target / '.build/binary-cache/keep.bin'
        self.cache.parent.mkdir(parents=True)
        self.cache.write_bytes(b'preserve dependency cache')
        self.wrong = self.work / 'Sacred_Fix42_Full_Source'
        self.wrong.mkdir()
        (self.wrong / 'Build-AIO.ps1').write_bytes(b'old unrelated source kit')

    def run_update(self, payload=PAYLOAD, in_place=False):
        args = [SHELL, '-NoProfile', '-File', str(payload / 'build-tools/Apply-SC4-Update.ps1'),
                '-ProjectRoot', str(self.target), '-UpdateOnly']
        if not in_place:
            args += ['-PayloadRoot', str(payload)]
        return subprocess.run(args, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=60)

    def assert_updated(self, result):
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertIn('UPDATE VERIFIED: launcher, builder, runtime manifest and installer identify Candidate 4.', result.stdout)
        self.assertIn(str(self.target), result.stdout)
        manifest = json.loads((PAYLOAD / 'UPDATE-PAYLOAD.json').read_text())
        for entry in manifest['files']:
            self.assertEqual(digest(self.target / entry['path']), entry['sha256'], entry['path'])
        self.assertEqual(json.loads((self.target / 'build-tools/FixedPackage.json').read_text())['version'], json.loads((PAYLOAD / 'build-tools/FixedPackage.json').read_text())['version'])
        self.assertIn('Stability Candidate 4', (self.target / 'RUN-ME.bat').read_text())
        self.assertNotIn('requires the Ouroboros UI Stability Candidate 1 runtime package', (self.target / 'Build-AIO.ps1').read_text())
        self.assertEqual(self.cache.read_bytes(), b'preserve dependency cache')
        self.assertEqual((self.wrong / 'Build-AIO.ps1').read_bytes(), b'old unrelated source kit')

    def test_reported_candidate2_launcher_with_candidate1_builder(self):
        self.assertIn('Stability Candidate 2', (self.target / 'RUN-ME.bat').read_text())
        self.assertIn('requires the Ouroboros UI Stability Candidate 1 runtime package', (self.target / 'Build-AIO.ps1').read_text())
        self.assert_updated(self.run_update())
        saved = list((self.target / 'build-recovery').glob('sc4-update-*/files/Build-AIO.ps1'))
        self.assertEqual(len(saved), 1)
        self.assertEqual(digest(saved[0]), self.before_builder)

    def test_candidate1_and_its_invalid_old_vcpkg_name_upgrade_together(self):
        shutil.copy2(OLD / 'candidate1/build-tools/FixedPackage.json', self.target / 'build-tools/FixedPackage.json')
        p = self.target / 'native/OuroborosHUD/vcpkg.json'
        data = json.loads(p.read_text())
        data['name'] = 'Ouroboros-ouroboros-hud'
        p.write_text(json.dumps(data))
        self.assert_updated(self.run_update())

    def test_repeat_on_candidate4_is_a_no_op(self):
        self.assert_updated(self.run_update())
        before = sorted(p.name for p in (self.target / 'build-recovery').iterdir())
        result = self.run_update()
        self.assert_updated(result)
        self.assertIn('installed 0 changed or missing files', result.stdout)
        self.assertEqual(before, sorted(p.name for p in (self.target / 'build-recovery').iterdir()))

    def test_candidate3_upgrade(self):
        package = self.target / 'build-tools/FixedPackage.json'
        data = json.loads(package.read_text())
        data['version'] = 'Stability Candidate 3 (Fix 44)'
        package.write_text(json.dumps(data))
        self.assert_updated(self.run_update())

    def test_omitted_payload_from_unrelated_working_directory(self):
        args = [SHELL, '-NoProfile', '-File', str(PAYLOAD / 'build-tools/Apply-SC4-Update.ps1'),
                '-ProjectRoot', str(self.target), '-UpdateOnly']
        result = subprocess.run(args, cwd=self.work, text=True, stdout=subprocess.PIPE,
                                stderr=subprocess.STDOUT, timeout=60)
        self.assert_updated(result)

    def test_missing_automatic_root_uses_script_file_path(self):
        payload = self.work / 'download with spaces'
        shutil.copytree(PAYLOAD, payload)
        script = payload / 'build-tools/Apply-SC4-Update.ps1'
        source = script.read_text()
        source = source.replace("$ErrorActionPreference='Stop'",
                                "$PSScriptRoot=''\n$PSCommandPath=''\n$ErrorActionPreference='Stop'", 1)
        script.write_text(source)
        manifest_path = payload / 'UPDATE-PAYLOAD.json'
        manifest = json.loads(manifest_path.read_text())
        for entry in manifest['files']:
            if entry['path'] == 'build-tools/Apply-SC4-Update.ps1':
                entry['sha256'] = digest(script)
        manifest_path.write_text(json.dumps(manifest))
        # Use the modified script from its own directory with both automatic
        # variables deliberately cleared. MyInvocation.MyCommand.Path must win.
        result = subprocess.run([SHELL, '-NoProfile', '-File', str(script),
                                 '-ProjectRoot', str(self.target), '-UpdateOnly'],
                                cwd=self.work, text=True, stdout=subprocess.PIPE,
                                stderr=subprocess.STDOUT, timeout=60)
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertIn('Startup repair: SC4-R1', result.stdout)
        self.assertIn('UPDATE VERIFIED', result.stdout)
        self.assertEqual((self.target / 'Build-AIO.ps1').read_bytes(), (PAYLOAD / 'Build-AIO.ps1').read_bytes())
        self.assertEqual(self.cache.read_bytes(), b'preserve dependency cache')

    def test_in_place_extraction(self):
        shutil.copytree(PAYLOAD, self.target, dirs_exist_ok=True)
        self.assert_updated(self.run_update(self.target, in_place=True))

    def test_incomplete_download_does_not_replace_the_old_builder(self):
        payload = self.work / 'incomplete'
        shutil.copytree(PAYLOAD, payload)
        (payload / 'Build-AIO.ps1').unlink()
        result = self.run_update(payload)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('Missing update file', result.stdout)
        self.assertEqual(digest(self.target / 'Build-AIO.ps1'), self.before_builder)
        self.assertFalse((self.target / 'build-recovery').exists())

    def test_future_or_unknown_source_version_is_rejected(self):
        p = self.target / 'build-tools/FixedPackage.json'
        spec = json.loads(p.read_text())
        spec['version'] = 'Unrecognized future version'
        p.write_text(json.dumps(spec))
        result = self.run_update()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('existing Ouroboros Candidate 1, 2, 3 or 4 source kit', result.stdout)
        self.assertEqual(digest(self.target / 'Build-AIO.ps1'), self.before_builder)

    def test_internally_mismatched_payload_is_rejected_even_with_valid_hashes(self):
        payload = self.work / 'mixed-download'
        shutil.copytree(PAYLOAD, payload)
        shutil.copy2(OLD / 'candidate1/Build-AIO.ps1', payload / 'Build-AIO.ps1')
        p = payload / 'UPDATE-PAYLOAD.json'
        spec = json.loads(p.read_text())
        for entry in spec['files']:
            if entry['path'] == 'Build-AIO.ps1':
                entry['sha256'] = digest(payload / 'Build-AIO.ps1')
        p.write_text(json.dumps(spec))
        result = self.run_update(payload)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('builder and runtime manifest do not match', result.stdout)
        self.assertEqual(digest(self.target / 'Build-AIO.ps1'), self.before_builder)
        self.assertFalse((self.target / 'build-recovery').exists())


if __name__ == '__main__':
    unittest.main(verbosity=2)
