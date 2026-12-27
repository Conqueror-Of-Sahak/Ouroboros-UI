R17 verification

Actual AS2 title/controller and cropped-lettering SWFs compiled with MTASC 1.14
for all three editions. Compiled asset hashes are in compiled-assets.json.

Eight production title-logic tests, two engraved-button regressions, 133 menu
theme tests and 24 FOMOD checks pass. The old theme fixtures were updated to
test the previously shipped masked fills, tiled surfaces, quiet selectors and
20% button pop-out. See legacy-test-update.json; no such production behavior
was changed as part of the test repair.

Native engine-free C++ audio transport/WAV tests pass. Chromium 153 checked
three editions at 1280x800, 1920x1080, 2560x1440 and 3440x1440, inspected
formation/rise/burst/settle stages, consumed keyboard/mouse/controller presses,
ignored analog drift and verified a subsequent native preview action. A local
PCM audition verified intro/main-menu music handoff. Browser screenshots were
inspected internally; no screenshots or test soundtrack are shipped.

Windows DLL compilation and Skyrim execution are unverified. AS2 logic tests
do not reproduce Scaleform rendering; the browser does not execute Skyrim.
Use RUN-ME.bat to build the native first-paint/music bridge and install its FOMOD.

Input-chain regression: the actual AS2 fog and vertical-navigation wrappers
remain stable over 1,200 simulated frames, consume title input, forward a
native action once after the gate and recover after a genuine handler change.
