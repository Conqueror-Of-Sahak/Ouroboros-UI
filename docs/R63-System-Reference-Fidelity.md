# R63 System reference-fidelity pass

## Scope and status

This pass changes Main / Load, General Stats, System Load, Mod Configuration, Loading and Confirmation. The original 1672 × 941 images in `authoring/reference-concepts-v2` remain the visual authority. It does not modify the frozen R62 tree, package a release, or claim that the installed Skyrim menus have been visually verified.

The browser results are captured at 1672 × 941 in `docs/qa-r63-system`. These are rendered, interactive preview screens with offline fixture data. Native save selection, loading, character filtering, MCM option ownership, confirmation callbacks and the loading model remain their existing owners in the ActionScript source.

The required native per-save row thumbnail and extended row identity provider is still missing. That is an implementation gap, not an optional enhancement. The real selected-save screenshot holder is preserved. Browser fixture images and metadata are not inserted into native save rows.

## What changed

The six menu families retain the original sculpted perimeter, ornaments, relief, separators, background material and fixed captions. Large rectangular replacement wells were replaced with glyph-shaped masks around mutable lettering. Quiet source samples show only through those glyph holes, at source texture scale where the sample permits. Original source PNG bytes are unchanged. Whole frames are neither tiled nor stretched nonuniformly.

Main keeps its curved plaque, original logo and fixed action captions. Its Load panel has the original center scrollbar, four visible rows, original 462 × 103 selection bevel and measured screenshot/detail regions. Actual save and character selection still drive the panel. The alternate Characters list uses a continuous authored dark surface because the approved screenshot supplies only the Saves state; it retains the original outer Load-panel chrome.

General Stats restores all eight visible fixture rows, their original vertical spacing, the sidebar origin and original label artwork. Live values remain independent fields. Other categories still render their actual live content.

System Load restores the original row and selection proportions. A leftover `.r55-save-rail` created a second, thin scrollbar beside the approved sculpted rail; it is now hidden only on this route. The original rail tracks the actual scroll position. The older footer hairline and enlarged focus transform are also retired within the owned routes.

MCM keeps the source ornament, labels, checkbox plates and slider rail. The actual checkbox and range inputs retain state and callbacks; the source thumb follows the current slider value.

Loading retains the original separate level, location and lore containers. The lore body owns its scrolling region, so the measured three-line example no longer clips its last word. The source ring replaces only passive spinner artwork. Native loading timing, model ownership, progress timeline and hand-off remain unchanged.

Confirmation retains the original frame and focus ornament, with separate live headline, body and choices. Native messages with more than two choices retain all choices and use the scalable frame treatment. The browser confirmation uses the original route callbacks.

## Measured geometry and typography

All rectangles below use the 1672 × 941 source coordinate system. The native transform is uniform `720 / 941`; no corner or frame is independently stretched. Browser full-screen scaling can introduce subpixel rasterization and approximately one source pixel of edge rounding.

| Element | Source geometry or metric | Current implementation |
| --- | --- | --- |
| Main Load shell | `[535, 170, 935, 585]` | Same measured rectangle and original silhouette |
| Main list | `[557, 291, 462, 392]` | Same; 100-pixel row stride |
| Main selected row | 462 × 103 | Original source bevel at its original size |
| Main center rail | `[1029, 292, 22, 389]` | Original source rail, live scrolling thumb |
| Selected save image | `[1080, 292, 360, 177]` | Same; selected actual owner retained in native |
| Stats shell | `[128, 107, 1417, 761]` | Same source plate |
| Stats row tops | 270, 329, 386, 442, 498, 553, 608, 661 | Same; 49-pixel hit heights, no row overlap |
| System shell | `[142, 108, 1387, 784]` | Same source plate |
| System list | `[542, 207, 903, 507]` | Same viewport, 6-pixel top padding to preserve bevel |
| System selection | `[540, 207, 902, 54]` | Same source artwork; no clipping at the top |
| MCM shell | `[152, 111, 1367, 761]` | Same source plate |
| Loading lore plate | `[782, 260, 764, 438]` | Same source plate |
| Confirmation shell | `[489, 284, 691, 304]` | Same source silhouette and chrome |

The System family now has a separate measured live-text face, **Liberation Serif**, aliased as `OuroborosConceptSystemRoman` in the browser and `Ouroboros System Reference` in Scaleform. This does not change the separate DejaVu face used by the tooltip / Inventory work. Fixed captions remain literal source artwork.

| Text measurement | Approved-source estimate | Live System face |
| --- | --- | --- |
| `Save 118 — Whiterun` | Approximately 212 source pixels of ink | 24-pixel face, 214-pixel font advance |
| `Autosave 117 — Dragonsreach` | Approximately 271 source pixels of ink | 21.5-pixel face, 269.7-pixel font advance for the smaller reference row |
| Main row metadata | Approximately 20-pixel apparent source height | 20-pixel face |
| Main right-hand values | Measured detail positions | 22-pixel face |
| System save rows | Source line rhythm 41.5 pixels | 32-pixel face on that rhythm |
| Loading body | Three lines at 48-pixel rhythm | 42.5-pixel face, 48-pixel line height |
| Confirmation | Measured original hierarchy | 60-pixel headline, 37-pixel body, 43-pixel choices |

