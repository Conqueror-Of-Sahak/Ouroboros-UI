# Ouroboros UI — Stability Candidate 1

This is a repair candidate for Skyrim 1.6.1170. It has not been compiled with the Windows toolchain or tested in Skyrim. `qa-stability-candidate-1/validation.json` is the current verification record; older Fix-number reports describe earlier revisions.

The user's test with Windswept disabled and the UI enabled remained poor. Removing the UI as well produced recorded averages of 26–35 FPS and 1% lows of 11–21 FPS, compared with 13 FPS and a 2 FPS 1% low in the earlier UI-enabled run. These are different gameplay samples, not a controlled benchmark. They strongly implicate this UI package in the major regression but do not identify one function as its sole cause.

## Changes

- **Dialogue:** a local presentation state replaces repeated synchronous visibility queries. Hide work occurs once per transition. The worker no longer queues game/UI work while conversations are closed; the menu-close event still schedules the final hide. Active conversations retain their updates, native subtitle handling and portrait capture.
- **Journal:** the theme performs its initial tick during construction, reacts to a replaced journal fader, and avoids attaching a redundant root backing when the actual fader exists. Native row/button callbacks style the affected object without forcing another full scan. Structural list updates still request a scan.
- **Liquid:** each simulated surface revision is drawn once. An identical native packet cannot redraw the moving wave between solver ticks. Resolution, wave solver settings, artwork, luminosity, current direction and pause behavior are unchanged. This remains a 2D surface simulation, not a 3D volume solver.
- **Dialogue art:** choices have an opaque backing. The speech panel is opaque and the uncaptured portrait well contains no emblem. The Silver override uses the same behavior with its own artwork.
- **Branding/build:** product paths, plugin names, font name metadata and installer captures use Ouroboros UI. Font glyph bytes and original legal notices are retained. The launcher and builder agree with the current installer archive/version. The six installer groups and material allowlist are validated before native compilation.

## Verification

207 Node tests, 26 portable C++ test executables and 20 FOMOD tests passed. The FOMOD tests exercise all 96 combinations and the shipped PowerShell validator. A separate preflight validates the actual source installer, all 170 supplied non-DLL runtime inputs, launcher/archive agreement and PowerShell syntax. Five game-font outputs are produced by the Windows build from the user's game archive.

The ActionScript 2 controller was compiled. The Crimson and Silver dialogue movies were rebuilt. Both browser previews passed texture/containment and active-slosh duplicate-packet checks, settled blood and continuing magical currents, paused flow, captured/empty/restored dialogue portraits, quest tracking, arrow removal, manual input prompts, magic/shout/effect navigation and supplied audio checks. Browser automation checks are not a substitute for the Scaleform or SKSE runtime.

Windows native compilation, first-frame journal appearance, actual gamepad routing, real captures and game FPS are unverified. Source navigation still maps Back/View to Inventory and Start to Journal. This candidate adds evidence for the reported routing failure rather than claiming it has been reproduced or resolved.

## Installation and diagnostics

Follow `../START-HERE.txt`. Extract to a fresh folder, build, then install the resulting FOMOD as a replacement for all previous entries for this UI. Keep the base Grid Inventory dependency enabled underneath the integration. The kit contains no old runtime DLL presented as a new build.

Use the same setup that was stable with this UI disabled when checking the candidate. The useful comparison is whether adding the rebuilt UI restores the large FPS drop, stalls, delayed journal or incorrect Back/View action. There is no need to repeat the earlier Windswept-only test.

Current diagnostic logs are `GridInventory.log`, `OuroborosHUD.log` and `OuroborosDialogue.log` in the usual SKSE log directory. Journal metadata is capped at 64 messages per movie, with at most eight timing messages. Shortcut diagnostics are capped at 20 presses per process and omit menu/quest text. `MenuTheme/Diagnostics` in `OuroborosUI.ini` and `Controls/Diagnostics` in `OuroborosMenuControls.ini` can disable them.

For a targeted follow-up if needed, restart the game after changing a component switch: `[Layout] Enabled` in `OuroborosHUD.ini`, `[Dialogue] Enabled` in `OuroborosDialogue.ini`, or `[MenuTheme] Enabled` in `OuroborosUI.ini`. These are component bypasses, not a claim that disabling one supplies the final fix.

## Scope still pending

This candidate preserves the recovered Fix42 menu, audio, carry-slot and quest implementation. Its existing journal/MCM adaptation and Compass Navigation Overhaul/InfinityUI quest-list artwork remain. It does not add a new RaceMenu, UIExtensions or Modern Wait Menu patch. The broader remaining-menu skin pass and additional automatic patch detection are pending; they are not represented as completed by these tests.
