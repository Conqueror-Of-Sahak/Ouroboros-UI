"""Rebuild only the R70 passive compass assets for base and both live options.

Does not compile HUD controllers, reskin menus or touch marker timelines.
"""
from pathlib import Path
import build_movies
from build_repair_r30 import compass as legacy_compass
from swf import place
import build_theme

ROOT = Path(__file__).resolve().parents[1]
TARGETS = (
    ("runtime/10-Ouroboros-Inventory", "runtime/15-Ouroboros-Menu-Theme", "runtime/41-Ouroboros-HUD"),
    *((base, base, base) for base in (
        "installer/options/material-ultra-silver",
        "installer/options/material-crimson",
        "installer/options/material-crimson-silver",
    )),
)


def compass(dest,potion):
    # Full-resolution approved frame crops; no raster rewrite or stretched knots.
    for name,w,h,crop in [('rail',1245,27,(213,1458,64,91)),
                          ('left',200,200,(13,213,9,209)),
                          ('right',200,200,(1658,1458,9,209))]:
        a=build_movies.Art();cid=a.picture((0,w,0,h),'r77/frame-message.png',crop)
        build_theme.movie(a,w,h,[place(cid,1)]).write(dest/f'compass_{name}_r30.swf')
    # The tiny centered crest retains its original authored model/material.


def build():
    previous = build_movies.ART
    try:
        for ink, movie, hud in TARGETS:
            if not (ROOT / movie / "Interface/Ouroboros").exists(): continue
            build_movies.ART = ROOT / ink / "SKSE/Plugins/GridInventory_ink"
            destination = ROOT / movie / "Interface/Ouroboros"
            potion = ROOT / hud / "PrismaUI/views/OuroborosHUD/assets/hud-potion-shrine-v22.png"
            compass(destination, potion)
            print(destination / "compass_rail_r30.swf")
    finally:
        build_movies.ART = previous


if __name__ == "__main__":
    build()
