"""Small isolated asset fixtures; no fixture bytes are placed in the project runtime."""
from pathlib import Path
import hashlib
import json
import struct
import zlib

from r81_runtime_assets import DIALOGUE_LEATHER, expected_movies, write_movie_manifest


def make_asset_fixture(root):
    root = Path(root)
    for folder in ('authoring', 'build-tools', 'PC-Preview', 'installer'):
        (root / folder).mkdir(parents=True, exist_ok=True)
    def chunk(kind, body):
        return struct.pack('>I', len(body)) + kind + body + struct.pack('>I', zlib.crc32(kind + body))
    image = (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', 1, 1, 8, 6, 0, 0, 0)) +
             chunk(b'IDAT', zlib.compress(b'\x00\x10\x10\x10\xff')) + chunk(b'IEND', b''))
    assets = {}
    for name in ('menu-leather', 'quest-main'):
        relative = f'r81/{name}.png'
        assets[name] = {'asset': relative, 'size': [1, 1], 'sha256': hashlib.sha256(image).hexdigest()}
        for owner in ('runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink',
                      'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'):
            path = root / owner / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(image)
    (root / 'authoring/original-assets-r81.json').write_text(json.dumps({'revision': 81, 'assets': assets}))
    retired = b'retired-image-fixture'
    (root / 'authoring/retired-assets-r81.json').write_text(json.dumps({'revision': 81, 'files': [{
        'path': 'runtime/retired-image.png', 'sha256': hashlib.sha256(retired).hexdigest()}]}))
    dialogue = root / DIALOGUE_LEATHER
    dialogue.parent.mkdir(parents=True, exist_ok=True)
    dialogue.write_bytes(image)
    # Minimal inert SWF fixture: no actions, artwork, plugins or game callbacks.
    movie = b'FWS\x08' + struct.pack('<I', 16) + b'\x08\x00\x00\x1e\x01\x00\x00\x00'
    for relative in expected_movies(assets):
        path = root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(movie)
    write_movie_manifest(root)
    return retired
