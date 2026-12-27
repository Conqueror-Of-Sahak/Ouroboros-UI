Current Fix50 font and art pipeline: see FIX50-IRONBOUND-AND-MIST.txt at the source root.

FIX39 CURRENT PREVIEW / LABEL TOOLS

Run bake_fix39_labels.py for the Inventory and Magic engraved labels.
update_preview39.py upgrades the bundled Fix38 previews once.
qa_fix39_controls.cjs checks the current preview; capture_preview39.cjs and
capture_fomod39.cjs refresh screenshots and all 13 installer previews.
Older build instructions below are historical authoring notes.

OPTIONAL INTERFACE AUTHORING TOOLS — FIX 33 / 2K

The Windows native builder uses the included authored SWFs and textures; it
does not need these authoring tools. Python 3, Pillow, numpy and fontTools are
required only when regenerating the authored assets. mtasc and swfmill are
also needed when rebuilding the ActionScript controller or embedded fonts.

ARTWORK PIPELINE
1. Run build_materials.py to export the current housing-derived materials and
   approved HUD source artwork at a 2048-pixel maximum edge. Logical texture
   metrics remain independent of physical PNG resolution.
2. Run build_theme.py with --mtasc, --std and --swfmill paths to rebuild the
   live menu controller, font library and visual skin assets. For artwork
   alone, without recompiling controller/fonts, use:
     python -c "from build_theme import build_assets; build_assets()"
   Run build_quest_emblems.py for its eleven category glyph timelines/gallery.
3. Run build_movies.py for the main/loading movies. startmenu_layout.py and
   loading_layout.py preserve native actions while updating authored geometry.
4. Run build_material_variants.py after the default material is complete.
   CRIMSON SILVER uses identical controls, timeline actions and placements.
5. From the kit root, run build-tools/make_fomod.py and
   build-tools/validate_package.py to regenerate/check the installer graph.

Art.frame supplies the thin connected perimeter and housing-style corner
caps; the panel surface is dark marble. Art.plaque supplies the housing-derived
button design. Art.legacy_frame retains the accepted XP slice coordinates.
Legacy texture filenames remain compatibility aliases for current material
pixels; their old names do not mean the old vine/leather art is still used.
The portrait housing uses its pointed arch and clipped transparent opening.

VALIDATION
Run validate_movies.py, validate_startmenu_layout.py and
validate_loading_layout.py after changing movie artwork or positions.
swf_preview.py exports main/load/settings/confirmation SVG proofs from the
compiled movie data. These are artwork/layout evidence, not Skyrim captures.
Original upstream SWFs are rebuild inputs only and are never installed.
Native actions, exports, control owners and instance names must be preserved.
No dialoguemenu.swf or dialogue input handler is replaced by the skin builder.

COMPLETE PREVIEW
After all default artwork, SWFs and production web views have been refreshed,
run from the kit root:
  python authoring/build_preview.py preview/Ouroboros_Fix_33_Preview.html
The first Fix33 build can use the complete Fix32 HTML as its source instead.
The updater retains all eight scenes/controls, exports every visual skin,
loads production HUD/dialogue sources, and refreshes the native X palette.
package_preview.py and optimize_preview.py produce local preview derivatives;
they do not reduce the installed textures below the 2K export policy.
The native-menu scenes remain HTML simulations. Neither the preview nor the
static proofs establish Skyrim performance, controls or runtime compatibility.
