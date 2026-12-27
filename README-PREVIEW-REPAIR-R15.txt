OUROBOROS — R15 PREVIEW STARTUP REPAIR

FOR YOUR EXISTING EXTRACTED FULL SOURCE
1. Close the Ouroboros preview browser tab.
2. Extract Ouroboros_Preview_Startup_Repair_R15.zip into the folder containing
   RUN-ME.bat. Allow its PC-Preview, authoring, tests and docs folders to merge
   with the existing folders, and replace matching files.
3. Open PC-Preview/START.html and choose Ultra Silver (Recommended).

No source rebuild or mod reinstall is needed for this preview repair.
This small ZIP requires the complete source you already extracted. It is not
a standalone preview and is not installed through MO2.

FIX
The R14 lighting controller requested four native button images through the
preview asset registry, but none of the three HTML editions registered them.
This raised the misleading "Extract all update files together" error even
when the entire source archive was present. R15 registers and includes the
exact native letter plates in the preview's own asset folder. Keyboard button
activation now forwards on the next task, after the browser clears its click
guard; Enter on New Game can open its confirmation correctly. R15 also reports
the actual missing image or script instead of blaming archive extraction.

Ultra Silver, Silver and Crimson retain the R14 matching carved button frames,
shared canopy light, glints and fog. Native mod payloads are unchanged.

All four current full-source parts include this repair. You can use the small
repair above with your existing extraction instead of downloading them again.
See docs/qa-preview-startup-r15 for the checks and their environment limits.
