"""Compile approved R79 main-menu artwork without editing source pixels.

Each export retains ConceptAtlas so the existing passive loader owns its mask,
placement and input-free lifecycle. Bitmap and logical dimensions are separate.
"""
from pathlib import Path
import json
import build_movies
from build_movies import Art
from build_book_cover_backgrounds import movie, finish_exports

ROOT = Path(__file__).resolve().parents[1]

def main():
    # These passive libraries belong to the menu theme. Its load-window art
    # has no native inventory consumer and does not need a duplicate ink PNG.
    build_movies.ART = ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros'
    definitions = [
        ('silver-main-plaque-r79', 'main-plaque.png', (0, 521, 0, 941), (521, 941)),
        ('silver-main-underline-r79', 'divider.png', (0, 2172, 0, 724), (2172, 724)),
        ('silver-main-load-r79', 'main-load-chrome.png', (535, 1470, 170, 755), (1672, 941)),
    ]
    for scene, filename, bounds, stage in definitions:
        art = Art()
        shape = art.picture(bounds, 'r79/' + filename)
        symbol = art.id()
        art.defs.append(art.sprite(symbol, [shape]))
        finish_exports(art, [(symbol, 'ConceptAtlas')])
        target = ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2' / (scene + '.swf')
        movie(art, *stage).write(target)
        print(json.dumps({'revision': 79, 'target': str(target.relative_to(ROOT)),
                          'logicalStage': stage, 'bitmapBounds': bounds,
                          'sourcePixelsUnmodified': True}))

if __name__ == '__main__':
    main()
