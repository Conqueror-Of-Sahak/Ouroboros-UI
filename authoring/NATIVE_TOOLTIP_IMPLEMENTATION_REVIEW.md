# Native item tooltip implementation and review

This is a source implementation report. It does **not** claim a rebuilt Windows DLL or an in-game Skyrim validation. The source is edited in the R61 working tree; the verified R60 baseline is preserved separately.

## Implemented behavior

- All five existing rarity bands select their own generated, transparent metal frame. Rarity scoring is unchanged.
- Tooltip interiors use the independently generated dark leather at its authored brightness. Fixed, proportional source corners and sampled continuous rails fit the actual card; no complete frame is stretched, cropped into a background, or tiled.
- A 112-reference-unit model viewport occupies the header beside a readable title. A narrow card stacks the model above its title. Long text scrolls without reducing font size. Extremely long headers participate in the scroll instead of hiding the body.
- The model comes from Skyrim's actual Inventory3DManager inventory-entry loader, using the selected owner, base form, unit UID/signature, worn hand, scope, and owned tile key. The grid icon, cached PNG, and generated artwork are never substituted for a missing model.
- The capture stays entirely on the GPU. One ItemPreview render dispatch runs each frame. Two bounded comparison textures retain actual model renders; the focused comparison card owns the single live engine scene, paced at 24 captures per second. Changing comparison focus switches live scene ownership. This is not two simultaneously animated engine scenes.
- Missing or unresolved selected instances show an explicit unavailable state; pending loads show a loading state. A new selection invalidates its previous capture immediately, and a capture must match its selection generation, source identity, exact base form, new capture stamp, and settled parking.
- The source callback owns the selected InventoryEntryData for its lifetime. On a source change or menu close, ItemPreview retires that callback until the engine reports no pending load. The retained owner reference keeps the inventory owner alive. Engine-owned ExtraDataList objects are borrowed, never deleted by the tooltip.
- Full Details and Compare Equipped are reachable from Item Actions. D-pad up/down scrolls the full text, left/right selects a comparison card, and B closes the detail layer and returns to the existing inventory focus. Normal LT/RT party cycling, right-stick character rotation, Skills Y/F Fit Tree, and optional keyboard paths remain.
- Hover cards now fit above the actual current-page gamepad footer, including the enlarged inventory layout. Both comparison cards keep an eight-scaled-pixel clearance; longer content scrolls with unchanged font and model size. Full Details keeps its separate full-screen focus surface.
- Item Actions now renders outside its own background-disabled scope, so its buttons are actually actionable.
- Companion inventory keeps a 15-visible-row cell size regardless of its total inventory rows. Its real rows remain reachable through focus-to-scroll and mouse scrolling. Its ten equipment sockets publish gamepad targets aligned with the drawn sockets. Existing transfer and equip gating is preserved.
- Modern native inventory typography now uses OUROBOROS_REFERENCE_SERIF.ttf with CAROLING only as fallback. Existing Korean, Chinese, Japanese, symbols, and language-pack glyph merges remain. PlayerHUD fonts are unchanged.
- Locked backpack cells display the existing proportional padlock artwork, retaining all ownership, capacity, and stamina calculations.

## Independent native design review

The arch's exact source socket openings are transformed uniformly into the live hitboxes. The arch image now draws once in foreground after the native actor, before equipment contents; the leather and open-world aperture stay in the backdrop pass. This prevents actor weapons/poses from visually drawing over the metal rim. The arch interior continues to reveal the actual game scene, not an illustration.

The original companion implementation had two concrete interaction/layout defects: it did not publish equipment gamepad targets, and it fitted every inventory row into the visible area (or clipped overflow with zero scroll), causing shrinking or unreachable items. Both are fixed with the existing navigation and pager primitives.

The new primary font follows the same merged font object as existing inventory text, rather than selecting an unmerged secondary font and losing language glyphs. The details model/title rectangles, text-flow areas, and frame corners were independently exercised by the portable geometry tests listed below.

## Owned source files

New files:

- native/GridInventory/src/ui/OuroborosTooltipModelRules.h
- native/GridInventory/src/ui/OuroborosTooltipModel.h
- native/GridInventory/src/ui/OuroborosTooltipModel.cpp
- native/GridInventory/tests/OuroborosTooltipModelRulesTests.cpp
- native/GridInventory/tests/OuroborosCompanionNavigationTests.cpp
- authoring/build_modern_tooltip_header.py

Updated files:

- native/GridInventory/src/game/Inv3D.h
- native/GridInventory/src/ui/ItemPreview.h
- native/GridInventory/src/ui/ItemPreview.cpp
- native/GridInventory/src/ui/IconCache.h
- native/GridInventory/src/ui/IconCache.cpp
- native/GridInventory/src/ui/OuroborosItemTooltip.h
- native/GridInventory/src/ui/OuroborosItemTooltip.cpp
- native/GridInventory/src/ui/OuroborosTooltipArt.h
- native/GridInventory/src/ui/OuroborosTooltipLayout.h
- native/GridInventory/src/ui/Grid.cpp
- native/GridInventory/src/ui/GridMenu.cpp
- native/GridInventory/src/ui/UIRoot.cpp
- native/GridInventory/src/game/OuroborosParty.cpp — only DrawInventory and DrawEquipment; DrawTabs belongs to the native design agent
- native/GridInventory/CMakeLists.txt
- native/GridInventory/tests/OuroborosTooltipLayoutTests.cpp
- native/GridInventory/tests/check_controller.py

## Verification actually performed

These commands were run successfully from the working project root using g++ 13.3, C++20, and warnings as errors:

