# R85 source layout proof

These images execute the shipping preview menu owners with the shipped sample records, then translate their explicit boxes and supported CSS into SVG for Inkscape. They are **static source layout proofs, not browser captures or Skyrim captures**. No browser or local server was used.

## Images

- [Inventory](static-inventory-r85.png)
- [Magic](static-magic-r85.png)
- [Journal](static-journal-r85.png)
- [System — Save](static-system-r85.png)
- [General Stats](static-stats-r85.png)

Each PNG has a matching SVG and JSON report. JSON records source and asset hashes, actual text advances, font files, and painted footer clearance where applicable. The source DOM recordings preserve the executed element tree. The System proof selects the existing Save branch to match the approved reference and the returned R84 browser capture.

Run from the project root:

```sh
python authoring/render_menu_contents_r85.py magic journal system stats
```

## Inventory review

The final Inventory fixture has **21 placed items occupying 53 cells**, **24 free usable cells**, and **76 locked cells**. The capacity contract is unchanged: 77 usable cells out of a fixed 153-cell grid, with nine columns, seventeen rows and 41-pixel square cells. All items are placed and none overlap locked cells. The free middle is actual packing output: rows seven and eight are entirely free, the first five cells of row nine are free, and row six has one free cell. The selected Steel Greatsword uses the shipping selected-item painter. The player portrait is present in the party strip.

The new grid-cell export is 2048×2048. Its dark recessed centers, broad contact shadows and restrained edges are visibly closer to the supplied `01-6831.jpg` style reference. Common item rims are subdued enough that the lattice remains legible. The source proof references the same complete texture through one repeated SVG pattern; this reduces rendering memory without changing the 33-unit physical lattice or its uniform scale to 41 design pixels.

The new equipment-pad export is 1657×2048 with optical bounds `[18,16,1622,2015]`. Uniform containment inside each existing 76×94 socket paints **75.6665×94 pixels**, compared with the prior 76×79.697 result. This fills the intended vertical space and preserves the 107-pixel socket pitch. The nominal horizontal gap between the grid and left socket remains **53 pixels**; the new pad’s small proportional inset makes its optical gap 53.1667 pixels. No horizontal shift was applied.

The darkened thin frame remains the same 2048×1152 asset, SHA-256 `541562e02089bffd95a3d035991755489b4a0a125c0269733f4b3b3093f6d314`. Grid, equipment and frame exports were checked against their registry hashes. Inventory label measurements show no overflow, and the grid remains square and inside the viewport in the recorded 1280×720, 1920×1080, 2560×1440 and 3440×1440 geometry checks.

The final Inventory proof also corrects the renderer’s vertical actor alignment to match the shipping CSS `center bottom/contain`. The intact 680×1440 sprite fits inside the unchanged `[703,199,275,640]` model envelope at `[703,256.647059,275,582.352941]`. The earlier proof had centered it vertically and placed it 28.823529 design pixels too high. This was a proof correction; the shipping actor layout and artwork were not changed. The corrected full image was inspected, and the feet now meet the pedestal surface as intended.

## What this pass changes

Magic and Journal use the already shipped `ConceptSystemRoman-Regular.ttf` and `ConceptSystemRoman-Italic.ttf`. These are Liberation Serif regular and italic. The prior `ConceptRoman-Regular.ttf` is DejaVu Serif Book. Both regular faces have weight 400; selecting a nonexistent lighter numeric weight would not supply the intended narrower face. At 23 pixels, for example, “Destruction” has a 137.0-pixel advance in the old face and a 107.3-pixel advance in the selected face. The font override is removed when leaving the affected route.

Magic keeps its current heading, school, list, fact and description sizes. Its footer labels change from 23 to 20 design pixels. Journal headings use 32 design pixels; its count and footer labels use 20. Journal family labels, quest entries, prose, tracked state and date retain their previous nominal sizes. The Journal footer keeps its outer rectangle and centers its existing controls with a 36-pixel inter-button gap.

The Journal’s short fit envelopes previously compressed the visible width of its intact braid artwork: a requested 510×9 box displayed only about 377.4 pixels of braid. The new envelope follows the original asset’s aspect ratio, centered on the same rule baseline. No divider image is stretched or sliced.

The new complete `sculpted-divider` artwork supplies the three Magic fact shelves and the Journal Objectives shelf. Selected rows have stronger blue colour, ordinary row lines have clearer contrast, and the existing controller controls have coloured faces. System/Stats headings, section braids and banners use their full authored opacity; the standing-stone image uses 0.62 opacity. R84 columns, row pitches, card rectangles and footer outer rectangles remain the source of layout geometry.

## Exact decorative bounds

All coordinates below are in the 1672×941 design stage. Asset envelopes use the published 2K optical bounds, then uniformly fit the complete PNG.

| Element | x | y | Width | Height |
|---|---:|---:|---:|---:|
| Journal list braid | 118 | 155.419523100 | 510 | 12.160953800 |
| Journal title braid | 740 | 169.397168405 | 428 | 10.205663189 |
| Journal Objectives shelf | 713 | 378.064663951 | 427 | 10.870672098 |
| Magic School shelf | 1068 | 538.017311609 | 470 | 11.965376782 |
| Magic Rank shelf | 1068 | 591.017311609 | 470 | 11.965376782 |
| Magic Magicka cost shelf | 1068 | 644.017311609 | 470 | 11.965376782 |

Magic heading braid centers remain at y179. Fact shelf centers remain at y544, y597 and y650. Journal rule centers remain at y161.5, y174.5 and y383.5.

## Validation and limits

The source recorders execute all four menu functions successfully, and both edited JavaScript modules pass syntax checks. All four menu states have zero measured text-width overflows, and Inventory has zero measured label overflows. The last visible System save-row rule ends at y819; the complete painted controller border begins at y843.0198, leaving 24.0198 design pixels. The final Stats row rule ends at y795, leaving 48.0198 pixels. These checks inspect painted rule and button bounds, including strokes and viewport clipping.

The six focused System source tests pass. The existing `magic-prose-r82.test.cjs` still asserts an obsolete 477-pixel line width against the active 505-pixel description contract; this was listed as failing in the R84 return. That test was not silently weakened or treated as a passing gate here.

The painter does not execute a browser event loop, full CSS cascade, animation, live game models, text shadows or box shadows. It represents the current simple linear gradients and rounded controller backgrounds. Body text uses the shipping Liberation Serif fonts; Arial-labelled controller text uses local Liberation Sans. The backdrop is the shipped hall-world sample used by this source proof, so it does not establish an in-game location or reproduce the returned browser capture’s world state. The Magic live-preview placeholder is preserved honestly. No replacement spell model or invented gameplay result is painted.

The CSS recorder was corrected so an inline `border` declaration does not incorrectly suppress a stylesheet `border-radius`; those properties are independent in CSS. This fixes the source proof’s round button rendering without changing the shipping UI geometry.

See [visual-audit-r85.md](visual-audit-r85.md) for the initial comparison and remaining asset/provider differences.
