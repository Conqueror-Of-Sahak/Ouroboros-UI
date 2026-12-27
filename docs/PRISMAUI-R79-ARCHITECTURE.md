# R79 rendering ownership and PrismaUI integration audit

This is a source and official-documentation audit. The current correction keeps one fixed shell and tab geometry across the real native/Scaleform menu routes. **Inventory has not been ported to PrismaUI.** No passive Prisma shell, browser route bridge, or mixed-compositor ownership switch was implemented during this audit. The offline `PC-Preview` is a separate preview and is not a deployed Skyrim Prisma view.

## Current rendering owners

| Surface | Current runtime owner | Relevant source |
| --- | --- | --- |
| Backpack, party inventory, equipment, Magic, Active Effects, custom Skills/Perks | GridInventory's custom Skyrim menu, ImGui/DX11 UI, real engine inventory and model services | `native/GridInventory/src/ui/GridMenu.cpp:166–230`; `UIRoot.cpp::DrawOuroborosMainWindow`; `OuroborosPages.cpp` |
| World Map | Real Skyrim `MapMenu`; the Scaleform adapter masks the exterior and fits the original footer; native navigation supplies shared tabs and excludes presses on covered map areas | `OuroborosMenuController.cpp::ShowScreen`, `NavigationMenu`, `DrawTopTabs` |
| Journal, General Stats, System, MCM | Real Skyrim `JournalMenu` and its Scaleform/SkyUI content; native controller tracks the selected page and MCM state | `OuroborosMenuController.cpp::UpdateJournal`, `OwnJournalFrame`, `QueueJournalPage`; `_root.__OuroborosConceptSystemRoute62` |
| Externally opened vanilla Skills | Real Skyrim `StatsMenu`, recognized as the Skills tab by the navigation overlay; the normal Ouroboros Skills destination uses custom Grid content | `OuroborosNavigationRules.h:45–46`; `OuroborosMenuController.cpp::OnMenuEvent` |
| Item actions and model inspection | Native modal owners, not independent tab routes | `UIRoot.cpp::DrawConceptActions62`, `DrawInspect` |
| Hover / Full Details | Native content layout and frame painter; real native item model for Full Details | `OuroborosItemTooltip.cpp`, `OuroborosTooltipContent79.h`, `OuroborosTooltipModel.cpp` |
| HUD | A real PrismaUI view, with native state capture and portrait/model support | `native/OuroborosHUD/src/main.cpp::OnDOM`, `UpdateUI`; `runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD` |
| Dialogue overlay | A real PrismaUI view; Skyrim owns dialogue, choices, state and native subtitle suppression | `native/OuroborosDialogue/src/main.cpp::Update`, `OnMessage`; `runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue` |

`OuroborosNavigationRules.h::IsGrid` includes Backpack, Spells, Effects and Skills. `IsNative` means Map in this routing model. General Stats is a Journal page, not Skyrim's similarly named `StatsMenu`.

Preview ownership also differs by route: `concept-world-r62.js` handles Magic, Perks, Map and Journal; `concept-system-r62.js::pauseMode/installPause` handles General Stats, System and MCM. Its main-menu, loading, message and popup installers are separate surfaces. Their fixture records, map scenery and HTML should not be mistaken for deployed native integrations.

## Render, input and lifetime constraints

1. **Native rendering is ordered deliberately.** `GridMenu.cpp::PostDisplay` prepares and renders live spell/item models, harvests the frame, then calls `UIRoot::Render`. That render uses a background prepass, the live player/portrait passes, foreground content, modal windows, Full Details and the cursor. The tab renderer also clips against visible modal rectangles. A browser layer placed above everything could paint over a tooltip, confirmation or cursor; below everything it could be covered by native/Scaleform backgrounds. Prisma `SetOrder` only orders Prisma views and does not establish its position relative to those native passes.
2. **Navigation already has an authoritative state machine.** `OuroborosMenuController.cpp::Request/Tick` handles deferred content transitions, close/open handoffs, timeout/abort, and native Journal page readiness. `HighlightedTab` includes pending handoffs. `NavigationMenu` keeps a ticking owner alive while one Skyrim menu closes and the next opens. A new JS router must not independently open menus or infer the route from the most recently closed menu.
3. **Input stays with the real menu.** `MenuController::InputFilter` temporarily filters only the engine `MenuControls` event list and restores it. `Wheeler.cpp:1900` installs that filter. The passive navigation menu has no input context, pause or cursor flags; native hitboxes and gamepad bindings remain active. Capturing browser focus would change this ownership.
4. **Pause is an existing native policy.** `GridMenu.cpp::Creator` uses depth 11, cursor/menu-context flags and the user's `!nopause` setting. `AdvanceMovie` ticks deferred work while paused without double-pumping the unpaused game update. The navigation overlay has depth 100 and no pause ownership. Prisma `Focus`/`Hide` must not become a second pause policy; documented `Hide` automatically unfocuses and releases its pause.
5. **A persistent shell must span the entire menu session.** Create one view, preserve it during tab handoffs, and use Show/Hide at menu-session boundaries rather than recreate it per route. Loading/new-game/character-selection resets must invalidate queued work. Temporary suppression such as a book or confirmation must follow the existing menu/modal policy. `main.cpp::Setup/ResetSession/InvMenuSink` and `MenuController::Reset/OnMenuEvent` are the corresponding native lifecycle points.
6. **Geometry must come from one native contract.** `UIRoot.cpp::SyncDisplaySize` uses the engine render-target size to handle borderless/upscaled rendering. Browser CSS dimensions cannot be assumed identical. The shared shell, content fits, native tab hitboxes and any future browser geometry must use the same viewport, scale and coordinate transform.

