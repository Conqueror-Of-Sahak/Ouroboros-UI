CRIMSON RELIC — PLAYER HUD
Version 1.1 TEST

Ouroboros UI is a standalone fantasy-style player HUD for Skyrim,
built using Prisma UI.

FEATURES

- Health, Magicka and Stamina meters
- Current / maximum numeric values
- Dynamic resource filling
- Maximum-stat-based meter length scaling
- Configurable HUD size and position
- In-game layout sliders for HUD size and X/Y position
- Automatically hides during menus and loading screens
- Designed as a more ornate alternative to minimalist Skyrim HUDs

REQUIREMENTS

- SKSE
- Address Library for SKSE Plugins
- Prisma UI
- Prisma UI Settings Menu (required only for the in-game layout page)

INSTALLATION

Install with Mod Organizer 2 or another mod manager.

Make sure all requirements are installed and launch Skyrim through SKSE.

IN-GAME HUD LAYOUT

With Prisma UI Settings Menu installed, press F10 and select:
Ouroboros UI Player HUD -> HUD Layout

Available controls:
- HUD size
- Horizontal position
- Vertical position

The HUD watches its settings file and applies saved layout changes automatically.
The approved visual design itself is not altered by these controls; the complete HUD
is moved and uniformly scaled as one unit.

FILE CONFIGURATION

Defaults remain available in:
PrismaUI/views/OuroborosHUD/crimson-config.js

Saved in-game layout values are stored in:
PrismaUI/views/OuroborosHUD/crimson-settings.json

CREDITS

Ouroboros UI — GuerrillaZ

Uses Prisma UI as an external dependency.
See THIRD-PARTY-NOTICES.txt for third-party licensing information.
