# R62 world-menu implementation and verification

## Artwork and live ownership

The world-menu renderer samples the unchanged approved concept PNGs for passive metal relief, corners, arches, rails and icon artwork. Source coordinates and masks live in `authoring/concept-world-r62.json`; `authoring/build_concept_world_r62.py` compiles the same measured geometry into the native C++ atlas mesh header. The 36 components record their original source SHA-256 hashes. Dynamic labels, numbers, selections, quest emblems, NPC portraits and model render areas are excluded from that chrome.

Browser components use SVG image masks with uniform source scaling. Native components use source UV meshes; Scaleform components use vector masks and external atlas libraries. This path does not export image pixels from browser canvases. The authored dark material is a separate background asset. The browser's clean landscape/tavern fixtures are explicitly offline demonstrations; they do not replace Skyrim's map, world camera, NPC portrait provider, spell models, item models or character renderer.

## Retained functionality

| Surface | Retained owner and behavior |
|---|---|
| Magic | Nine existing categories, selection and pagination, both equip hands, favourites, long description paging, actual native spell preview renderer. Six whole spell rows are visible. |
| Active effects | Existing status records, source, duration and magnitude; All, Timed and Passive filtering. Four whole effect rows fit the measured list. |
| Forgotten spells | Existing native saved archive and restore callbacks; three records per page, restoration confirmation and previous favourite state. |
| Perks | Native actor values, all 18 skills, native perk graph/prerequisites, camera, rank selection and real confirmation/spending path. The browser fixture is separately labelled. |
| Journal | Existing category, title, description, objective and tracked-state owners; original eleven Skyrim quest-family ornament assets. The long text owners retain scroll behavior. |
| Dialogue | Existing NPC portrait packet validation, selected topic, response callbacks, subtitle typewriter, long text scrolling, portrait toggle, visibility/heartbeat and width/bottom preferences. The approved source10 portrait is used only by the offline Hulda fixture. |
| Notifications | Existing quest event/status queue and all eleven original quest-family ornaments. |
| Item actions | Existing action handlers remain. The browser adds a distinct 3D inspection action without replacing Full Details or Compare Equipped. |
| Fullscreen item inspection | Source16 chrome surrounds the exact selected identity passed through the existing model provider. Orbit/zoom/reset are forwarded only to a real geometry session if it supports them. Without a provider the browser explicitly displays “3D model — Available in Skyrim.” Closing releases the model session. Native inspection remains owned by the existing Skyrim renderer. |
| Map | Existing Skyrim map/camera/markers/travel owner. The guarded Scaleform adapter moves the existing bottom-bar button panel and exact selected-name text field, adds measured source05 chrome, derives discovery text from the selected native marker, and invokes the existing `ClickSelectedMarker()` callback for the optional mouse action. Existing gamepad controls remain native. Unknown replacement map menus fail open. |
| Container | The native two-board inventory implementation is retained. No browser Container owner exists; the QA route explicitly reports this instead of displaying a false substitute. |

## Verification evidence

`authoring/qa_world_routes_r62.cjs` exercises the delivered standalone preview using normal `file://` security and actual preview controllers. Its complete run passed **44 checks with zero uncaught page errors**. It captured all ten available world routes, switched all nine Magic categories, checked exactly one active category and six fully visible spell rows, toggled favourites, filtered timed effects, restored an archived record, checked all 18 skill selectors and separate Perks/Map controls, checked marker/terrain zoom alignment, tested long dialogue and four responses, resolved all eleven quest-family ornaments, checked model identity/release and verified cleanup when returning to Inventory.

The report and screenshots are in `docs/qa-r62-world/`. The final targeted inspection audit is recorded separately in `inspect-final.json` after removal of the inherited legacy popup frame and width clamp. The broader root capture suite provides matching 2K images in `docs/qa-r62-preview/`.

The actual PrismaUI Dialogue runtime is tested separately by `authoring/qa_modern_dialogue.cjs`, including file/http access, five viewports, long translated text, portrait-disabled behavior, hide/show, and adaptive-width frame proportions. The parent integration run passed 12 checks without errors. The world AS2 class was smokecompiled with MTASC after the guarded Map adapter landed; the parent build compiles all menu wrapper movies together. Native portable geometry tests cover Magic source positions/aspect/gaps and Perk fit/non-overlap instead of the superseded R61 geometry.

## Runtime verification boundary

No Skyrim process or Windows SKSE runtime is available in this workspace. These captures demonstrate the implemented browser UI and offline fixtures. Source compilation, geometry checks and verified API bindings do not prove the final in-game composition, gamepad behavior on every mod combination, dense native perk graphs, or actual model rendering. The guarded Map adapter has been compiled and checked against the public SkyUI MapMenu owner contract; it still needs an in-game pass with the installed map-menu variant. Container rendering and native 3D lifecycle likewise require that final runtime pass.
