<p align="center">
  <img src="docs/ouroboros-logo.png" alt="Ouroboros UI Logo" width="210">
</p>

<h1 align="center">Ouroboros UI</h1>

<p align="center">
  <strong>A complete dark-obsidian and brushed-silver UI overhaul for Skyrim SE / AE</strong><br>
  Recessed ARPG Grid Inventory · Unified Menus · Curved Silver Main Menu with Water Caustics · Prisma UI HUD &amp; Dialogue · Interactive Browser Preview
</p>

<p align="center">
  <a href="#ui-showcase">UI Showcase</a> &nbsp;|&nbsp;
  <a href="#try-the-interactive-html-preview">HTML Preview</a> &nbsp;|&nbsp;
  <a href="#how-to-build-on-windows">How to Build</a> &nbsp;|&nbsp;
  <a href="#license-credit--permissions">Permissions &amp; Credit</a>
</p>

---

> **Work in Progress (R85 / R86):** This repository contains the full combined source, artwork, native C++ SKSE plugins, FOMOD installer, audio files, and interactive HTML preview. I am currently focused on another project, so I opened this repo publicly for the community to explore, test, and help bring across the finish line.

---

## UI Showcase

All screenshots below are captured at **1920x1080** directly from the included interactive HTML preview (`PC-Preview/Ouroboros_Silver_Fix62_PC_Preview.html`).

### 1. Title Screen & Curved Main Menu
The game opens onto an atmospheric **Press to Start** title screen that cross-dissolves into a signature right-hand **curved twisted-silver Norse arc** main menu. Animated water caustics ripple gently across the obsidian backdrop and glint off the braided silver rim, paired with brushed-silver selection plates and a built-in **Load Game** panel displaying save thumbnails, level, playtime, date, and location right beside the main menu.

<p align="center">
  <img src="docs/showcase/00-title-screen.png" alt="Ouroboros UI Title Screen" width="49%">
  <img src="docs/showcase/01-main-menu.png" alt="Ouroboros UI Main Menu" width="49%">
</p>
<p align="center">
  <img src="docs/showcase/02-main-menu-load.png" alt="Ouroboros UI Main Menu Load Game Panel" width="99%">
</p>

---

### 2. Recessed Grid Inventory & Character Sheet
Powered by a native DX11 / ImGui SKSE plugin (`native/GridInventory`), the vanilla list inventory is completely replaced by an ARPG-style spatial inventory:

- **10-Column Recessed Leather Grid:** Items occupy realistic multi-cell slots (swords, shields, potions, coin pouches, gems) with clear locked cells showing remaining carry capacity as you level up.
- **Dedicated Pouches & Tooltips:** Separate **Quest Items** and **Keys** trays sit cleanly beneath the main pack, with framed hover tooltips showing damage, weight, and value.
- **Equipment Paperdoll & Live Character View:** Ten armor, weapon, cloak, and jewelry sockets flank your character with pose controls (`LS Pose`), plus a **party portrait bar** at the top to inspect followers and swap gear cleanly.
- **Complete Character Dossier:** Level and XP progress bar, Health/Magicka/Stamina, Armor, Damage, Carry Slots, Fire/Frost/Shock/Poison resistances, regen rates, and Septims all visible at a glance.
- **FOMOD Options:** Supports both live-world (unpaused) and classic paused inventory modes, plus Silver and Crimson material finishes.

<p align="center">
  <img src="docs/showcase/03-inventory.png" alt="Ouroboros UI Grid Inventory" width="99%">
</p>

---

### 3. Unified Magic Menu
Every top-level menu shares the same brushed-silver navigation bar (`LB` / `RB` across Inventory, Magic, Perks, Map, Journal, and System). The **Magic** tab uses a clean three-column spellbook:

- **Left:** Icon-coded schools of magic plus **Shouts**, **Powers**, **Active Effects**, and **All**.
- **Center:** Paginated spell list with rank labels and a quick **Favourites only** toggle.
- **Right:** Dedicated live 3D spell preview area, school, rank, magicka cost, spell description, and direct `LT` / `RT` left- and right-hand equipping.

