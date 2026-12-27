#!/usr/bin/env python3
"""Focused asset routing/provenance tests; all image writes stay in a temp root."""
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'authoring'))
from PIL import Image
import export_textures_r82 as exporter
import publish_assets_r82 as publisher
import build_assets_r82 as builder
import compile_theme_r82 as compiler


class PipelineTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory(prefix='ouroboros-r85-pipeline-')
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)

    def image(self, relative, size=(8, 8), mode='RGBA'):
        path = self.root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        Image.new(mode, size).save(path)
        return path

    def approved_frame(self):
        path = self.root / exporter.FRAME84
        path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / exporter.FRAME84, path)
        self.assertEqual(exporter.digest(path), exporter.FRAME84_SHA256)
        return path

    def test_frame_is_copied_exactly_and_atomically_on_repeated_exports(self):
        frame = self.approved_frame()
        original = 'authoring/frame-thickness-review-r83/frame-thickness-candidate-master.png'
        master = self.root / original
        master.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / original, master)
        preserved = self.image('preserved-old-frame.png')
        preserved_hash = exporter.digest(preserved)
        target = self.root / 'authoring/original-assets-r82/menu-frame.png'
        target.parent.mkdir(parents=True)
        os.link(preserved, target)
        with patch.object(exporter.subprocess, 'run', side_effect=AssertionError('A ready frame must not be re-encoded')):
            for _ in range(2):
                selected = exporter.collect_sources(self.root)['menu-frame.png']
                self.assertEqual(selected, frame)
                row = exporter.export_texture('menu-frame.png', selected, self.root)
                self.assertEqual(exporter.digest(target), exporter.FRAME84_SHA256)
                self.assertEqual(row['sourceSize'], [2048, 1152])
                self.assertEqual(row['generationSourceSize'], [1672, 941])
                self.assertFalse(row['native2KSource'])
                self.assertEqual(row['sourceSha256'], row['sha256'])
        self.assertEqual(exporter.digest(preserved), preserved_hash)
        self.assertNotEqual(target.stat().st_ino, preserved.stat().st_ino)

    def test_missing_or_corrupt_approved_frame_cannot_select_older_candidate(self):
        frame = self.approved_frame()
        self.image('authoring/frame-thickness-review-r83/frame-thickness-candidate-master.png')
        frame.write_bytes(frame.read_bytes() + b'changed')
        with self.assertRaisesRegex(ValueError, 'Approved R84 frame'):
            exporter.collect_sources(self.root)
        frame.unlink()
        with self.assertRaisesRegex(ValueError, 'Approved R84 frame'):
            exporter.collect_sources(self.root)
        frame.parent.rmdir()
        (self.root / 'authoring/generated-assets-r85').mkdir()
        with self.assertRaisesRegex(ValueError, 'Approved R84 frame'):
            exporter.collect_sources(self.root)
        self.assertFalse((self.root / 'authoring/original-assets-r82').exists())

    def test_new_masters_win_without_reclassifying_exports_as_r82_masters(self):
        self.approved_frame()
        legacy = self.image('authoring/generated-assets-r82/equipment-slot.png')
        old_hash = exporter.digest(legacy)
        for key in exporter.R85_KEYS:
            self.image(f'authoring/generated-assets-r85/{key}.png', (13, 17))
            self.image(f'authoring/original-assets-r82/{key}.png', (20, 24))
        self.image('authoring/original-assets-r82/menu-frame.png')
        exporter.preserve_legacy_masters(self.root)
        sources = exporter.collect_sources(self.root)
        for key in exporter.R85_KEYS:
            self.assertEqual(sources[key + '.png'], self.root / f'authoring/generated-assets-r85/{key}.png')
        self.assertEqual(exporter.digest(legacy), old_hash)
        for key in ['grid-cell', 'sculpted-divider', 'menu-frame']:
            self.assertFalse((self.root / f'authoring/generated-assets-r82/{key}.png').exists())

    @unittest.skipUnless(shutil.which('convert'), 'ImageMagick convert is required for resolution export')
    def test_resolution_export_records_native_dimensions_honestly(self):
        for key, size, native in [('grid-cell', (32, 24), False), ('sculpted-divider', (2172, 724), True)]:
            master = self.image(f'authoring/generated-assets-r85/{key}.png', size, 'RGB')
            row = exporter.export_texture(key + '.png', master, self.root)
            self.assertEqual(row['source'], master.relative_to(self.root).as_posix())
            self.assertEqual(row['sourceSize'], list(size))
            self.assertEqual(row['native2KSource'], native)
            self.assertEqual(max(row['size']), 2048)
            self.assertEqual(exporter.digest(master), row['sourceSha256'])

    def test_png_library_and_as2_paths_agree_without_migrating_legacy_assets(self):
        registry = json.loads((ROOT / 'authoring/original-assets-r81.json').read_text())
        for key in set(registry['assets']) | set(exporter.R85_KEYS):
            prefix = 'r85/' if key in exporter.R85_KEYS else 'r82/'
            png = publisher.runtime_asset_path(key)
            movie = publisher.library_path(png)
            self.assertEqual(png, prefix + key + '.png')
            self.assertEqual(builder.asset_library_path({'asset': png, 'movie': movie}), prefix + key + '.swf')
        metadata = {'grid-cell': {'width': 2048, 'height': 2048, 'optical': [0, 0, 2048, 2048], 'movie': 'r85/grid-cell.swf'}}
        generated = publisher.as2_metadata('Fixture', metadata)
        self.assertIn('movie:"r85/grid-cell.swf"', generated)
        as2 = self.root / 'Fixture.as'
        as2.write_text(generated)
        self.assertEqual(compiler.metadata(as2), {'grid-cell': {**metadata['grid-cell'], 'alignX': 'center'}})
        for asset in [{'asset': 'r85/equipment-slot.png'}, {'asset': 'r85/equipment-slot.png', 'movie': 'r82/equipment-slot.swf'}]:
            with self.assertRaisesRegex(ValueError, 'Stale movie path'):
                builder.asset_library_path(asset)

    def test_publisher_rejects_stale_or_reclassified_exports_before_writes(self):
        frame = self.approved_frame()
        production_frame = self.root / 'authoring/original-assets-r82/menu-frame.png'
        production_frame.parent.mkdir(parents=True)
        shutil.copy2(frame, production_frame)
        rows = []
        for key in exporter.R85_KEYS:
            master = self.image(f'authoring/generated-assets-r85/{key}.png')
            production = self.image(f'authoring/original-assets-r82/{key}.png', (2048, 2048))
            rows.append({'key': key, 'source': master.relative_to(self.root).as_posix(), 'sourceSha256': exporter.digest(master), 'sha256': exporter.digest(production)})
        report = self.root / 'authoring/texture-exports-r82.json'
        report.write_text(json.dumps({'files': rows}))
        self.assertEqual(set(publisher.validate_exports(self.root)), set(exporter.R85_KEYS))
        rows[1]['source'] = 'authoring/generated-assets-r82/equipment-slot.png'
        report.write_text(json.dumps({'files': rows}))
        with self.assertRaisesRegex(ValueError, 'no current verified export'):
            publisher.validate_exports(self.root)
        self.assertFalse((self.root / 'runtime').exists())

    def test_system_layout_generation_preserves_current_geometry_and_tracks_json_changes(self):
        path = ROOT / 'authoring/theme/OuroborosSystemLayout82.as'
        current = path.read_text()
        layout = json.loads((ROOT / 'authoring/system-stats-layout-r82.json').read_text())
        self.assertEqual(publisher.system_layout_source(current, layout), current)
        before = publisher.compact(layout['saveList'])
        layout['saveList'][1] += 1
        changed = publisher.system_layout_source(current, layout)
        self.assertEqual(changed, current.replace('SaveList:Array=' + before, 'SaveList:Array=' + publisher.compact(layout['saveList'])))


if __name__ == '__main__':
    unittest.main(verbosity=2)
