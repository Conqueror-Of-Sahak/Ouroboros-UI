OUROBOROS UI R85 - RECESSED INVENTORY AND MENU PARITY

CHANGES
New recessed, shadowed, textured grid cells follow the supplied grid reference.
Dark inner bevels create depth. Idle item backgrounds no longer conceal the
texture, common outlines are subdued, and active focus stays blue.

Tall recessed equipment pads fill the existing slots. Their vertical fit is
improved without moving the slot centers, grid or character. The existing
53-design-pixel horizontal gap between the grid and equipment is retained.

The starting preview has 53 occupied, 24 empty usable and 76 locked cells in its
9 x 17 grid. Capacity remains 77 / 153. Two spare cuirasses are absent from the
starting player roster but stay in the catalog for other sample rosters. Real
capacity, first-fit packing and worn-equipment exclusion are unchanged. Focus
recovers to a visible item when the selected item becomes worn/absent/unplaced.

The player party tab uses the available player portrait, replacing the ring
emblem. Native source uses the existing live portrait provider. Magic/Journal
have current serif fonts and sculpted divider artwork. Native/AS2 geometry now
follows the current preview, retaining record providers and action owners.
Both preview bundles and required Flash/image libraries are refreshed together.

FRAME DARKNESS
The approved R84 frame is retained byte for byte. Claude darkened the dark
material: the deepest RGB values were multiplied by 0.70. This was not a 30%
opacity setting for the whole frame. Alpha and bright silver pixels were
preserved. R85 applies no extra darkening and protects the frame during export.
SHA256: 541562e02089bffd95a3d035991755489b4a0a125c0269733f4b3b3093f6d314

TEXTURE EXPORTS
Grid cell:      2048 x 2048 PNG
Equipment pad: 1657 x 2048 PNG, transparent exterior
Metal divider: 2048 x 683 PNG, transparent exterior
Shared frame:  2048 x 1152 PNG, existing approved R84 export
Generation returned 1254 x 1254 and 1128 x 1394 masters for the grid/pad and 2172 x 724
for the divider. Whole-image proportional export supplies 2K runtime files;
resampling does not invent native detail. Original masters/provenance are included.

USE
Follow START-HERE.txt. Extract all six R85 full-source ZIPs into the same fresh
folder, then run PREPARE-SOURCE.bat. Claude R84 and R85 are already merged; no
older source or separate patch is required. Open PC-Preview/START.html for the
sample preview. Run RUN-ME.bat on Windows to build the installable FOMOD. The
source ZIPs are not direct MO2/Vortex or Skyrim Data installation archives.

VERIFICATION
Actual source packing passed: 53 occupied, 24 free, 76 locked; no overlap/unplaced
items. Four portable native targets, 511 footprint masks and 64 cross-runtime
geometry comparisons passed. Image-library and Flash8 menu builds completed;
installed hashes and embedded texture pixels were checked against current PNGs.
Targeted preview/asset checks and both bundled module copies were checked.
Five 2048 x 1152 static source renders were visually inspected. These do not run
browser events or Skyrim. Inherited stale tests are recorded separately; no
all-tests-passed claim is made.

REMAINING LIMITS
Windows DLL compilation, game-font extraction and live Scaleform/Skyrim testing
remain pending. No native DLL is supplied. Browser previewing was unavailable
in this environment; the proof PNGs are explicitly labelled static source renders.
Full visual fidelity is not claimed: Magic's offline live-provider placeholder,
school/banner relief artwork, System panorama's opaque edge and Journal diamond
tracking marks still differ from the references. The distorted navigation tabs
were excluded from this work. Current R85 notes override older release documents.
