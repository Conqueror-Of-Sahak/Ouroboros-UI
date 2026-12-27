"""Current responsive dialogue frame; source samples match native R25."""
from pathlib import Path
from hooked_frame_svg_r25 import build as build_frame
ROOT=Path(__file__).resolve().parents[1]
ART=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
OUT=ROOT/'runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets/ouroboros_menu_frame_v26.svg'
def build():return build_frame(ART,OUT)
if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
