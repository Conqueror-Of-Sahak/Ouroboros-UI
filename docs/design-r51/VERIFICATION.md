# R51 Load screen and portal

The cumulative ZIP can be installed as an overlay after an existing R49 or R50 installation. Choose the matching material. The same ZIP contains the source update at the normal project path.

| Area | Result |
| --- | --- |
| Save selection | The compiled Start Menu still owns seven scrolling entry clips, the live screenshot holder, actor and save metadata, character selection, and the distinct mouse and controller actions. The load panel has a private frame. New Game retains its own original frame. The existing input handlers, frame labels, event records and main-menu timeline actions match R50. |
| Portal nodes | Mouse and keyboard activation light the selected node. The controller’s native accept event still goes through to the game. Load stays illuminated through character selection and load confirmation, Continue retains its own node when it uses the native save list, and Settings, New Game and Quit keep theirs until dismissal. |
| Book and light | The neutral and intro plates are 3840 × 2160 and share registration. The dark leather comes from the approved R49 cover. A new interlaced seal is impressed into the material. The native water movie has the original 96 wave frames, both original timeline layers, their 20-second clock, and a masked reflected instance of that reel for the upper cover. The extra instance is hidden during Loading. The desktop uses the same coverage mask and the same two frames per interpolation step. |
| Measured movement | Compared rendered menu frames at 2.2 and 8.3 seconds. Inside the right-hand book, 45% of the sampled upper area and 61% of the sampled lower area changed by at least two luminance levels. The stationary left portal, title and labels remain crisp. |
| Desktop checks | Tested Ultra Silver at 1280 × 720, Silver at 1920 × 1080 and Crimson at 2560 × 1440. Save selection updates the location and thumbnail caption. Back, character selection, canceled confirmations, held node lighting, intro handoff and the shared inventory frame were exercised. |
| Package checks | Compared the three compiled game materials with the R50 baseline. Validated the full source installer's 8,640 combinations. The update packer checks every output file hash, tests the ZIP CRCs, simulates each overlay material and verifies that applying the source update to either baseline produces the same R51 source index. |

Skyrim supplies actual save screenshots. The desktop preview shows a labeled screenshot well because it has no savegame capture. The game movies were compiled and their records were inspected here. An in-game Skyrim session and a Windows SKSE DLL rebuild were not performed.

## Reproduce from the project root

```sh
python authoring/build_material_r51.py
python authoring/build_portal_r51.py --mtasc /path/to/mtasc --std /path/to/mtasc/std
python authoring/build_preview_r51.py
python tests/portal_r51.py --r50 /path/to/Ouroboros_R50_Full_Source.zip
node tests/portal_r51.browser.cjs /path/to/chromium
node tests/portal_motion_r49.browser.cjs /path/to/chromium
node tests/caustics-r40.as2.cjs
node --test tests/menu-theme.test.cjs tests/inventory-art-r50.test.cjs
python tests/inventory_art_r50.py
```
