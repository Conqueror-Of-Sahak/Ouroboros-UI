OUROBOROS UI R85 - PREVIEW IMAGE-DECODE REPAIR (F86)
====================================================

PURPOSE
  Repair the R85 browser preview image-loading failure without changing ANY
  approved visual asset, layout, geometry, frame material, grid or native code.

CONFIRMED FINDINGS
  - The six R85 source ZIPs collectively contain all 5,040 files, but they
    intentionally omit 700 duplicate file paths until PREPARE-SOURCE.bat runs.
  - Before preparation, multiple image URLs used by the preview (including
    PC-Preview/preview-assets/modern-arpg/shared-frame.png) do not exist.
  - Browser Image.decode() can reject on a missing image; the R85 global
    error handler displayed only a generic 'source image cannot be decoded'
    and later unhandled rejections could replace useful diagnostics.
  - All 1,684 PNG/JPG files inspected have valid image structure and all
    5,040 source files were verified by the original preparer.

INSTALL (WINDOWS)
  1. Extract ALL SIX original R85 source ZIPs into the SAME fresh folder.
  2. Run PREPARE-SOURCE.bat inside Ouroboros_UI_R85. Let it finish.
  3. Extract THIS F86 repair ZIP. Copy everything inside changes into the
     Ouroboros_UI_R85 folder, replacing the matching files.
  4. Open PC-Preview/START.html and choose Silver or Crimson.
  5. If a decode error remains, it should now identify the exact file path.

CRITICAL
  Run PREPARE-SOURCE.bat BEFORE applying the patch; it verifies hashes of
  its original R85 source files. It need not be rerun after patching.
  The added file copies in changes also protect preview startup from missing
  image paths in a partially prepared extraction, but do not substitute for
  complete preparation when building the Skyrim mod.

SCOPE
  - Existing artwork bytes are preserved exactly; missing duplicate assets
    are restored from files already present in the confirmed R85 source.
  - PC-Preview/START.html: preflight validates four critical image paths.
  - Both Silver and Crimson preview HTML pages: Image.decode diagnostic
    includes the failing filename/path, and later generic errors do not hide it.
  - No CSS, rendered frame art, grid layout, equipment positions, shader
    material, native C++, compiled SWF, or gameplay logic has been changed.

LIMITATIONS
  Chromium automation here was blocked by the environment's browser policy,
  so live browser or Skyrim gameplay verification is NOT claimed. The fix is
  based on verified archive completeness, actual missing-until-preparation
  source paths, exact asset byte hashes and JavaScript syntax checks.

If you already ran PREPARE-SOURCE and see the error AFTER this patch, take a
screenshot of the NEW error message; it should include the failed asset name.
