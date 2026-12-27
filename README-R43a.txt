OUROBOROS R43a — LIVE VANILLA MAGIC PREVIEW
Package version: 0.62.43.1

WHAT THIS PATCH CHANGES
The right Magic window uses Skyrim's vanilla live 3D preview of the selected
spell. Selecting another spell updates the game-owned preview. The native
preview retains vanilla orientation and lighting. R43a removes the static
or frozen image fallback from this window.

The R43 layout, frames, text hierarchy, spell title, School / Rank / Magicka
Cost row, description, navigation, and Player HUD are retained. The R43
Loading sequence and established caustic animation are also retained.
Crimson, Silver, and Ultra Silver remain available through the same installer.

BROWSER PREVIEW
The browser cannot run Skyrim's 3D renderer. The right Magic window shows:

    Vanilla 3D spell preview
    Shown in Skyrim

This notice marks the live engine preview area. The browser retains the
menu layout and interactive selection controls; it does not substitute a
static spell illustration for the in-game model. The release marker for
the updated browser preview is R43a.

PREREQUISITE
This is an R43-to-R43a source patch. It requires the complete source tree
with the R43 update already applied. It is not a complete source kit, and
R41 or R42 alone is not a sufficient base for this patch.

APPLY AND REBUILD ON WINDOWS
1. Close any running source build. Keep the complete R43 source together.
2. Extract the R43a patch into the folder that contains your existing
   Ouroboros_UI_Fix62_Full_Source directory. Allow matching files to be
   replaced. The patch and existing source must merge into one directory;
   do not create a second nested Ouroboros_UI_Fix62_Full_Source folder.
3. Open that source directory and run RUN-ME.bat on the Windows build PC.
   Its title and build version must say Stability Candidate 4 (Fix 62 R43a).
4. Wait for SUCCESS, then install dist/Ouroboros_UI_PC_FOMOD.zip through MO2
   using the established installation process.
5. In Skyrim, open Magic and select different spells. Confirm that the
   right window shows the corresponding live vanilla 3D spell preview.

The existing R43 cleanup remains enabled. Before staging, it moves the
retired shared material-overlay files into build-tools/R43-retired-overlays
as a backup. Material choices continue to inherit the shared Dialogue code
and font. R43a does not replace this cleanup with a different process.

VALIDATION STATUS
Release metadata and source-level checks do not constitute a Windows DLL
build or a Skyrim test. Windows DLL compilation and in-game rendering have
not been performed in this environment. Rebuild with RUN-ME.bat and verify
the result in Skyrim. The browser notice cannot verify engine rendering.

R43 HISTORY AND AUTHORING
README-R43.txt remains the historical R43 release document. Its earlier
browser spell illustration and R41/R42 cumulative-update instructions
refer to that release, not to this narrower R43a patch.

The approved Nordic-Gothic artwork and menu geometry remain documented in
authoring/generated/r43/preview-layout-spec-r43.json and
docs/design-r43/asset-provenance.json. Existing R43 test records remain in
docs/qa-r43; R43a records are in docs/qa-r43a.
