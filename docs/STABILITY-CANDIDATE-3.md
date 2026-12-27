# Ouroboros UI — Stability Candidate 3 / Fix 44

This cumulative source update addresses the supplied October 25 screenshots and logs. The Windows SKSE integration has not been compiled or run in Skyrim here. Compiled AS2 artwork and offline verification are included; native navigation, spell capture and frame-rate results remain in-game validation items.

## Evidence inspected

The current upload set includes `GridInventory(3).log`, `OuroborosHUD.log`, `HitchHunter_Report_With_Fixes(7).log`, `crash-2026-10-25-18-30-32.log`, CrashLogger, InfinityUI, CommunityShaders, ParticleWind and DynamicWind logs, and nine Skyrim screenshots from 18:14–18:23. Earlier repair/build messages are historical context, not measurements of this candidate.

| Evidence | Finding | Change / limit |
|---|---|---|
| InfinityUI and Grid logs | Journal URL is `Interface/Quest%5FJournal.swf`; early injection recognized the unescaped spelling only. | Decode the basename before menu matching. Attach early, hide the initial unskinned presentation until the backing/frame are ready, and fail open after 1800ms. |
| System/Journal screenshots | Vanilla white footer, tab arrows, Futura text and visible world under the material. | Opaque Dialogue material, fitted Carolingia text, preserved controller/symbol fonts, carved footer, decorative tab arrows suppressed. MCM's existing font metrics remain. |
| Main-menu screenshot | Large vanilla 3D dragon behind the approved title, small medallion and frieze. | Opaque backing in the authored main-menu movie. Does not replace the background NIF; any engine intro before this movie becomes visible still needs checking. |
| Magic/Effects screenshots | Transparent panels and an indefinitely loading arch. | Opaque material, corrected selected-form loading path, render-target dimensions and bounded capture timeout. Native preview success is not proven offline. |
| Grid navigation diagnostics | Twenty recorded shortcut checks were blocked without recording the blocker. Screenshot stays on Magic after Skills selection. | Transition menu now requests updates; Grid also advances the transition. Explicit mouse tabs may leave stale search focus. New logs name blockers/open/completion/timeout. The old logs do not establish one exact blocker. |
| HitchHunter | Average 24.7 FPS; 1% low 8.0; 0.2% low 6.3; longest hitch about 1455ms. | Performance problem remains real. Do not extrapolate a game FPS gain from the browser tests. |
| HitchHunter stacks | 8087 of 8551 recorded hitch-stack lines mention PrismaUI. Only one explicit OuroborosHUD slow SKSE task is listed, at 5.1ms. | The former native task spam is substantially reduced; browser/render waits remain a strong optimization target. Stack presence and waits do not establish exclusive blame. |
| Crash log | Access violation at `SkyrimSE.exe+0FA912C`, invalid read at `FFFFFFFFFFFFFFFF`, with Scaleform/IMenu-related entries in the stack scan. | No direct Ouroboros DLL fault proves the exact cause. This update does not claim a verified crash fix. |

Passive widgets in the navigation snapshot have flags such as `0x942` and `0x18942`; these do not contain `kUsesMenuContext`. Their presence alone is not proof that they blocked navigation. Unknown interactive menus still block transitions, and actual blocker names are now logged.

The HUD timing sample averages were roughly 0.087ms capture, 0.090ms native UI, 0.080ms serialization and 0.010ms browser send. The 564ms maximum focus-worker wait is a worker-thread measurement, not a measured 564ms game-thread task. Other plugins also appear in hitch diagnostics; no unrelated plugin is removed or blamed. The user's already completed Windswept-off and UI-off comparisons remain relevant.

## PrismaUI research and the applied optimization

The introduction advertises low overhead, but the detailed limitations currently specify CPU rendering, no WebGL and a 60 FPS UI cap. They also warn against large amounts of shadows, filters, gradients and blur. DirectX integration does not mean that this version rasterizes HTML on the GPU.

Primary references checked:

