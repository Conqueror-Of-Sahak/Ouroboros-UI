# Ornate background correction: visual acceptance plan

This document records the acceptance criteria for the v12 background correction. The completed results and actual capture hashes are in `Book-Cover-V12-Visual-QA.json` and its linked reports. Historical draft proofs are identified separately from the accepted final artwork.

## Coverage

The accepted capture matrix contains all seven backgrounds in Silver at 2560 × 1440 and 1139 × 663, with keyboard and gamepad inventory views. Representative Crimson Walnut inventory, Magic and Journal views cover both sizes. The menu sweep also covers every style's Magic and Journal pages plus the default Stats, System, loading, dialogue, messages and confirmation routes. Whole inventory captures include the upper navigation and controls footer. A standalone texture sheet is supplementary evidence; actual UI captures decide whether the frame fits.

The executed native geometry checks cover six display shapes, while the final browser captures cover the two dimensions stated above. No additional 1920 × 1080 or 3440 × 1440 screenshot matrix is claimed. Browser letterboxing and portable native geometry checks are not in-game ultrawide tests. Read captures at their actual pixel dimensions; do not enlarge low-resolution crops to imply sharpness.

## Inspection checklist

| Area | Acceptance condition | Evidence |
| --- | --- | --- |
| Flowing art direction | Fine filigree, tapered curves and original interlace preserve the black/silver reference's visual hierarchy. Each style has distinct craft and weathering. Small organic accents are allowed. Superseded blocky clamps and earlier rejected drafts are absent from current UI and installer previews. | Compare all final source images, all seven live choices and the installer pictures. |
| Frame appearance | The complete ornate design remains recognizable at its real UI size. Corner motifs and edge tooling have useful visual weight; they are not reduced to an indistinct thin line. | Whole UI capture and an unscaled corner/detail crop for each theme. |
| Surface proportions | Wide panels use the intended wide artwork; short strips use their dedicated binding artwork. Rings, bands, grooves, knots and other motifs retain their original proportions. No portrait cover is crushed into a footer. | Compare the source motif's aspect with the corresponding rendered motif and inspect each distinct role. |
| No renderer tiling | Wear marks, cracks and whole ornaments do not repeat because of a tiled or mirrored draw. Intentional braided rhythm inside the original artwork is preserved. There are no stamped islands, stepped joins or texture phase breaks. | Scan the full top, bottom and side borders and the empty center areas at 100% view. |
| Correct frame ownership | The complete book border remains visible inside the intentionally restored metal rim; the rim keeps its right ornaments and plain left rail. The old dotted/inner grid rectangle stays absent. No unintended duplicate perimeter appears inside the content. Dynamic message and choice frames wrap the full live text area, with one selected material fill and no narrow framed island beneath wider text. | Full inventory plus Original/Nordic/Relic saved-choice reloads. |
| Content clearance | Borders and embossing stay clear of inventory cells/items, quest/key trays, party portraits/names, stat values, equipment sockets, menu labels and button hit areas. | Actual item-filled inventory, long names, and crowded menu states. |
| Layout scale | Any new border clearance preserves usable content scale. Square cells remain square, equipment and portraits keep their proportions, and an ornamental change does not silently shrink the whole UI. | Geometry comparison against the accepted layout; record deliberate layout adjustments separately. |
| Outer bounds | All four corners and edge runs fit inside the intended surface. No corner is cut off by the viewport, mask, image crop or adjacent surface. The footer stays inside the visible screen. | Whole-window captures at each selected display shape. |
| Texture clarity | Grain, cracks and dirt remain crisp at intended screen size. No blur filter, blurred stretch, compression block, halo or conspicuous interpolation band is introduced. | Native-size detail crops from actual captures and source dimensions. |
| Darkness and opacity | Background RGB is multiplied by 0.40 exactly once. The upper tab background keeps 80% opacity and a smooth fade on all four edges. Foreground text and art remain readable and keep their own color/opacity. | Renderer-state checks plus representative pixel comparison and visual inspection. |
| Arch and depth | The character arch keeps its original silhouette and transparent world opening. No rectangular backing, uncovered wedge, texture bleed or border crossing appears around it. | Close inspection of the arch sides, shoulders, base and aperture. |
| Shallow strips | Upper labels/page dots and footer prompts are centered and readable. Their binding frames fit the strip height, with no clipped endcaps, miniaturized full-book corners or ornament behind text. | Upper and footer captures for all seven choices and compact layout. |
| Route changes | Inventory, Magic, Journal, Stats, System and the loading background show the correct selected art as applicable. The separate load-game list keeps its live content inside the original fitting frame. Switching routes does not leave fragments, stale frames, old images, blank flashes or duplicate canvases. | Mouse route sweep and controller bumper navigation. |
| Selection persistence | Every style can be selected, survives reload, and works with either metal finish. Unknown or missing selections use the new default without restoring retired artwork. | Fresh session, reload, material switch and fallback checks. |
| Asynchronous loading | Slow image/library completion does not display the previous style after a newer selection or capture an incomplete frame. | Rapid theme changes and readiness-gated capture. |
| Inputs and readability | Drag/drop, selection highlights, party switching, D-pad navigation, right-stick rotation and footer actions remain usable. Frames do not capture input. | Existing inventory/party regression checks plus visual selected/focused states. |
| Protected artwork | Player HUD remains unchanged. Main/loading illustrations and other out-of-scope artwork remain unchanged unless separately authorized. | Hash comparison with the frozen v11 baseline. |
| Cross-renderer parity | Preview, native geometry and Scaleform use the same style IDs, asset roles, brightness and intended frame ownership. Source-only checks are clearly distinguished from actual game execution. | Catalogue audit, native tests, compiled-SWF audit and actual UI capture metadata. |

## Inventory rarity tooltip checks

Review Common, Uncommon, Rare, Exquisite and Gold in the actual inventory, using their native bands 0, 1–3, 4–6, 7–9 and 10–12. Inspect each complete header and footer at its natural uniformly fitted proportions. The title and rarity must remain clear of the crest and side flourishes; long names may wrap into the plain body without shrinking their type.

Check short and long descriptions, wheel scrolling, edge placement and the smallest supported preview viewport. The tooltip must remain inside the viewport, keep its header/footer pinned, and avoid changing item selection or drag behavior. Inspect the exact joins between each header, the plain continuation rails and its footer; Exquisite has an intentional slight linear rail taper.

The six tooltip PNGs include five distinct atlases and one shared portrait material. Tooltips use authored exposure 1.0 for both material and ornament, independent of the book backgrounds' 0.40 multiplier. The body texture is width-fitted once and cropped vertically without height-based enlargement or tiling. Require sharp fine grain, no hard header/body/footer exposure seam, no clipped crest, and no rail discontinuity. Confirm the art and native tier mapping agree with the authoritative tooltip catalogue.

## Final review record

For each finding, record the theme, menu/surface, display dimensions, actual capture path, observed defect, correction and confirmation capture. A failed check stays open until the correction is visible in the final UI. Once the final reviewed source is frozen, verify the cumulative archive's CRC and payload hashes, reconstruct the exact final file set from both the original six-part base and v11, and compare the packaged manifest with the frozen working source.

The release notes must describe the final artwork/fitting method. They must not retain the v11 repeated-rail, repeated-center or 16-pixel ornamental-frame claims. Newly compiled Scaleform artwork is not evidence of a Windows DLL build or an actual Skyrim session.
