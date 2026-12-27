#!/usr/bin/env python3
"""Export approved scenic artwork; AS2 uses only documented, text-free UVs."""
from pathlib import Path
from build_movies import Art
from build_book_cover_backgrounds import movie,finish_exports
R=Path(__file__).resolve().parents[1]
a=Art();shape=a.picture((0,1672,0,941),'r80/quest-artwork.png');symbol=a.id();a.defs.append(a.sprite(symbol,[shape]));finish_exports(a,[(symbol,'ConceptAtlas')])
out=R/'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/concepts-v2/QuestArtwork80.swf';movie(a,1672,941).write(out)
print('Published quest scenery atlas')
