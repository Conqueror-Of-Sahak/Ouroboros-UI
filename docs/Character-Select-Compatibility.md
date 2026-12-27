# Character Select 1.0.6 compatibility

Ouroboros detects `SKSE/Plugins/CharSelect.dll` in the installer and automatically selects its built-in integration. The runtime yields whenever `CharSelectMenu` is open: HUD and dialogue overlays hide, inventory and tab routing stop consuming input, pending inventory transitions cancel, and owned character previews end. Normal behavior resumes after the lobby closes; it does not force a menu to reopen.

No Character Select DLL, SWF, INI, layout, save or character appearance files are bundled or overwritten. Character Select retains ownership of its startup / return / Load-button / hotkey choices. Install its SKSE, Address Library and RaceMenu requirements separately.

The menu identifier was verified in the supplied 1.0.6 binary. Windows native compilation and an in-game lobby / load / return test remain required; portable tests cannot certify Skyrim runtime behavior.