The existing HUD demonstrates hidden-until-ready creation, DOM acknowledgement, revision/epoch checks, coalesced updates and immediate stale-state suppression (`main.cpp:919`, `1143`, `1172`, `1352`). Its background focus-query worker has explicit process-lifetime protections because public focus queries cannot be cancelled. A passive shell need not introduce that worker or any focus query. The HUD's `OuroborosHUD_GetMenuStateV1` compatibility export only reports 0/1/2; it is not a route or geometry bridge.

## Smallest future Prisma integration

A passive, transparent, persistent **chrome-only view** is narrower than an inventory rewrite: it could display the supplied outer frame and tabs while native controls, models, action execution and audio remain authoritative. This is a proposal, not implemented functionality.

It would require a Grid-owned view and bundled local art, script-load registration of JS receiver functions, and native publication of immutable geometry/route/selection/hover/focus snapshots. It should never call `Focus`, capture input, or register JS action handlers. Native controls would continue drawing their hitboxes while exactly one renderer paints their chrome. Missing API, invalid view, missing assets or failed readiness acknowledgement must retain the native chrome. A stale acknowledgement must not activate an obsolete route or hide the current fallback.

Readiness alone does **not** establish correct mixed-compositor ordering. Before switching chrome ownership, an actual Skyrim run must establish its position relative to native content, models, every modal, the cursor and Scaleform, and test resize, pause/no-pause, handoff and loading resets. Consequently this change does not enable that switch or add unused scaffolding. The fixed shared geometry is applied to the existing runtime owners instead.

A full inventory port would additionally require safe game-thread data and action bridges, item identity and lifetime handling, live 3D composition, controller focus/navigation, drag/drop, menu suppression and game compatibility work. It is a separate architecture project.

The offline preview cannot simply be copied into a Prisma view. Use bundled image crops and supported 2D layout; do not depend on unsupported `border-image`, `text-shadow`, 3D transforms, conic gradients, `image-rendering`, canvas `getImageData`, WebGL, audio or video. Keep native models and sound. A future implementation should validate the precise features it uses against the shipped Prisma/Ultralight version.

## Verification status

- **Verified from source:** rendering ownership, route-state authority, input filter, native pause policy, model ordering, lifecycle hooks, current HUD/Dialogue Prisma integration, absence of a GridInventory Prisma view and the preview/runtime distinction.
- **Tooltip source checks completed separately:** 270 native painter/layout harness cases, executable content rules and 14 character placements, plus eight preview lifecycle/content tests. Static proofs in `docs/qa-r79-gem-tooltip` exercise the source layout and supplied art; they are neither browser screenshots nor Skyrim captures.
- **Not established by this audit:** a full Windows/SKSE build, an installed Skyrim run, Ultralight rendering parity, Prisma/native compositor order, runtime input/focus parity or a deployed Prisma inventory. Static and isolated harness tests cannot establish those facts.

## Official documentation reviewed

- [CreateView — persistent view creation](https://www.prismaui.dev/api/create-view/)
- [Show](https://www.prismaui.dev/api/show/) and [Hide — focus/pause release](https://www.prismaui.dev/api/hide/)
- [Focus](https://www.prismaui.dev/api/focus/) and [Unfocus](https://www.prismaui.dev/api/unfocus/)
- [SetOrder — ordering among Prisma views](https://www.prismaui.dev/api/set-order/)
- [InteropCall](https://www.prismaui.dev/api/interop-call/) and [RegisterJSListener](https://www.prismaui.dev/api/register-js-listener/)
- [Modern frameworks — runtime/receiver setup](https://www.prismaui.dev/guides/modern-frameworks/)
- [Prisma limitations](https://www.prismaui.dev/getting-started/limitations/) and [changelog](https://www.prismaui.dev/getting-started/changelog/)
- [Ultralight supported web features](https://github.com/ultralight-ux/Ultralight/wiki/Supported-Web-Features)

Official documentation was reviewed on 2026-11-14; source touchpoints were inspected in the current R79 workspace. No deployment claim follows from that review.

## Completed vanilla-map containment

The R79 map adapter now uses `Stage.visibleRect` and the same fixed shell fit as
native navigation. It paints four opaque exterior rectangles on the map movie,
leaving the shared content aperture open. It fits the existing `bottomBar` as one
unit and retains its strings, input glyphs and callbacks. Terrain, marker
projection, camera state and the native world/local map targets are not scaled
or replaced. The native input gate uses the matching pixel-space aperture; it
excludes mouse/gamepad-A presses begun on covered areas and retains complete
press/release sequences. Navigation and native modal ownership remain intact.
Unsupported map replacements do not enable this gate. The offline preview
displays an explicit live-map placeholder instead of fictional locations.

`docs/qa-r79-seamless/vanilla-map.json` records actual AS2/native geometry parity
at seven viewport shapes, original callback preservation and complete input
pair checks. This is source evidence. The cropped world/local map, location
search, virtual cursor, panning, selection and travel-confirmation behavior still
need an installed Skyrim test. No new render-target or camera viewport is claimed.

Primary map contract: https://github.com/schlangster/skyui/blob/master/src/MapMenu/Map/MapMenu.as
