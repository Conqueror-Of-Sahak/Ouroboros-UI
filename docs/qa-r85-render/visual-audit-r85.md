# R84 visual comparison and R85 scope

## Evidence

The five `R84_browser_*.png` files in the Claude return were visually compared with the five menu images under `authoring/approved-designs-r82`. The returned images are actual preview-browser captures supplied by the handoff; this audit did not launch a browser. The later supplied `upload/01-6831.jpg` was also inspected directly. It shows dark, recessed square wells with broad contact shadows and very restrained edge highlights. Its proportions are texture/style evidence only, not authority to alter cell size or the 9×17 inventory layout.

The darkened thin frame is retained. The distorted reference tabs are excluded from reproduction. Earlier instructions removing the RESISTANCES heading and keeping neutral regeneration text continue to override those details in the old inventory reference.

## Main findings

| Area | Concrete R84 difference | R85 action or remaining limit |
|---|---|---|
| Magic and Journal type | DejaVu Serif is visibly wider and heavier-looking than the narrow reference serif, although its numeric weight is already 400. | The existing System/Liberation Serif face is used for these two routes. |
| Journal heading rules | The 510×9 envelope constrains the original braid by height, leaving only about 377 pixels visible and conspicuous side gaps. | Proportional envelopes now retain the intended width and existing centerlines. |
| Magic facts / Journal Objectives | Flat gray or braid lines replace the reference’s sculpted shelf-like dividers. | A complete new sculpted-divider PNG is fitted intact at the same fact/objective rule centers. |
| Selections and controller prompts | Hard, faint blue rectangles and nearly empty colour outlines flatten the controls. | Existing selected states have stronger blue shading; existing controller controls have coloured faces. No new tab behavior is represented. |
| Shared decoration | Banner emblems are much fainter than the reference; school glyphs are mostly gray outlines instead of raised silver symbols. | Full authored banner opacity is restored in System/Stats. Stronger emblem and glyph relief still requires distinct artwork. |
| Inventory grid | The R84 procedural cells have weak recess depth, while bright item rims can dominate the lattice. | The final R85 proof shows the new dark recessed texture and subdued common-item rims. The actual packing leaves 24 free cells, including two complete empty middle rows; cell geometry remains fixed. |
| Inventory equipment pads | The old near-square optical artwork occupies only 76×79.697 pixels in a 76×94 socket envelope. | The final R85 portrait-aspect pad fills 75.6665×94 pixels without stretching. Its vertical spacing is materially closer to the reference. |
| Inventory horizontal spacing | The canonical grid ends at x513 and the left socket begins at x566: 53 pixels of gap, versus roughly 10 in the reference. | The approved reference has a wider total grid footprint. Root retains the fixed grid position and 41-pixel 9×17 contract for this pass. |
| Magic illustration | The large right panel says “Live spell preview / Available in Skyrim.” The approved concept contains illustrated Oakflesh magic. | This remains a real preview/provider limitation; no invented spell model is inserted into the proof. |
| Journal tracking | Small diamonds replace the reference’s blue knotted tracking markers. | Colour is clearer, but the exact knotted marker artwork remains absent. |
| System decoration | The lower landscape uses a translucent opaque rectangular scene instead of a transparent etched panoramic illustration. | The asset still differs. Lowering opacity alone does not produce the reference’s soft alpha silhouette. |
| System samples | Sample thumbnail locations repeat and differ from the selected reference illustrations. | These are explicit shipped sample records and provider fixtures, not evidence of per-save native captures. |

## Inventory spacing tradeoff

The current grid is `[144,137,369,697]`: nine columns and seventeen rows of 41-pixel cells. The left socket envelope is `[566,265,76,94]`, with subsequent rows 107 pixels apart. The reference’s illustrated grid is approximately 420 pixels wide, so its left origin and right-edge spacing cannot both be reproduced with the fixed 369-pixel width.

One deterministic future option would translate the entire lattice 43 pixels right to x187, retaining every cell, item, lock and hit target. Its right edge would become x556, leaving a 10-pixel canonical gap. This necessarily increases the left gutter. Moving only the pads left by 43 pixels would instead open a large gap between the pads and the actor aperture. Neither translation was applied in this pass. Changing cell width or stretching the artwork is unnecessary and would violate the retained contract.

## Final Inventory checks

The full-size R85 proof was visually inspected. The revised recessed cells read as dark wells; the selected item remains legible without bright common rims turning the whole grid into a metal lattice. The empty middle is genuine fixture state: 21 placed items occupy 53 of the 77 usable cells, leaving 24 usable cells free. The other 76 cells remain locked. No item is unplaced, and no item overlaps a locked cell.

The equipment pads fill their existing tall socket envelopes rather than appearing as small square plates. The visible first-pad bounds are `[566.166749,265,75.666501,94]`, so the grid-to-pad optical gap remains approximately 53.17 pixels. The left column remains wider apart from the grid than in the reference; this is an explicit retained-footprint tradeoff, not a claimed exact spacing match.

The 2048×2048 grid texture, 1657×2048 equipment pad and preserved 2048×1152 darkened frame match their registered SHA-256 hashes. The grid painter’s repeated SVG pattern uses the same intact texture and physical cell dimensions as the repeated shipping image nodes; the memory optimization introduces no visual redesign. The selected-item proof uses the actual Steel Greatsword selection and the current shipping loot painter. The first party portrait is now populated.

A material proof mismatch was found and corrected before the final inspection: the static actor painter used vertical centering, while the shipping CSS uses bottom-centered containment. The corrected proof lowers only the drawn sprite by 28.823529 design pixels within its unchanged model envelope, matching the actual CSS and seating the feet on the pedestal. No source UI placement or artwork was edited for this correction. The corrected full Inventory PNG was then inspected.

## Remaining artwork priorities

The largest remaining differences are the missing Magic illustration, weak school/banner relief, the lower System panorama’s rectangular edges, and the small Journal tracking symbols. Inventory’s stat symbols, luminous XP treatment and pedestal finish also differ from the old illustrative concept, but those are separate asset decisions. The darkened thin outer frame and the actual layout/capacity contract should remain the stable foundation for those changes.
