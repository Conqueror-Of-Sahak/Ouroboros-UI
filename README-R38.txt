OUROBOROS R38 — TEXT HIERARCHY AND EVOLVING WATER CAUSTICS

Merge this cumulative update into your complete R23 source, replacing matching files. R25–R37 changes are included. Run RUN-ME.bat on Windows. Only install dist/Ouroboros_UI_PC_FOMOD.zip after SUCCESS. The Windows DLL build and actual Skyrim rendering remain unverified here.

Open PC-Preview/START.html for the three-material browser preview. The independent Ultra Silver preview needs no earlier files. Its toolbar must show R38. Screenshots, the 20-second caustic playback clip and verification results are in docs/qa-r38/.

TEXT
Removed the blanket 1.4x text multiplier. Typography now follows role and available space: screen title, section/objective, primary selection, body, secondary label, action and key glyph. The inventory's 1536x864 coordinates are converted consistently to the menu's 1280x720 coordinate scale; scaling happens once.

Inventory/Magic use larger numeric values than their stat labels. Spell names are larger than rank metadata. The EXP label has clearance from its bar. Footer labels keep one size with space allocated to their text, rather than nine equal narrow cells. Journal title, objective and description step down in size. Confirmation copy and choices no longer use title-sized lettering. Dialogue choices wrap without shrinking the font. Selected and unselected text keeps the same size. Keyboard prompts stay monochrome.

CAUSTICS — WHAT THEY ACTUALLY ARE
R37 moved two copies of a static texture. R38 replaces that with 96 distinct irradiance frames calculated by tracing light through a moving water surface using Snell's law. Light bands bend, divide and merge; playback interpolates adjacent frames over a seamless 20-second cycle. Browser and native Flash assets use the same frames.

This is a precomputed refraction animation on UI surfaces. It is not real-time ray tracing, and does not project light onto Skyrim's live 3D world. Playback is capped at 20 updates/second and stops when its owning screen is hidden. It adds no per-frame blur/noise filters. The original background image and exposure are unchanged.

Exact scope: Intro, Main Menu and Loading only. Crimson has crimson caustics; Silver and Ultra Silver use cool silver-blue light. Pause/Journal, Inventory/Magic, Dialogue, HUD and message boxes have no caustics. Ambient fog stays removed from the three affected screens.

PRESERVED BEHAVIOUR
The fog-morph transition is separate from ambient caustics. Changing backgrounds, frames and content retain their existing morph ownership. Unchanged navigation stays steady. Inventory/Magic retain Load's 1,075 ms exit and 995.37 ms entry timing. Quest notifications retain their background/frame transitions.

All 264 inventory slots remain visible without scrolling. LB/RB flank menu tabs and LT/RT flank follower tabs. Other controls remain along the bottom. R3/P cycles player poses. L3/U unequips armor, clothing, shields and jewelry; weapons and inventory items remain. The preview pointer remains visible, including when manually displaying gamepad prompts. Native gamepad navigation uses discrete focus. The Skyrim → Ouroboros → start-prompt sequence and manual prompt override remain.

VALIDATION AND LIMITS
Browser regression checks passed in Crimson, Silver and Ultra Silver: tab transitions, all quest statuses, main-menu Load, popup actions, party navigation, pose/armor actions and no-scroll inventory. Typography checks passed at viewport widths 1280, 1920 and 2560 with both prompt modes, including long dialogue wrapping, consistent selected text size and label fit. The preview rapid-switch/pointer/performance checks passed. Nineteen native-controller/title/audio/caustic tests passed. Theme and caustic SWFs compile in all three materials.

Every caustic frame and atlas was checked for intact pixels and matching browser/native data. The frame sequence is not a translated copy: the best normalized correlation after any translation between quarter-loop frames is approximately 0.50 (identical translated images score 1).

The browser still uses sample inventory data, reference character imagery and spell artwork. The native actor/model-capture and equipment logic is retained. Confirming actual in-game character rendering, native layout and full mod compatibility requires building and running Skyrim on Windows.
