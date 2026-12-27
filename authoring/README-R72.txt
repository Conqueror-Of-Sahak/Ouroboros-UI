OUROBOROS R72 AUTHORING

Display target: 2560 x 1440 (2K). Existing source pixels, slice coordinates, inventory cell sizes and layout geometry remain unchanged.

Current maintenance commands:
- finalize_game_2k.py: normalize oversized raster/embedded bitmap data without regenerating menu layouts.
- build_repair_r71.py: compile current passive AS2 adapters; requires MTASC and its standard library.
- build_intro_r71.py: build title/main composition from current canonical runtime artwork.
- sync_repair_r71.py: synchronize changed runtime/preview inputs.
- nordic_frame_r71.py: generate shared current frame definitions.
- build_concept_inventory_r62.py, build_concept_world_r62.py, build_reference_navigation_r63.py, build_reference_tooltips_r63.py, build_reference_system_masks_r63.py: rebuild current masks/geometry from retained original references.
- build_book_cover_backgrounds.py: validate and build current book-cover/tooltip asset catalogues.
- restore_water_r70.py: preserve water animation clocks and regenerate current relief receivers.
- build_compass_r70.py: regenerate current compass pieces from runtime source artwork.

Old source masters, generated proofs/captures, retired audio and unsupported whole-release commands were removed. Older-named Python modules remain where current generators import their helper functions. Their obsolete standalone release entrypoints fail with an explicit explanation rather than rebuilding retired layouts. Fonts, upstream menu sources, original current reference artwork and current JSON contracts remain.

No screenshot or proof produced by the old standalone generators represents a verified current running UI.
