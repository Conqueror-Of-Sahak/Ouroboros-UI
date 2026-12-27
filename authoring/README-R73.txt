OUROBOROS R73 AUTHORING

Target: 2560 x 1440. Inventory remains 17 x 14 with 42.25 source-pixel cells.

Current maintenance sequence (run only generators for changed inputs):
1. build_silver_frame_r73.py generates the shared 2048px silver PNG and symbol-only SWF.
2. nordic_frame_r71.py emits current canonical frame lookups and runtime templates.
3. build_concept_inventory_r62.py / build_concept_world_r62.py / build_reference_navigation_r63.py regenerate current source masks and geometry.
4. sync_dialogue_frame_r73.py stages the final shared renderer/atlas and refreshes dialogue asset maps.
5. build_repair_r71.py --mtasc PATH --std PATH compiles the three shared AS2 adapters once.
6. build_intro_r71.py rebuilds the title/main composition from current canonical runtime art when its contour changes.
7. sync_repair_r71.py updates both preview editions and reapplies compact canonical asset paths.

Runtime template sources live in authoring/templates; do not edit generated OuroborosNordicFrame71.as/.h directly.
The new atlas is authored code-native material geometry. Existing supplied scene artwork is preserved and masked by the UI compositor.
Loading lore is intentionally text-only. Do not restore its panel, background or caustic receiver.
Keep the original main-menu material/frame design separate from the shared outer menu frames.

Retained older-named helpers remain dependencies of current builds. Do not run obsolete whole-release generator commands or recreate removed asset banks. Full Windows compilation and actual browser/game visual review remain required; code/geometry tests are not screenshots.