```sh
g++ -std=c++20 -Wall -Wextra -Werror -I native/GridInventory/src native/GridInventory/tests/OuroborosTooltipLayoutTests.cpp -o /workspace/scratch/78c73c6205a7/tooltip_layout_test
/workspace/scratch/78c73c6205a7/tooltip_layout_test

g++ -std=c++20 -Wall -Wextra -Werror -I native/GridInventory/src native/GridInventory/tests/OuroborosTooltipModelRulesTests.cpp -o /workspace/scratch/78c73c6205a7/tooltip_model_rules_test
/workspace/scratch/78c73c6205a7/tooltip_model_rules_test

g++ -std=c++20 -Wall -Wextra -Werror -I native/GridInventory/src native/GridInventory/tests/OuroborosCompanionNavigationTests.cpp -o /workspace/scratch/78c73c6205a7/companion_navigation_test
/workspace/scratch/78c73c6205a7/companion_navigation_test

python native/GridInventory/tests/check_controller.py
```

Results:

1. Five frame families preserve corner aspect and model/title separation. Paired cards fit seven viewport shapes including 720p, 1080p, 1440p, ultrawide, 4K, 5:4, and 640×480, with multiple UI scales. UTF-8 text, long unbroken strings, and 180-paragraph descriptions retain scroll access.
2. Exact-unit identity, source and capture-stamp matching, parking gates, stale-frame rejection, no duplicate harvest without a new request, 24 fps pacing, and proportional model containment pass.
3. All 1,105 cells of a 65-row companion inventory remain reachable with 15 visible rows. First-row clamps, gear boundaries at three viewport sizes, and re-entry from equipment to the visible page pass. Player-only Quest/Keys targets remain absent from companion navigation.
4. The extracted production controller translator passes the existing remapping, cancellation, click, modal, repeat, rotation and tab tests, plus new Full Details capture/navigation, held-button modal handoffs and Skills Y/F tests. The new test caught and fixed a focus jump when B closed Details with D-pad still held. A separate native design review caught and fixed a stale player-only focus index after returning to the same companion.
5. A final 2K visual review found the gold hover card covering the gamepad action rail. Its native placement now uses the actual footer boundary. The regression covers all five tiers, single/paired cards, five viewport shapes and four text scales, and checks both footer clearance and unchanged model/font/corner scale.
6. Generated TooltipArt metadata compiles with the portable layout tests. It was regenerated after the final fine-grain material manifest update.

These tests exercise portable geometry, flow, identity, and navigation logic. They do not execute ImGui/D3D, engine addresses, asynchronous Skyrim jobs, SKSE input, or the complete Windows plugin.

## Upstream ownership evidence

The project pins CommonLibVR commit `0e167dd4c3981d586a53953e2c1a608e2c4ccedf`. These exact source files were retrieved and inspected, without changing the dependency:

- https://raw.githubusercontent.com/alandtse/CommonLibVR/0e167dd4c3981d586a53953e2c1a608e2c4ccedf/src/RE/I/InventoryEntryData.cpp
- https://raw.githubusercontent.com/alandtse/CommonLibVR/0e167dd4c3981d586a53953e2c1a608e2c4ccedf/include/RE/B/BSSimpleList.h

InventoryEntryData's copy constructor creates list nodes containing borrowed pointers. Its destructor deletes the list container, and AddExtraList appends a borrowed ExtraDataList pointer. BSSimpleList destroys its pointer-valued nodes, not the objects they point to. This establishes that releasing the owned wrapper cannot delete the actual inventory unit's extra data.

The native update entry point and its existing address pair are corroborated by:

- https://github.com/CharmedBaryon/CommonLibSSE-NG/blob/main/src/RE/I/Inventory3DManager.cpp
- native/GridInventory/src/game/Inv3D.h — the supplied baseline already documents the distinction between the fast icon loader and the long-lived inventory-entry loader.

No proof of synchronous copying by Skyrim's internal load job was available. The implementation therefore retains the entry across the entire pending asynchronous load instead of assuming it is copied before the function returns.

## Remaining native integration gates

1. Build the full Windows plugin against its pinned dependencies, Windows SDK, SKSE headers, and actual target runtime. The Linux environment used for this work does not provide that toolchain. An unchanged existing DLL does not contain these source changes.
2. In game, hover and open Full Details for every rarity with: plain and enchanted copies of the same base form, tempered items, poison, worn left/right items, follower-owned items, model-less forms, and modded NIFs. Confirm the selected instance and live effect correspond to the actual item.
3. Change selection rapidly while a model loads; close, reopen, switch to spells, open a book/console, and compare two items. Confirm no stale mesh, duplicate source ownership, model flash in the game world, or stuck input. The callback lease must remain alive until the load drains.
4. Explicitly test Drop/Transfer/script removal while a preview is loading. The wrapper lifetime is owned, but ExtraDataList remains engine-owned as in CommonLib's inventory copies; this lifecycle edge still requires actual engine evidence. No unsupported deep-copy destructor scheme was invented.
5. Check D3D alpha/lighting with Community Shaders and ENB variants, animated enchantment effects, transparent NIF materials, window resizing/device recovery, and missing/corrupt models. The new code guards device changes and reports unavailable states; those guards have not run in Skyrim here.
6. Validate gamepad A/B/View, held navigation across modal changes, full-description scrolling, comparison focus, LT/RT party cycling, right-stick rotation, and companion equipment across a multipage inventory. Verify interactions in the native runtime, not only in the browser preview.
7. Review actual in-game screenshots at the target 2K resolution and a narrow/ultrawide display. Portable geometry tests cannot prove GPU raster sharpness, native font metrics, pose clipping, or engine compositing.
