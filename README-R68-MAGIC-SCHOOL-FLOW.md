# Oroboros / Ouroboros UI — R68 Magic School Navigation & Pedestal Source Overlay

This is an editable source overlay for the **complete R64 source with cumulative R67.1 already applied**. It is NOT a compiled Windows mod ZIP. Extract the ZIP at the same level as RUN-ME.bat, overwriting matching files. Then run RUN-ME.bat in Windows to compile and package. The internal build identity deliberately remains R67 to avoid mismatched FOMOD metadata and PowerShell version guards; R68 names the source-level behavior overlay.

## In-game controls (Magic Menu)

* Enter MAGIC -> focus starts on Schools (Destruction highlighted).
* D-pad Up / Down -> changes highlighted school in visual top-to-bottom order.
* A (or click school) -> opens that school's filtered spell list and moves focus to Spells.
* D-pad Up / Down or left stick Up / Down -> walks the spells within the chosen school. The spell list is never controlled by left/right D-pad arrows.
* B (or Escape) with Spells focused -> returns to Schools, without closing the menu.
* B (or Escape) again from Schools -> closes the entire inventory/menu.
* A on selected spell -> previous equip behavior; LT/RT continue to equip hands when spells are focused.
* Popups first -> B closes the top popup before either Back action; inventory hotkey continues to close the overall menu directly.
* Mouse click in a school row also enters its spell list. When switching top-level tabs away and back, Magic begins at Schools again.

## Right-side spell preview

The right-hand preview uses Skyrim's actual `Inventory3DManager` / `OuroborosSpellPreview` capture code. Static illustrated fallback is removed from the native render path. When Skyrim has not loaded a live effect, a small "Loading 3D preview..." or "3D preview unavailable" message appears. Preview fixtures cannot render the engine's 3D models and say so plainly.

## Character rock platform

A transparent extracted/reconstructed top surface from the project's older approved rock-pedestal reference sits beneath the live Inventory character, using an additional underlay sprite. No character art or baked boots are part of the sprite; the original HUD and actor model are unchanged.

## Verification

* R68 portable structural/logic checks: 25 / 25 passed.
* R68 native-independent C++ Back navigation and school-order test: passed (Linux C++20 smoke).
* R67 portable regressions: 27 / 27 passed.
* Original R64 files missing: 0. Protected HUD modifications: 0.
* Native Windows DLLs and a real Skyrim rendering/input test **were not run**. Confirm gamepad bindings and live spell-model coverage in the actual game before treating this as an in-game-certified release.

## Note

Keep your previously extracted R64 + R67.1 source intact and overlay this hotfix. An optional R68 cumulative source patch combines R66-R, R67, R67.1, and the R68 changes for a clean original R64 source.
