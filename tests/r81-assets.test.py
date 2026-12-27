"""Regression coverage for missing movies and retired/forked runtime artwork."""
from pathlib import Path
import json
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'build-tools'))
from validate_original_assets_r81 import validate
from r81_runtime_assets import DIALOGUE_LEATHER, MOVIE_MANIFEST
from r81_asset_fixtures import make_asset_fixture


class R81AssetGateTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='ouroboros-r81-assets-test-')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.retired = make_asset_fixture(self.root)

    def assert_rejected(self, message):
        result = validate(self.root)
        self.assertFalse(result['passed'])
        self.assertTrue(any(message in error for error in result['errors']), result['errors'])

    def test_all_runtime_owners_and_movies_are_checked(self):
        result = validate(self.root)
        self.assertTrue(result['passed'], result['errors'])
        self.assertEqual(result['original_files_verified'], 4)
        self.assertEqual(result['dialogue_original_files_verified'], 1)
        self.assertEqual(result['compiled_movies_verified'], 6)

    def test_missing_shared_movie_fails(self):
        (self.root / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r81/menu-assets.swf').unlink()
        self.assert_rejected('Missing compiled R81 movie:')

    def test_altered_movie_of_same_size_fails(self):
        movie = self.root / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r81/quest-main.swf'
        data = bytearray(movie.read_bytes())
        data[-1] ^= 1
        movie.write_bytes(data)
        self.assert_rejected('Compiled R81 movie changed:')

    def test_omitting_dependency_from_hash_manifest_fails(self):
        path = self.root / MOVIE_MANIFEST
        spec = json.loads(path.read_text())
        spec['files'] = [row for row in spec['files'] if not row['path'].endswith('quest-main.swf')]
        path.write_text(json.dumps(spec))
        self.assert_rejected('does not cover exactly the current menu dependencies')

    def test_dialogue_cannot_keep_a_different_leather(self):
        path = self.root / DIALOGUE_LEATHER
        data = bytearray(path.read_bytes())
        data[-1] ^= 1
        path.write_bytes(data)
        self.assert_rejected('Original bytes changed: ' + DIALOGUE_LEATHER)

    def test_renamed_retired_artwork_fails(self):
        (self.root / 'installer/new-name.png').write_bytes(self.retired)
        self.assert_rejected('Retired artwork returned under this name: installer/new-name.png')


if __name__ == '__main__':
    unittest.main()
