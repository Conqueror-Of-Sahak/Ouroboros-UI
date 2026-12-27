OUROBOROS UI — R16.1 ACTUAL MOD SOURCE
29 October 2026 | Skyrim AE 1.6.1170

The native Perk Tree tab now opens OuroborosPages::DrawSkills inside the
GridInventory menu. It no longer sends a StatsMenu show request.

WHAT CHANGED
R16.1 corrects the central spell-preview frame marked in your reference.
The complete outer frame is square, and the bundled preview matches it.

- All 18 standard skills are selectable. Perk nodes, connections, ranks,
  descriptions, requirements and point counts come from installed game records.
- Arrow keys / D-pad navigate the actual graph. Wheel / right stick zoom.
  RMB drags the tree; FIT TREE restores its complete view. PgUp/PgDn or LT/RT
  change skills. Accept and cancel follow the existing controller remapping.
- Learning a rank asks for confirmation. The queued UI transaction rechecks
  current conditions/points and verifies the native grant before charging.
  Confirming twice or closing/loading a save cannot double-charge a point.
- The blue/teal celestial background and cyan glow remain coloured. The frame
  and perk sockets use the installed material, including Ultra Silver. The
  installed game's skydome supplies distinct constellation textures; no game
  assets are redistributed. Destruction has a native flaming-hand fallback.
- Magic replaces the central pointed arch with a 280x280 reference-space
  square OUTER frame, keeping the old arch centre. Its live-preview aperture
  fits inside the carved metal lip. The spell list and detail panel stay intact.
  The three current PC preview editions show that same square frame.
- Known spell previews enter Grid Inventory's existing persistent item cache.
  Visible/nearby spell models are warmed at most once per 200 ms, with a
  maximum of 12 retained model references. The selected live scene has priority.
- Previously captured spell frames appear immediately on revisit while the
  live engine preview starts. Existing item-cache spell sprites can bridge a
  first visit. A genuinely uncached spell can still need its initial load.
  Cached frames are not presented as already animating: the status changes
  from Loading live preview to LIVE PREVIEW when an actual capture arrives.
- The live-frame cache is bounded to 24 MiB with conservative HDR accounting.
  It is keyed by source spell/shout AND display object, survives ordinary menu
  closes, and clears on save/new-game boundaries and explicit cache reset.

BUILD / INSTALL
For a fresh complete build, extract all FOUR current full-source ZIPs into the
same empty parent folder on a non-system drive. Open the resulting
Ouroboros_UI_Fix62_Full_Source folder and run RUN-ME.bat on Windows.

For an existing R15 or R16 source kit, extract Ouroboros_R16_Actual_Mod_Source_Update.zip
into the SAME parent folder and allow the included source files to replace
their older versions. This is a source update, not an MO2 installable mod.

After the Windows builder reports SUCCESS, install its new
dist/Ouroboros_UI_PC_FOMOD.zip in MO2. Ultra Silver (Recommended) remains the
default edition; Crimson and Silver remain available. Install the rebuilt
package so the new GridInventory.dll is used rather than the old DLL.

Requirements: Visual Studio 2022 C++ Build Tools, CMake 3.25+, Git, network access
to the pinned dependencies and an installed Skyrim for original game fonts.
The source kit does not bundle a Windows compiler or precompiled mod DLLs.

VERIFICATION / LIMITS
Native logic, transaction, input and ImGui adapter tests passed. See
docs/qa-native-perks-r16/verification.json. Windows DLL compilation and Skyrim
execution were NOT performed here. The supplied Windows build runs the new
OuroborosPerkPreviewTests alongside the existing native checks.

R16 implements standard skill navigation and perk learning. It does not add a
Legendary reset transaction, beast-skill page or Custom Skills Framework page.
Other mods can still open their original StatsMenu externally. Custom skydomes
with unrecognizable texture filenames use the existing skill-emblem fallback;
inspect the [Ouroboros perks] log to verify texture resolution in your load order.

PC-Preview/START.html now shows the corrected square spell-preview frame.
It uses sample data and cannot run Skyrim live models or the native perk page.
R16.1 frame validation is recorded in docs/qa-magic-frame-r161/verification.json.
This update contains no new image-generation mockup.

INCLUDED EARLIER WORK
R15 preview repair; R14 illuminated menu buttons and carved frames; R13 main-menu
canopy light/fog; R12 complete Ultra Silver; R11 loading light and indicator/fog
interaction; the earlier complete Fix62 source, controls and source build tools.
Earlier release notes remain as historical records.