The generated reference contains inconsistent individual letterforms and row metrics. Matching these live fonts is a measured approximation, not a claim that dynamic text is pixel-identical. Static captions, frames and ornaments retain the original source pixels.

The browser Loading body is 660 source pixels wide; the native body is 650. The 10-pixel browser allowance accommodates Chromium's actual glyph advance without cutting the final word. Long lore remains scrollable. The preview XP bar displays the real fixture ratio of 700 / 1000, or 70%; the reference drawing shows a different apparent fill and wave pattern. The native 140-frame progress timeline has not been altered.

## Verification performed

The focused browser run used local Chromium with ordinary file security, a 1672 × 941 viewport and gamepad prompts. It reports **14 functional checks passed and zero page errors**. The checks cover:

- All four approved example save titles fitting their fixed fields.
- Selection changing the corresponding save image and details; extended save rows retaining their own metadata.
- Opening Characters and returning to the actual save list.
- All eight General Stats rows fitting without footer collision and category navigation remaining live.
- MCM checkbox state and slider value / thumb movement.
- Loading having independent text and spinner owners, no menu navigation, all three example lines visible, and the next-tip control updating the actual text.
- Confirmation's separate live fields, retired old frame and existing No callback.

An additional focused scrollbar regression check passes: the old thin rail is absent, the approved source scrollbar remains visible, and the route has zero page errors. The final `system-load.png` includes this correction.

The glyph-mask verification covers **30 groups**. Every group reports zero bright source lettering pixels outside its removal geometry, identical decoded browser / AS2 polygons, and unchanged source-image hashes. This includes small punctuation that the initial connected-component threshold missed.

All **eight staged regular / italic font copies** match their recorded SHA-256. The native font append was tested on a temporary library twice and is idempotent; it adds 2,321 regular and 2,329 italic glyphs while retaining the global reference face. The parent build owns the final combined font library and all final runtime copies.

Evidence files:

- `docs/qa-r63-system/interaction-results.json`
- `docs/qa-r63-system/scrollbar-verification.json`
- `docs/qa-r63-system/glyph-mask-verification.json`
- `docs/qa-r63-system/font-verification.json`
- `docs/qa-r63-system/main-load.png`
- `docs/qa-r63-system/stats.png`
- `docs/qa-r63-system/system-load.png`
- `docs/qa-r63-system/mcm.png`
- `docs/qa-r63-system/loading.png`
- `docs/qa-r63-system/confirmation.png`
- `docs/qa-r63-system/characters.png`

## Native boundary and remaining gates

The verified upstream Main save entry exposes `textField`, `SaveNumber` and `SelectionHighlight_mc`. The list exposes the real entries, selected index and scroll position. The selected screenshot and right-hand metadata belong to existing native objects and are preserved. No verified per-row screenshot / race / level / play-time join was found. A genuine provider must expose those values using stable save identity before the native rows can reproduce the full approved three-line thumbnail design. No placeholder URL, repeated screenshot or fixture metadata is used to disguise that gap.

The detailed native evidence remains in `docs/R62-System-Native-Boundary.md` and `docs/R62-Save-Thumbnail-Provider-Gap.md` in this source tree. Those documents describe the owner APIs; their R62 filename does not imply that the R63 font and mask corrections were already tested in game.

Windows Skyrim / Scaleform, actual save thumbnails, hardware gamepad behavior, native mod-option layouts and native loading-model composition are not runnable in this environment. The parent still needs to perform the combined AS2 compilation, font-library copy, preview synchronization and portable source suite. An installed-game smoke test and screenshots against the same references remain required before claiming in-game visual equivalence.

## Integration contract

Owned browser changes are in `PC-Preview/concept-system-r62.js` and `.css`. The final CSS scrollbar correction requires the parent's normal preview sync.

Native owners are `OuroborosMainLayout61.as`, `OuroborosMainMenu.as`, `OuroborosLoadingLayout61.as` and `OuroborosConceptSystem62.as`. Generated mask data is split across `OuroborosSystemGlyphs63.as` and six `OuroborosSystemMask*63.as` classes. `build_reference_system_masks_r63.py` is the reproducible source for those masks.

The font contract is machine-readable in `authoring/reference-system-font-r63.json`. Required files in each of its four owners are `ConceptSystemRoman-Regular.ttf`, `ConceptSystemRoman-Italic.ttf` and `ConceptSystemRoman-Font-License.txt`. Run `authoring/embed_system_font_r63.py` after the global reference font builder and before copying the resulting `fonts_reference_r37.swf` to override owners. Live System fields set `__crConceptFace63` to the embedded family; the shared ThemeLive guard now honors that marker.

The complete geometry is recorded in `authoring/concept-system-r62.json`, revision R63. No package was created by this pass.
