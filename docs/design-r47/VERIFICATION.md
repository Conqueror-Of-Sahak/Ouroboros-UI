# R47 verification

| Check | Result |
| --- | --- |
| Inventory reference integrity | The uploaded file, original master and game texture are byte-identical |
| Production header | Recorded the native draw function in all seven states at six display sizes from 1280 × 720 through 3840 × 2160, including ultrawide and 5:4. Every state draws one centered painting, seven round dots and the correct neighbours. Clicking the next dot requested the expected destination in all 42 draws |
| Art exports | Checked eight transparent PNGs at 24, 29, 36, 48 and 64 pixels. The Player seal has an open center at every size. Verified the four new runtime exports reproduce identical bytes |
| Desktop input | All 284 JavaScript tests passed. Direct dot selection, keyboard, controller-label changes, wraparound, focus and modal gating passed |
| Portable native suite | All 26 native test programs passed. The additional renderer fixture exercised art fitting, historical inventory placement, capacity and overflow |
| Preview integrity | Parsed 168 inline scripts and resolved 1,324 local art references across the three materials |
| Installer | The source FOMOD validator checked all 8,640 option combinations |
| Magic and pause | Checked the nine R46 school/utility cells, 12 material movies and three compiled selection routes |

The Windows DLL build and a live Skyrim session still need a Windows game environment. The resolution and input checks above use the real renderer with recorded drawing calls and the desktop preview modules.

## Run the focused checks

From the extracted project root:

```sh
python tests/painted_navigation_r47.py
node --test tests/design-r45.test.cjs tests/unified-r44.test.cjs tests/menu-interiors-r46.test.cjs
node tests/audit_preview_r45.cjs
```

For a visual comparison at larger scale, open `Ouroboros_R47_Menu_Icons.png`. For direct navigation, open `PC-Preview/START.html` and choose any material or menu.
