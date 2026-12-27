R81 STATIC SOURCE LAYOUT EVIDENCE

Regenerate from the full source root with:
  python authoring/render_source_layout_r81.py

The recorder executes the current R81 production JavaScript SVG painters and
the native FitInventory transform. PNG assets are loaded whole, by reference,
without creating resized or cropped copies. The shipping Roman font supplies
glyph outlines and text widths.

static-inventory-r81.png shows the actual frame, background mask, grids,
equipment sockets, stat frames, sample stat values, navigation, book and
banners. Live character models, portraits, inventory models, animated XP and
context-sensitive footer content are omitted. Empty wells in this static
image do not establish a missing asset in the running mod.

The journal, system and stats images show the common shell, material, selected
tab and content envelope only. They are not full menu renders.

These files are static source evidence, not browser captures, Windows plugin
builds or Skyrim tests. Browser CSS, interactive behavior, frame rate and
Scaleform rendering still need their own environment-level verification.

The JSON reports retain hashes, actual source function names, measured text
widths, source limitations and fixed-grid bounds at four viewport sizes.
Relative image references in the SVG files require this full source tree.
