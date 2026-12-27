OUROBOROS UI   /   FIX 62 R59
Compact menus and illustrated spellbook
Source and offline preview update for R58

Apply the update
1. Close the preview and the game. Extract this ZIP beside your existing Ouroboros_UI_Fix62_Full_Source folder. Merge the matching folders and replace matching files.
2. Open PC-Preview/START.html from the merged folder. Select Ultra Silver. The preview also supports Silver and Crimson.
3. For Skyrim AE 1.6.1170, run BUILD-R59-UPDATE.bat in the merged source folder on Windows with the project's MSVC x64 build prerequisites. Install the resulting dist/Ouroboros_R59_Game_Update.zip after R58 in your mod manager and choose your existing material.
This download contains the changed source, game artwork, compiled journal artwork and HTML preview. The Windows build produces GridInventory.dll. Opening the HTML does not install a game mod.

Changes
• The shared menu frame now takes up about 77% of a 16:9 screen's width and 72% of its height. The HTML preview uses a painted valley to show the margins. Skyrim supplies the world in game.
• All ten equipment fittings have square hit targets and persistent names. The left and right fittings have separate lanes outside the silver portrait arch. Character rotation is confined to the portrait. The player and companion layouts use the same slot geometry.
• The backpack retains its 12 columns, 22 visible rows, item footprints, locks, single dark leather background and live Carry Slots. The footer has a dark backing for legibility against the world.
• The spellbook has nine elemental and school studies. Choosing a spell changes the artwork and its details. In game, an available Skyrim 3D spell preview takes priority. The fallback uses game effect data and school. Active effects retain their own strength and duration fields. The school index displays each school's own emblem.
• Journal, General Stats and System have separate illustrated chapter headings within one frame. The headings sit outside the scrolling lists.
• Interior fog reveals and animated highlights are parked. Navigating tabs, selecting spells, opening item actions and returning from them no longer accrues a fog delay. Intro, START, main menu, Load selection, loading reveal and water caustics retain their cinematic behavior.

Saved animation
The original fog shaders, masks, timing curves and artwork are still included in the merged source. The default is set in authoring/menu-profile-r59.json.
To restore it in a future build, set interior_motion to true, run the movie and preview builders below, and rebuild the Windows game update. There is no need to recover the effects from an older release.

Rebuilds and checks
Run python authoring/build_compact_r59.py to export the new images.
Run python authoring/build_compact_movies_r59.py PATH_TO_MTASC PATH_TO_MTASC_STD to apply the shared motion profile and rebuild the three material controllers and friezes. MTASC 1.14 is required for this step.
Run python authoring/build_preview_r53.py to refresh the three preview entry points.
Run node tests/compact_r59.browser.cjs CHROME_PATH for menu bounds, all ten click targets, nine school-category symbols, spell studies, instant swaps and chapter layout. The test requires Playwright.
The screenshots in Preview are from the working Ultra Silver HTML. The artwork beside the menu represents the world in that preview.
