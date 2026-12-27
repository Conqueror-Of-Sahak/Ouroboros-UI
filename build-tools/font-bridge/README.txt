VanillaFontBridge reads only interface/fonts_en.swf from the player's base-game
archive and validates exported Futura Light/Bold before staging them. Neither
the game archive nor game fonts are distributed in this source kit.
Prepare-VanillaFonts.ps1 additionally isolates the original Dragon_script
DefineFont2/3 tag unchanged in Interface/Ouroboros/dragon_script.swf. This
private resource prevents unrelated loose font mods replacing its glyphs.
The synthetic one-letter test fixture in docs/qa42-magic is authoring-only.

Archive format reference:
https://github.com/stephen-bunn/bethesda-structs/blob/master/bethesda_structs/archive/bsa.py
Font exporter (downloaded separately with a pinned SHA256):
https://github.com/jindrapetrik/jpexs-decompiler/releases/tag/version26.3.0
Portable runtime (downloaded separately with a pinned SHA256):
https://github.com/adoptium/temurin17-binaries/releases/tag/jdk-17.0.15%2B6

Rebuild this small bridge with a JDK (not needed to build the AIO):
javac --release 8 -d classes VanillaFontBridge.java
jar cfe VanillaFontBridge.jar VanillaFontBridge -C classes .
