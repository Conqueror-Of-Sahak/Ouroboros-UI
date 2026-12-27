R16.1 corrects the central spell-preview frame from the marked reference.

The outer frame bounds are square at the former arch centre (919,599) in
reference coordinates. Native drawing uses RasterFrame at those exact bounds,
not RasterContentFrame, which expands content unequally on the two axes.
The preview image and backing are fitted within the carved housing lip.

The current Ultra Silver, Silver and Crimson PC previews replace their own
old arch DOM with the same square-frame geometry and installed material.
Category changes keep that frame DOM stable; active effects use no model frame.

Geometry/native header checks and browser render checks passed. Browser
validation covers local-file startup, all seven preview-bearing categories,
four window sizes per material, original side-panel widths and decoded frame
textures. Chromium: 153.0.8010.0. Native geometry checks cover six
resolutions. This does not constitute a Windows DLL build or Skyrim test.
