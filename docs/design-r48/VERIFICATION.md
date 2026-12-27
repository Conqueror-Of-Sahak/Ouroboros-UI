# R48 verification

| Check | Result |
| --- | --- |
| Common desktop window | All 42 directed switches among Inventory, Magic, Perk Tree, Map, Journal, General Stats and System reused the same host, frame canvas, header and fitted bounds. |
| Common native window | Both render owners submit the same window ID and frame function. The production draw function produced the same rail coordinates, thickness and protected paint range for every page at six sizes, including 5:4, ultrawide and 4K. |
| Local transitions | A DOM paint recorder exercised an equal rebuilt row, an added row and a removed row. Only the added and removed paint received a mask. A second switch with equal content produced no mask or outgoing copy. |
| Native fog | The C++ renderer ran against the D3D11 command recorder. Checks covered the outgoing hold, paired old and new captures, the unchanged-pixel shader mode, independent paper and navigation, fast retargets, resize, a simulated GPU failure and 100 settled frames. |
| Journal | Read back all three shipped AVM1 controllers. The scoped exit and shortened paper were present and their jump destinations resolved to instruction boundaries. The AS2 lifecycle fixture exercised both a connected-menu handoff and a full exit. |
| Artwork | The supplied Inventory painting, its source master and runtime copy have identical SHA-256 digests. Checked eight icon alphas and small sizes, and recorded 42 header draws with one painting, seven dots and the correct active state. |
| Release checks | 289 JavaScript tests and 26 portable C++ test programs passed. The preview audit parsed 171 scripts and resolved 1,324 art references. All 8,640 FOMOD configurations passed source validation. |

The native tests use recorded renderer calls and typed platform fixtures on Linux. A Windows DLL build, Direct3D shader compilation on a real driver and a live Skyrim session remain to be verified. Map, native Skills and Journal keep their respective Skyrim content and input owners. The common window and rail are supplied by the mod across these handoffs.

## Reproduce the focused checks

Run from the extracted source root with Python, a C++20 compiler and Node.js.

```sh
python tests/shared_frame_r48.py
python tests/check_fog_morph_flow.py --imgui tests/fixtures/fog-imgui
python authoring/build_journal_handoff_r48.py --check
python tests/painted_navigation_r47.py
node --test tests/shared-window-r48.test.cjs tests/unified-r44.test.cjs
node tests/action-gate62.test.cjs
node tests/audit_preview_r45.cjs
```

Open `PC-Preview/START.html` for the offline preview in each material. The native build and FOMOD packaging instructions are in `README-R48.txt`.
