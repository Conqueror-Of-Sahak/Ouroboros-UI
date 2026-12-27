HISTORICAL UPDATE NOTES — already integrated in this complete R10 source kit.
Use START-HERE.txt for current extraction/build instructions.

OUROBOROS UI — FIX62 R7 CONTROLS HOTFIX
28 October 2026

IN THE GAME
Inventory prompts show one input family at a time.
Use a gamepad button or move a stick beyond the input dead zone to show
the controller prompts. Use a keyboard key or the mouse to show the
keyboard/mouse prompts. Merely having a controller connected does not
continually replace the keyboard labels.

The footer and inventory tab/shoulder prompts use the same active device.
Controller colours and actual resolved bindings are retained. The default
gamepad actions remain X Equip/unequip, Y Drop, View/Back Favourite,
A Pick up/place, Left stick Move cursor, and B Exit.

IN THE HTML PREVIEW
Use the existing Prompts selector: Keyboard or Xbox controller.
Only the selected family appears in the inventory footer. Keyboard labels
are not displayed underneath controller labels. Using the keyboard or
mouse to operate the browser does not automatically change this selector.

SOURCE INSTALL
Requires the existing complete Fix62 source with the R7 cumulative update.
Close the builder. Extract Ouroboros_Fix62_R7_Controls_Hotfix_Source.zip
directly into that source folder beside RUN-ME.bat, replacing matching files.
Run RUN-ME.bat on Windows and install the newly generated
dist/Ouroboros_UI_PC_FOMOD.zip.
The native input change requires the rebuilt GridInventory.dll.

PREVIEW INSTALL
Requires both parts of the complete R7 PC preview already extracted.
Extract Ouroboros_Fix62_R7_Controls_Hotfix_PC_Preview.zip into the same
parent folder used for those preview ZIPs, replacing matching files inside
Ouroboros_Fix62_R7_PC_Preview. Open START.html again. If an already open
browser tab retains the old footer, reload that tab.

SCOPE
This hotfix changes control prompt selection and related input tracking.
All existing R7 artwork, frames, HUD assets, menu fog, timings and tab sizes
are retained. The existing R7 release notes describe the original release;
this hotfix supersedes their statement that both input families are shown.

VALIDATION
See docs/qa-fix62-r7-controls/validation-summary.json for the completed
production-code and browser checks. A Windows DLL build and Skyrim
execution are not available in this environment and are not claimed here.
