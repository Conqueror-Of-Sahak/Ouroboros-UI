# R49 verification

| Check | Result |
| --- | --- |
| Reported inventory defects | Reproduced the title and sword overlap, header scrollbar, regeneration icon/text collision, overflowing carry string and incorrect Player portrait in Chromium against R48. |
| Desktop inventory | Checked the actual release HTML in Ultra Silver at 1280 × 720, Silver at 2560 × 1440 and Crimson at 1920 × 1080. All three had positive gaps between the side-by-side title and 40-unit native emblem and the seven dots below, between all regeneration icons, labels and values, and on both sides of the carry count. The character name, level and experience bar shared a left edge, and the compact name cleared the portrait and level line. The Player seal and its separate detail portrait resolved to different assets. |
| Seven connected pages | Cycled through every destination in each material. The same Norse cover remained present across all switches. |
| Portal | Inspected the settled title against the supplied design. All five rows follow the carved edge. Operated Settings, its caption switch, Back, Load and the return to the main menu in each release preview. |
| Motion | Ran the desktop preview with ordinary motion. Checked the four-second title reveal, delayed second line, six-second start prompt, two distinct illuminated caustic frames, the Start handoff and the Load transition. During Start the moonlit material crossfaded over the visible main portal, while the title stayed unmasked. |
| Native artwork | Rebuilt the three affected AS2 classes with MTASC 1.14. Read back every shipped portal layer and all three Journal films. Their bitmap bytes matched the production PNGs. The 3840 × 2160 book cover has a median luma of 20/255 and a 95th percentile of 43/255. |
| Regression scope | Compared the compiled theme and Start Menu tags to R48. Only the three portal classes and the portal artwork definitions changed in those controllers. The shared caustic animation and loading light movies remained byte-identical in every material. |
| Native layout | Recorded full-cover and cropped-header draws at six aspect ratios and sizes. They sample the same coordinates without distortion. The 4K display path preserves the 3840-pixel width. |
| Other checks | 290 JavaScript tests, 26 portable C++ test programs, the native frame/paint and fog command fixtures, plus all 8,640 installer configurations passed. |

The verification environment runs Linux. The compiled Scaleform movies and offline Chromium preview were tested here. The Windows SKSE DLL build and a live Skyrim 1.6.1170 session are still unverified.

## Reproduce

From the project root, run the following. The two browser scripts require Playwright and a locally installed Chromium executable.

```sh
python tests/book_cover_r49.py
python tests/material_portal_r49.py
node tests/portal_r49.browser.cjs /path/to/chromium
node tests/portal_motion_r49.browser.cjs /path/to/chromium
python tests/shared_frame_r48.py
python tests/check_fog_morph_flow.py --imgui tests/fixtures/fog-imgui
```

The optional `--baseline` argument on the material test accepts an R48 full-source ZIP for the byte comparisons. The cover is a UHD texture baked from the 1672 × 941 material painting with separately sampled leather grain. The portal uses the supplied lettering and focus gem on an unlettered plate. The opening exposure transfers only the generated illumination to the base relief to keep every cut and socket registered. Source paintings and their prompts are under `authoring/material-source/r49`. The art exporters, Scaleform compiler entry point and desktop preview builder are `authoring/build_material_r49.py`, `authoring/build_portal_r49.py` and `authoring/build_preview_r49.py`.
