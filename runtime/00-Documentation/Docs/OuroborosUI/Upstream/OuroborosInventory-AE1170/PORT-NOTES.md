# Ouroboros Inventory v0.33 — Skyrim AE 1.6.1170 source port

The user's instruction for this revision is to port Ouroboros's supplied Inventory
mods and change nothing about their presentation or behavior.

## Source and assets

- Inventory: complete cumulative `OuroborosInventory-v0.33-Source-update-hotfixes.zip`.
- Supporting Navbar: `source/SkyUINavbar` from `OuroborosInventory-v0.30-Source.zip`.
- Base runtime assets: the original `Ouroboros-GridInventory-SE1597-v0.30-MO2-TEST.zip`.
- Update runtime assets: v0.33's `mod-update`, winning over v0.30 where applicable.

The update assets are already merged into `mod-assets`; the duplicate
`mod-update` folder is omitted from this download.

All runtime assets are byte-for-byte originals: fonts, textures, slot images,
configuration, translations and the compiled `NavBar.swf`. No SE DLL or PDB is
reused. The Windows build creates `GridInventory.dll` and `SkyUINavbar.dll`
from source and packages them together with their newly generated symbols.

`ASSET-PRESERVATION.json` records each of the 95 merged runtime files and its
original SHA-256. `SOURCE-PRESERVATION.json` records unchanged authored source.
The build checks both before compiling and again before packaging.

## Compatibility changes only

1. Both projects require CommonLib's AE build definitions, with SE and VR off.
   Those definitions select AE Address Library IDs and the runtime accessors
   for post-1.6.629 player/preview data. This is a source rebuild, not an edited
   SE binary or a removed runtime check.
2. Grid's plugin metadata explicitly lists 1.6.1170. Its Query and Load entries reject
   other runtimes and the editor before initialization and hook installation.
   It uses the existing `PluginVersionData` form to ensure unused allowlist
   entries are zero (the pinned declaration helper defaults them to 1.0.0.0).
3. Navbar's former 1.5.97 Query/Load checks now accept only 1.6.1170; its loader
   metadata uses the same explicit allowlist and retains the updated-structure
   flag. Both plugins log `ouroboros-v033-ae1170-port.1`.
4. The build uses separate AE output directories and the original pinned
   dependency revisions. It runs the existing regression targets, verifies
   exported metadata in both resulting DLLs without executing them, checks the
   build marker and only then creates one MO2 ZIP. Release assertions remain
   enabled in the original Grid regression executables.
5. The original navbar SWF and runtime configuration are copied intact.
   The build does not regenerate or replace them with a different design.

No changes were made to Inventory's UI implementation, reference layout,
spacing, controls, spell preview, progression, equipment logic, sounds, effects,
container/barter implementation or HUD bridge. No Crimson shell, Prisma host,
Magelight host or new camera/viewport hooks were added. The separate Player HUD
is outside this port.

## Runtime audit

Grid retains CommonLib `0e167dd4c3981d586a53953e2c1a608e2c4ccedf`;
Navbar retains `c5424463bba9af0d75cde8640ba7ddd4cacb9e39` from
<https://github.com/alandtse/CommonLibVR>.
Their vcpkg baselines remain the originals in each project's manifest.

The inspected Grid source already uses paired SE/AE relocations for inventory
3D, sound, equip/unequip, item use and book opening. Player skill/perk reads and
preview model reads use CommonLib's runtime-aware accessors. The pinned
CommonLib implementation confirms the existing flat-runtime AddPerk virtual
index 0xFB, player update index 0xAD and pickup index 0xCC. The 0xFD/0xAF/0xCE
alternatives are for VR, not AE; they were not substituted.

The supplied Navbar source includes instruction-byte checks for its native
Map transitions. Those checks and existing fallbacks are preserved. Its
runtime support configuration is checked against the actual CommonLib compile
definitions by the upstream `RuntimeTargets.cpp` plus the new shared guard.

The source export's unused Grid navigation API header is version 2, whereas
the supporting Navbar source's header is version 1. No production Grid source
in this v0.33 tree includes or dispatches that API; it uses its own integrated
tabs. The unused header was left unchanged. Navbar source provenance is as
documented in the v0.30 export: it is the supplied supporting source, not a
verified reconstruction of every change in the original released Navbar DLL.

## Validation and limits

See `VALIDATION.txt` for the completed local checks. Linux portable tests and
source inspection cannot validate Windows linking, real engine vtables,
rendering, gamepad input or gameplay. No new Windows DLL has been compiled in
this workspace and no Skyrim session has been run. The build script performs
Windows-side checks; actual game testing remains necessary after it succeeds.

Test Backpack, both-hand equips, spell previews/favorites, Skills purchase and
level-up, Effects, container transfer, barter, close/reopen and save/reload on
1.6.1170. Retaining Ouroboros's behavior also retains its existing limits; this
port does not silently redesign or remove features to pass a test.

Original release notes under `release-reference` and `upstream` describe their
original SE releases. Use the root `READ-ME-FIRST.txt` for this AE source port.
Original credits and licenses are retained in `licenses` and runtime Docs.

## Configuration test correction — 2026-10-10

`NavbarConfig` inherited generic upstream expectations that incorrectly
required Ouroboros's deliberately customized JSON to equal the built-in fallback.
The test now verifies her exact three-menu order, scale, hint setting and fade
settings. The production parser, fallback and both JSON files are unchanged.
The corrected test passes 149 local checks. See `NAVBAR-CONFIG-FIX.txt`; run
`RESUME-NAVBAR.bat` to reuse the verified Grid build. The original build script
is unchanged so the existing Grid source fingerprint remains valid.
