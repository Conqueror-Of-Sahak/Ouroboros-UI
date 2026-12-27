# R62 independent save-row thumbnails: required missing feature

## Status

**The native Main Load list does not yet display a different genuine screenshot on every save row.** The selected save's real engine screenshot remains intact in the detail pane. Browser row images are fixtures. The existing `ouroborosThumbnail` ActionScript input is not populated by a native provider and must not be presented as a delivered feature.

The investigation found usable file-path and texture APIs, but did not establish a verified join between each filtered Scaleform save entry and the engine's exact save filename. The available environment has no running Skyrim instance, Windows native build, or captured native entry-object schema. No new provider was enabled on an assumed join.

## Verified contracts

| Layer | Verified capability | Evidence |
| --- | --- | --- |
| Save storage | `BGSSaveLoadManager::saveGameList` contains entries with `fileName`; newer documented layouts also name save number, character ID and save type. | [CommonLib manager header](https://po3.commonlib.dev/BGSSaveLoadManager_8h_source.html) |
| Configured path | `BSWin32SaveDataSystemUtility::PrepareFileSavePath` accepts the real filename and an INI-aware flag. Its destination buffer contract is 0x104 bytes. | [Windows save utility](https://ng.commonlib.dev/BSWin32SaveDataSystemUtility_8h_source.html), [base utility](https://po3.commonlib.dev/BSSaveDataSystemUtility_8h_source.html) |
| Embedded screenshot | The ESS header contains screenshot dimensions. Its RGB/RGBA screenshot data precedes the compressed save body. | [FallrimTools ESS Header implementation](https://github.com/mdfairch/FallrimTools/blob/main/src/main/java/resaver/ess/Header.java) |
| Texture loading | `BSScaleformExternalTexture` supports `LoadPNG` and texture lifetime ownership. | [External texture header](https://ng.commonlib.dev/BSScaleformExternalTexture_8h_source.html) |
| Scaleform registration | The Scaleform manager exposes an image loader with `AddTexture` and `RemoveTexture`. | [Image loader header](https://ng.commonlib.dev/BSScaleformImageLoader_8h_source.html), [manager header](https://ng.commonlib.dev/BSScaleformManager_8h_source.html) |

These primary sources establish building blocks, not a tested per-row provider. The project pins CommonLibVR commit `0e167dd4c3981d586a53953e2c1a608e2c4ccedf`; another fork's newer named members are not a reason to guess offsets in that dependency.

## Local binary evidence

The original `authoring/upstream/startmenu.swf` was read without modification. Its SHA-256 is `726feb46e5210a1ef2c8d5e90a0aee7827a06aee117fbf27d973dc0edc1d5339`.

Its `MainSaveLoadList.SetEntry(aEntryClip, aEntryObject)` reads `fileNum`, prefixes `00` below 10 or `0` below 100, and writes the result to `SaveNumber`. Thus `fileNum` is a displayed save number, not an established manager-array index or filename.

`SaveLoadPanel.PrepScreenshot` obtains the current list's `selectedIndex`, subtracts one in saving mode to account for the new-save row, and passes that index together with `selectedEntry` to `PrepSaveGameScreenshot`. The screenshot then loads from the shared `img://BGSSaveLoadHeader_Screenshot` URL. Character selection repopulates the list separately. The inspected methods do not expose the filename-to-filtered-index relationship.

The supplied upstream SWF also serializes its screenshot requests using generation, entry identity and busy-state guards. Calling that selected-screenshot route for every row would interfere with an existing owner. Attaching the same shared URL to every row would show repeated selected captures instead of genuine per-save images. Neither approach implements the requirement.

## Precise missing dependency

The provider needs **an authoritative save identity on each native Scaleform row after character filtering, batching and list recycling**. Acceptable sources are:

1. A verified filename field already attached to that actual native entry, confirmed against the target runtime's emitted schema.
2. A verified native list-population hook that has both the real `BGSSaveLoadFileEntry::fileName` and the exact emitted Scaleform entry, and stamps an opaque identity on that entry.

Matching only list position, displayed number, location, player name or a guessed combination is not an adequate substitute. Same-named characters, autosaves, duplicate numbers and filter changes must not associate one save with another save's image.

Once that identity is available, source can safely implement a bounded read-only ESS screenshot parser, a cache keyed by canonical file identity plus modification state, distinct texture registration on the appropriate UI/render owner, and a generation-checked asynchronous handoff to `ouroborosThumbnail`. File reading must not alter saves or invoke save/load callbacks. Texture cleanup must respect row recycling and menu lifetime. Missing/corrupt images should leave their own row unavailable, never borrow another save's screenshot.

## Acceptance needed to close the gap

Build against the project's pinned Windows dependency and validate in the target Skyrim runtime with manual saves, autosaves, quicksaves, multiple characters, duplicate display numbers, long filenames, corrupt screenshots and rapid scroll/filter changes. Confirm that every visible thumbnail belongs to its actual row, the selected detail capture still arrives normally, and the original Load/Save/Delete/Characters operations retain their exact save identity. Until this succeeds, native per-row thumbnails remain a required missing feature.

No completed R62 artwork, browser layout, native save callback or selected screenshot owner was changed by this investigation.
