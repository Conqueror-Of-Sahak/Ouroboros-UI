"""Exercise the delivered launcher payload without compiling or loading Skyrim.

Set OUROBOROS_REPAIR_PAYLOAD to the extracted repair ZIP and OUROBOROS_PWSH
to PowerShell. On Windows set OUROBOROS_TEST_ROOT to a scratch folder on F:.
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
PAYLOAD = Path(os.environ['OUROBOROS_REPAIR_PAYLOAD']).resolve()
SHELL = os.environ.get('OUROBOROS_PWSH') or shutil.which('pwsh') or shutil.which('powershell.exe')
LEGACY = 'installer/options/layout-bars/PrismaUI/views/sarahsacredhud/hud-layout-option.js'
CURRENT = 'installer/options/layout-bars/PrismaUI/views/OuroborosHUD/hud-layout-option.js'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


class DirectRepairTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='ouroboros-launcher-', dir=os.environ.get('OUROBOROS_TEST_ROOT'))
        self.addCleanup(self.temp.cleanup)
        self.work = Path(self.temp.name)
        self.target = self.work / 'Source Kit With Spaces'
        self.target.mkdir()
        shutil.copytree(SOURCE / 'installer', self.target / 'installer')
        (self.target / 'build-tools').mkdir()
        for name in ['FixedPackage.json', 'Build-Storage.ps1']:
            shutil.copy2(SOURCE / 'build-tools' / name, self.target / 'build-tools' / name)
        self.original_builder = b'# Legacy builder fixture: never execute this in the test.\n'
        (self.target / 'Build-AIO.ps1').write_bytes(self.original_builder)
        old = self.target / LEGACY
        old.parent.mkdir(parents=True)
        shutil.move(self.target / CURRENT, old)
        old.write_text("window.SarahSacredHUDOptions = {layout: 'bars'};\n")
        self.legacy_bytes = old.read_bytes()
        self.cache = self.target / '.build/binary-cache/retain.bin'
        self.cache.parent.mkdir(parents=True)
        self.cache.write_bytes(b'keep this dependency cache')

    def run_repair(self, payload=PAYLOAD, in_place=False):
        command = [SHELL, '-NoProfile', '-File', str(payload / 'build-tools/Apply-SC3-Repair.ps1'),
                   '-ProjectRoot', str(self.target), '-RepairOnly']
        if not in_place:
            command += ['-PayloadRoot', str(payload)]
        return subprocess.run(command, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=45)

    def assert_repaired(self, result):
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertIn('OUROBOROS SC3 REPAIR 2', result.stdout)
        self.assertIn('INSTALLER REPAIR PASSED', result.stdout)
        self.assertIn(str(self.target), result.stdout)
        self.assertFalse((self.target / LEGACY).exists())
        self.assertEqual(digest(self.target / 'Build-AIO.ps1'), digest(PAYLOAD / 'Build-AIO.ps1'))
        self.assertEqual(self.cache.read_bytes(), b'keep this dependency cache')
        self.assertIn('INSTALLER REPAIR PASSED', (self.target / 'OUROBOROS-SC3-REPAIR.log').read_text(encoding='utf-8-sig'))

    def test_external_payload_applies_to_exact_target_and_preserves_originals(self):
        self.assert_repaired(self.run_repair())
        recovery = self.target / 'build-recovery'
        saved_builders = list(recovery.glob('sc3-repair2-*/files/Build-AIO.ps1'))
        self.assertEqual(len(saved_builders), 1)
        self.assertEqual(saved_builders[0].read_bytes(), self.original_builder)
        saved_legacy = list(recovery.glob('legacy-installer-*/' + LEGACY))
        self.assertEqual(len(saved_legacy), 1)
        self.assertEqual(saved_legacy[0].read_bytes(), self.legacy_bytes)

    def test_repeat_run_changes_no_files(self):
        self.assert_repaired(self.run_repair())
        before = sorted(p.name for p in (self.target / 'build-recovery').iterdir())
        result = self.run_repair()
        self.assert_repaired(result)
        self.assertIn('installed 0 changed or missing files', result.stdout)
        self.assertEqual(before, sorted(p.name for p in (self.target / 'build-recovery').iterdir()))

    def test_payload_extracted_inside_source_works_with_default_payload_location(self):
        shutil.copytree(PAYLOAD, self.target, dirs_exist_ok=True)
        self.assert_repaired(self.run_repair(self.target, in_place=True))

    def test_nested_extraction_still_updates_the_explicit_source_root(self):
        nested = self.target / 'Accidentally Nested Download'
        shutil.copytree(PAYLOAD, nested)
        self.assert_repaired(self.run_repair(nested))

    def test_missing_download_file_rejects_before_source_changes(self):
        payload = self.work / 'incomplete'
        shutil.copytree(PAYLOAD, payload)
        (payload / 'Build-AIO.ps1').unlink()
        result = self.run_repair(payload)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('Missing repair file', result.stdout)
        self.assertEqual((self.target / 'Build-AIO.ps1').read_bytes(), self.original_builder)
        self.assertTrue((self.target / LEGACY).exists())
        self.assertFalse((self.target / 'build-recovery').exists())

    def test_modified_download_rejects_before_source_changes(self):
        payload = self.work / 'modified'
        shutil.copytree(PAYLOAD, payload)
        with (payload / 'Build-AIO.ps1').open('a') as f:
            f.write('# changed after packaging\n')
        result = self.run_repair(payload)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('Repair download check failed', result.stdout)
        self.assertEqual((self.target / 'Build-AIO.ps1').read_bytes(), self.original_builder)
        self.assertFalse((self.target / 'build-recovery').exists())

    def test_wrong_candidate_rejects_without_modifying_source(self):
        path = self.target / 'build-tools/FixedPackage.json'
        spec = json.loads(path.read_text())
        spec['version'] = 'Different source version'
        path.write_text(json.dumps(spec))
        result = self.run_repair()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('requires Stability Candidate 3', result.stdout)
        self.assertEqual((self.target / 'Build-AIO.ps1').read_bytes(), self.original_builder)
        self.assertFalse((self.target / 'build-recovery').exists())

    def test_unrecognized_payload_still_blocks_before_native_build(self):
        unknown = self.target / LEGACY.replace('hud-layout-option.js', 'unrecognized-extra.js')
        unknown.write_text('// retain this file and reject it')
        result = self.run_repair()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('REPAIR FAILED', result.stdout)
        self.assertIn('Native compilation was not started', result.stdout)
        self.assertTrue(unknown.exists())
        self.assertEqual(self.cache.read_bytes(), b'keep this dependency cache')


if __name__ == '__main__':
    unittest.main(verbosity=2)