- https://www.prismaui.dev/getting-started/introduction/
- https://www.prismaui.dev/getting-started/limitations/
- https://www.prismaui.dev/api/create-view/
- https://www.prismaui.dev/api/hide/
- https://www.prismaui.dev/getting-started/changelog/
- PrismaUI source: https://github.com/PrismaUI-SKSE/framework
- Magic loader: https://github.com/CharmedBaryon/CommonLibSSE-NG/blob/main/src/RE/I/Inventory3DManager.cpp

The framework's render source performs CPU bitmap work and waits for its renderer in the frame path. This candidate reduces work in our HUD without modifying or replacing PrismaUI. It retains one reusable HUD view and the existing hide/visibility behavior. The separate Dialogue component remains separate; view consolidation would require a larger integration change.

The two orbital energy channels previously projected their flowing textures through 112 triangle clips on every frame. Four PNG ring projections are now generated once from the existing body/glow textures. Runtime animation rotates three texture layers per channel inside the same channel and free-surface clips. The wave solver, volume, camera inertia, flowing blue/green texture, upward orbital current and downward depletion remain. Straight bars retain their existing material mapping. Idle blood can use one image draw; moving blood retains the deformation mesh.

The active timer consumes the latest packet state once, rather than drawing again between ticks. Hidden SVG liquid paths are no longer rewritten while Canvas2D owns the visible liquid. These are draw-work changes, not a new 3D fluid solver. New bounded `HUD liquid rendering` reports measure JavaScript canvas work, excluding the framework's final rasterization, texture transfer and game GPU time.

A controlled Chromium fixture with camera motion measured 142 clips/render before and 30 after for the orb, about 79% fewer. Straight bars remained at 78 clips/render. Both retain active wave energy and stop their solver when paused. Chromium is not Skyrim's Ultralight renderer; no Skyrim FPS improvement is claimed from these counts.

## Native spell preview repair and uncertainty

The uploaded log repeatedly records empty model loads and `models=0`; the screenshots agree that no preview appeared. The prior path passed the MDOB static record. The new typed wrapper passes the selected Spell/Shout form to the CommonLibSSE-NG magic entry point (Address Library IDs 50885/51758), retaining MDOB identification for capture. The pinned CommonLib fork names this shared address differently; the calling convention and zero third argument match, but engine behavior must be checked in Skyrim 1.6.1170.

Capture already uses a bound D3D11 render target, so the old blanket D3D12-proxy warning was misleading. Copy limits now use that target's actual dimensions. Selecting an entry with no model unloads the previous scene. A first-frame timeout stops repeated work and reports the selected/display form IDs, model count and load state. No generated animation substitutes for the native spell preview.

## Scope and compatibility

Crimson and Silver are rebuilt from the existing approved material sources. No new optional mod menu patch or dependency is added. InfinityUI's encoded URL is supported. Native callbacks, including CommunityShaders' added Graphics entry, are retained. Party Sheet's own menu remains separate; prior follower inspection and supported whitelist/blacklist integration are inherited.

The HTML preview contains real production HUD/Dialogue scripts and converted authored artwork, with clearly labelled offline data. Map/Skills test tab handoff and show a native-renderer notice. Native spell particles, real follower capture, exact extracted dragon glyphs, gamepad hardware behavior, Windows DLL linkage and actual gameplay performance are outside browser coverage.

## Verification

The machine-readable results are in `qa-stability-candidate-3/validation.json`. Relevant checks include compiled AS2 assets for both materials, unchanged native main-menu actions, Node behavior tests, portable C++ navigation/transition/font-URL rules and other regression suites, PowerShell input checks, installer combinations, browser previews and liquid workload counts. All Windows-generated test placeholders remain outside this source update.

Build and installation instructions are in `README.txt`. After the Windows build, verify the candidate ID in the logs before comparing results. If a preview fails, `GridInventory.log` now distinguishes selection, first captured frame and timeout. The crash cause and final performance outcome remain unresolved until a new in-game run.
