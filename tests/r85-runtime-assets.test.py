"""Exercise mixed R82/R85 hash gates with isolated, inert library fixtures."""
from pathlib import Path
import hashlib
import json
import struct
import sys
import tempfile
import unittest
import zlib

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'build-tools'))
from r82_asset_gate import MOVIE_ROOT, validate_r82


def digest(data):
    return hashlib.sha256(data).hexdigest()


class CurrentAssetGateTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='ouroboros-r85-gate-')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root / 'authoring').mkdir()
        (self.root / 'build-tools').mkdir()
        # One valid flat 2K PNG is enough to exercise byte/dimension ownership.
        def chunk(kind, data):
            return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
        image = (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', 2048, 2048, 8, 6, 0, 0, 0))
                 + chunk(b'IDAT', zlib.compress((b'\0' + b'\0' * 8192) * 2048)) + chunk(b'IEND', b''))
        # A complete inert SWF, with no executable actions or game callbacks.
        movie = b'FWS\x08' + struct.pack('<I', 16) + b'\x08\x00\x00\x1e\x01\x00\x00\x00'
        assets, exports, libraries = {}, [], []
        for key in ['menu-frame', 'quest-main', 'equipment-slot', 'grid-cell', 'sculpted-divider']:
            prefix = 'r82/' if key in ['menu-frame', 'quest-main'] else 'r85/'
            asset = {'asset': prefix + key + '.png', 'movie': prefix + key + '.swf',
                     'size': [2048, 2048], 'sha256': digest(image)}
            assets[key] = asset
            original = 'authoring/' + key + '.png'
            (self.root / original).write_bytes(image)
            exports.append({'key': key, 'export': original, 'size': asset['size'], 'sha256': asset['sha256']})
            libraries.append({'path': MOVIE_ROOT + asset['movie'], 'bytes': len(movie), 'sha256': digest(movie),
                              'assets': [{'key': key, 'png': asset['asset'], 'size': asset['size'], 'sha256': asset['sha256']}]})
        for name in ['r82/system-chrome.swf', 'r81/menu-assets.swf', 'r81/menu-material.swf', 'book-covers/ash-silver.swf', 'r81/quest-main.swf']:
            libraries.append({'path': MOVIE_ROOT + name, 'bytes': len(movie), 'sha256': digest(movie), 'assets': []})
        for row in libraries:
            target = self.root / row['path']
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(movie)
        self.spec = {'revision': 85, 'assets': assets}
        self.manifest = {'revision': 85, 'wholeImages': True, 'files': libraries}
        (self.root / 'authoring/texture-exports-r82.json').write_text(json.dumps({'revision': 85, 'files': exports}))
        self.write_manifest()

    def write_manifest(self):
        (self.root / 'build-tools/R82AuthoredAssets.json').write_text(json.dumps(self.manifest))

    def reject(self, fragment):
        errors = validate_r82(self.root, self.spec)['errors']
        self.assertTrue(any(fragment in error for error in errors), errors)

    def test_current_mixed_paths_are_all_verified(self):
        result = validate_r82(self.root, self.spec)
        self.assertEqual(result['errors'], [])
        self.assertEqual(result['r82_textures'], 5)
        self.assertEqual(result['r82_compiled_libraries_verified'], 10)

    def test_missing_new_library_cannot_fall_back_to_old_path(self):
        new = self.root / (MOVIE_ROOT + 'r85/equipment-slot.swf')
        old = self.root / (MOVIE_ROOT + 'r82/equipment-slot.swf')
        old.write_bytes(new.read_bytes())
        new.unlink()
        self.reject('Missing R82 compiled library: ' + MOVIE_ROOT + 'r85/equipment-slot.swf')

    def test_same_length_changes_to_new_library_are_rejected(self):
        path = self.root / (MOVIE_ROOT + 'r85/grid-cell.swf')
        raw = bytearray(path.read_bytes())
        raw[-1] ^= 1
        path.write_bytes(raw)
        self.reject('compiled library changed:')

    def test_omitting_new_dependency_or_using_old_revision_is_rejected(self):
        self.manifest['files'] = [row for row in self.manifest['files'] if '/r85/sculpted-divider.swf' not in row['path']]
        self.write_manifest()
        self.reject('does not cover exactly')
        self.manifest['revision'] = 82
        self.write_manifest()
        self.reject('dependencies and revision')

    def test_stale_movie_mapping_and_png_dependency_are_rejected(self):
        self.spec['assets']['equipment-slot']['movie'] = 'r82/equipment-slot.swf'
        self.reject('stale movie path: equipment-slot')
        self.spec['assets']['equipment-slot']['movie'] = 'r85/equipment-slot.swf'
        row = next(row for row in self.manifest['files'] if row['path'].endswith('r85/equipment-slot.swf'))
        row['assets'][0]['png'] = 'r82/equipment-slot.png'
        self.write_manifest()
        self.reject('stale image dependency:')


if __name__ == '__main__':
    unittest.main(verbosity=2)
