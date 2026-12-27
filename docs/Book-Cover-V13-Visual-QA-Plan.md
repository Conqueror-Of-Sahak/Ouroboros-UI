# V13 silver frames: acceptance criteria

The latest reference asks for fine bright weathered silver rails, localized leaf corners, serpent-shaped party ends and a very thin controls footer. The v12 Ash binding master contains the same design language. V13 separates that frame family from the seven background materials so the metal can retain its authored exposure while the material remains dark.

This is the completed acceptance checklist. Final results and exact source/capture hashes are recorded in `Book-Cover-V13-Visual-QA.json`; this checklist does not by itself establish a passing result.

## Source and layer contract

- The seven existing theme IDs remain selectable. Each supplies a full-resolution borderless material. The shared frame artwork has transparent centers and separate artwork for the intended surface shapes.
- Each material is generated dark and displayed at gain 1.0, without any runtime RGB darkening, brightness filter or dark overlay. The foreground silver frame also receives its authored 1.0 exposure. Text, icons and other foreground content keep their existing color and opacity.
- The upper material retains 80% opacity and the established fade on all four edges. That material treatment must not dim the frame or labels a second time.
- Material is clipped inside its matching frame silhouette. It extends beneath the inner rails without filling exterior curl or serpent gaps. A frame-shaped asset must not carry a second opaque material behind the selected background.
- Existing original controller and rim SWFs remain byte-identical. Their old outer-perimeter render owners are replaced or bypassed where the shared frame is active, so two different perimeter designs are not stacked.
- Player HUD, the character arch, equipment, portraits and the five rarity tooltip designs remain unchanged.

## Visual inspection

| Area | Required result |
| --- | --- |
| Reference fidelity | Thin paired rails, warm worn silver, tapered curves and localized leaves resemble the supplied four-panel reference at actual UI size. Metal must remain visible against the dark material. |
| Whole ornament | Each surface retains complete tips and coherent corner shapes. Complete upper and lower corners retain their approved uniform scale. No clipped leaves, truncated serpents, repeated corner fragments or stretched rings are introduced. |
| Material coverage | The selected material covers the live panel interior. It does not leave uncovered strips, reveal the old material, fill exterior loops or bleed beyond the metal. |
| Inventory clearance | The inner top/bottom rails and corner foliage stay outside the inventory grid, party portraits/captions, quest/key trays, statistics and equipment. The last grid baseline and first/last footer glyphs need explicit unscaled detail checks. |
| Geometry | Cell, portrait, text, equipment and arch sizes and accepted positions remain unchanged. Artwork bounds may not silently narrow the inventory or shrink the foreground to fit. |
| Single perimeter | The old wide border, separate shell rim and new silver frame do not appear simultaneously at the same menu owner. Internal grid lines and equipment/arch frames retain their intended ownership. |
| Upper and party | The upper labels and page indicators remain legible. Party serpent ends clear both portraits and their arrow/controller hit areas. Material and frame use the same fit/clip transform. |
| Footer | The footer stays thin, complete and inside the viewport. Both keyboard and gamepad labels clear the end flourishes. |
| Shared routes | Inventory, Magic, Journal, Stats, System, loading and the relevant dynamic panels use the intended frame/material owner. The corrected v12 Magic and folio-heading clearances remain intact. |
| Dynamic text | Dialogue, messages and confirmation panels enclose their complete live text and choices without placing a small framed island behind a larger content area. |
| Alpha edges | Transparent-center analysis and actual composited views agree. Meaningful red/gray contamination, halos and unexpected opaque rectangles are absent. Near-transparent RGB alone is not a defect. |
| Weathering | Full-resolution grain, cracks, stains and rubbed material remain sharp. No blur filter, tiled wear pattern, repeated ornament or height-based texture enlargement is introduced. |
| Theme and finish | Every material choice persists and works independently of Silver/Crimson. The shared silver frame remains consistent while the chosen material changes. |
| Readiness | Route and theme changes wait for their final frame/material inputs. A stale or partially loaded image is not accepted as a finished screenshot. |

## Evidence and scope

Use actual offline UI captures at the established full and compact viewport sizes, with keyboard and gamepad examples. Review every material for contrast under the common frame, and every distinct frame role for geometry and text clearance. Record the exact executed route/finish/viewport matrix; do not imply unrecorded coverage.

Compare all protected files with the immutable v12 manifest. Check source-alpha bounds and clip polygons numerically, then review the actual composite. Portable native geometry/renderer checks and compiled passive Scaleform validation must use the final promoted artwork and metadata.

Before sealing a release, verify the cumulative ZIP's CRC and every payload hash, reconstruct the exact source from the original base and v12, and check all seven full-source parts against the same final manifest. The seven parts must include each source file exactly once. Keep all v12 release archives immutable.

Offline browser captures, portable C++ tests and compiled SWFs do not establish a Windows DLL build or an actual Skyrim session. Report those limits explicitly.