<p align="center">
  <img src="docs/showcase/04-magic.png" alt="Ouroboros UI Magic Menu" width="99%">
</p>

---

### 4. Quest Journal
Quests are grouped under collapsible faction and storyline categories, each with custom silver emblems (**Main Quest**, **College of Winterhold**, **Companions**, **Thieves Guild**, **Dark Brotherhood**, **Daedric Quests**, **Civil War**, **Dawnguard**, **Dragonborn**, and **Side Quests**). Active quest counts, current in-game date/time, objective tracking, and `Track` / `Show on map` controls are all laid out cleanly without clutter.

<p align="center">
  <img src="docs/showcase/05-journal.png" alt="Ouroboros UI Quest Journal" width="99%">
</p>

---

### 5. System Menu & General Stats
The **System** tab keeps Quicksave, Save, Load, Settings, Controls, General Stats, Mod Configuration (MCM), and Quit inside one consistent dark-silver layout. Save cards show character name, race, level, location, date, and total playtime, while **General Stats** organizes all six Skyrim record categories (General, Quest, Combat, Magic, Crafting, Crime) into an easy-to-scan two-column sheet.

<p align="center">
  <img src="docs/showcase/07-system.png" alt="Ouroboros UI System and Save Menu" width="49%">
  <img src="docs/showcase/06-stats.png" alt="Ouroboros UI General Stats" width="49%">
</p>

---

### 6. In-Game HUD (Prisma UI)
Built on **Prisma UI** (`native/OuroborosHUD` + `runtime/41-Ouroboros-HUD`), the gameplay HUD keeps the center of the screen open while framing everything in matching dark steel and silver:

- **Bottom-Left Vitals & Flasks:** Silver resource orb paired with Health, Magicka, and Stamina bars, three quick-potion flask sockets with charge counts (`D-Down` to switch, `X` to drink), active power/shout indicator, and arrow counter.
- **Top Bar:** Active quest tracker on the top-left, minimal silver compass at top-center, and an in-game clock widget on the top-right.
- **Configurable Layouts:** Includes FOMOD options for both bar-style and orb-style HUD layouts.

<p align="center">
  <img src="docs/showcase/08-hud.png" alt="Ouroboros UI In-Game HUD" width="99%">
</p>

---

### 7. Cinematic Dialogue (Prisma UI)
Powered by `native/OuroborosDialogue` + `runtime/45-Dialogue`, conversations keep the NPC framed naturally while displaying a silver-bordered portrait, speaker nameplate, live subtitle box on the bottom-left, and a clean right-hand response list with brushed-silver selection highlights and gamepad/keyboard prompts.

<p align="center">
  <img src="docs/showcase/09-dialogue.png" alt="Ouroboros UI Dialogue" width="99%">
</p>

---

### 8. Loading Screen & Message Dialogs
Even transitions and popups match the rest of the overhaul. The **Loading Screen** pairs subtle mist/water caustics with a bold location header, rotating 3D item showcase, lore tips with `LT` / `RT` cycling, a bottom-right Level & XP bar, and a custom Ouroboros loading spinner. System **Message Boxes** use matching dark-obsidian frames, corner filigree, and high-contrast brushed-silver `Yes` / `No` button states.

<p align="center">
  <img src="docs/showcase/10-loading.png" alt="Ouroboros UI Loading Screen" width="49%">
  <img src="docs/showcase/11-messages.png" alt="Ouroboros UI Message Dialog" width="49%">
</p>

---

## Try the Interactive HTML Preview

You can click through every screen above right in your web browser without compiling anything or launching Skyrim:

1. **Download or clone this repository** to your PC (keep the folder layout intact so `PC-Preview/` stays right next to `runtime/`).
2. Open **`PC-Preview/START.html`** in Chrome, Edge, or Firefox.
3. Click any screen in the table (Inventory, Magic, Journal, Stats, System, HUD, Intro/Main Menu, or Loading) to explore it interactively.
   - You can also open **`PC-Preview/Ouroboros_Silver_Fix62_PC_Preview.html`** directly.

