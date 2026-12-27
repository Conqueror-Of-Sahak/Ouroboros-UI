#!/usr/bin/env python3
"""Verify baked clearance never obscures live resource channels."""
from pathlib import Path
import hashlib
import json
import math
import unittest
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT.parents[1] / 'runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD/assets'
MANIFEST = json.loads((ROOT / 'tools/compat-art/manifest.json').read_text())

class CompatibilityArt(unittest.TestCase):
    def test_original_art_remains_unchanged(self):
        for name, digest in MANIFEST['inputs_sha256'].items():
            self.assertEqual(hashlib.sha256((ASSETS / name).read_bytes()).hexdigest(), digest, name)

    def test_outputs_are_transparent_and_match_manifest(self):
        for name, digest in MANIFEST['outputs_sha256'].items():
            data = (ASSETS / name).read_bytes()
            self.assertEqual(hashlib.sha256(data).hexdigest(), digest, name)
            image = Image.open(ASSETS / name).convert('RGBA')
            self.assertEqual(image.mode, 'RGBA', name)
            if 'energy-' not in name:
                minimum, maximum = image.getchannel('A').getextrema()
                self.assertEqual(minimum, 0, name)
                self.assertGreater(maximum, 230, name)

    def test_all_three_statues_keep_health_and_resource_channels_clear(self):
        for character in ('dragon', 'paladin', 'kawa'):
            image = Image.open(ASSETS / ('hud-statue-orb-' + character + '-compat-v31.png'))
            self.assertEqual(image.size, (1220, 1440))
            sx, sy = image.width / 332, image.height / 392
            alpha = image.getchannel('A')
            samples = [(265, 182)]
            for radius, start, end in ((116, -133, 133), (132, -121, 121)):
                for angle in range(start + 3, end - 2, 5):
                    samples.append((265 + radius * math.cos(math.radians(angle)),
                                    182 + radius * math.sin(math.radians(angle))))
            for x, y in samples:
                if 0 <= x < 332 and 0 <= y < 392:
                    self.assertEqual(alpha.getpixel((round(x * sx), round(y * sy))), 0,
                                     (character, x, y))

if __name__ == '__main__':
    unittest.main()
