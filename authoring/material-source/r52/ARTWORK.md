# R52 source art

`reference.png` is the user's supplied stats-panel reference. `build_stats_r52.py` crops the panel at x=68, y=5, with width 640 and height 661. It preserves the reference's silver frame, arches, medallions, printed English legends and their positions. The source map in `layout.json` is shared by the desktop and native renderers.

The authoring script lifts the resource icons and resistance medallions into individual layers, extracts the gauge fill and its moving end caps, and clears the portrait and number fields. The supplied portrait is the desktop's default sample. The native renderer requests its portrait and values from the selected actor. The Off, Soft and Deep contact settings use the same coordinates.

`nordic-cartouche.png` is an optional generated nameplate for the Nordic artwork choice. The default Reference nameplate is taken from the supplied image. The prompt used for this optional piece is recorded in `prompts.json`.