*(Tip: Do not move the HTML file out of the `PC-Preview/` folder on its own. It loads its textures, water caustics, and fonts from relative paths inside `runtime/`.)*

---

## How to Build on Windows

The repo still includes the automated Windows build pipeline, which compiles all three native SKSE64 plugins (`GridInventory`, `OuroborosHUD`, and `OuroborosDialogue`) and packages a mod-manager-ready FOMOD zip.

**Requirements:**
- Windows (64-bit)
- **Visual Studio 2022** with the **Desktop development with C++** workload (includes MSVC and CMake 3.25+)
- **Git** installed and on your `PATH`

**Build steps:**
1. Clone this repository into a normal non-system folder (for example `D:\Ouroboros-UI` or `E:\Ouroboros-UI`; the build script intentionally blocks Windows system directories like `C:\Program Files`).
2. Double-click **`RUN-ME.bat`** in the repo root (or run `BUILD-AIO.bat` from a terminal).
   - It checks required assets, bootstraps `vcpkg`, compiles all three native plugins, runs the regression tests, extracts required fonts, and creates the installable FOMOD archive inside `dist/`.
3. Install the generated `.zip` from `dist/` with Mod Organizer 2 or Vortex.

*(No need to run `PREPARE-SOURCE.bat`; this repo already holds the prepared source tree.)*

**Developer note:** Check [`Ouroboros_UI_R86_Status_Handoff/HANDOFF-R86-STATUS.md`](Ouroboros_UI_R86_Status_Handoff/HANDOFF-R86-STATUS.md) and `Ouroboros_UI_R86_Package/` for the latest R86 work-in-progress notes. Two older unit-test assertions (`OuroborosLayoutTests` and `OuroborosCharacterRulesTests`) still expect pre-R85 coordinates and may need updating when running the full Windows test suite.

---

## Repository Structure

| Folder | Contents |
| --- | --- |
| `PC-Preview/` | Interactive browser preview (`START.html` & `Ouroboros_Silver_Fix62_PC_Preview.html`) |
| `native/` | C++ SKSE64 plugin source (`GridInventory`, `OuroborosHUD`, `OuroborosDialogue`) |
| `runtime/` | Runtime UI assets (Inventory, Menu Theme, Main Menu, Loading Menu, Prisma HUD, Prisma Dialogue) |
| `installer/` | FOMOD installer configs and Silver / Crimson / HUD / Time-mode options |
| `authoring/` | Single-source layout JSON (`approved-inventory-layout-r79.json`) and asset export scripts |
| `Ouroboros-UI-Sounds/` | Custom UI sound effects (button click, save load, main menu music) |
| `Ouroboros_UI_R86_Status_Handoff/` | Latest R86 continuation handoff notes and tooling |
| `Ouroboros_UI_R86_Package/` | Latest R86 layout and stats-housing update package |

---

## License, Credit & Permissions

This UI mod is precious to me and represents a huge amount of time and effort. I am making the source public so the community can inspect it, test it, and help finish it, under these rules (see [LICENSE.txt](LICENSE.txt)):

- **Credit is required:** Please always credit **Amanj Yadgar (`Conqueror-Of-Sahak`)** as the creator of Ouroboros UI.
- **Contributors get full credit:** Anyone who helps out or submits Pull Requests will of course receive full credit in the repo and in the final release!
- **Official release & Donation Points:** Only I have permission to upload the finished working **Ouroboros UI** mod to Nexus Mods (or other mod sites) and receive Donation Points or donations from it. Please do not re-upload the core mod or its files elsewhere. **Any money I make through donations or Nexus Donation Points will go directly toward my disabilities and living expenses**, so thank you for respecting this.
- **Reskins are welcome (Donation Points ON is allowed!):** Mod authors are welcome to make **reskins / retextures** for Ouroboros UI and publish them with **Donation Points enabled**, provided you credit me, ship only the reskin assets (do not re-upload the core mod wholesale), and **list the official Ouroboros UI mod as a required mod once it is uploaded to Nexus Mods**.
