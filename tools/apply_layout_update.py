#!/usr/bin/env python3
import json
import copy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATH = ROOT / 'authoring/approved-inventory-layout-r79.json'

with open(PATH, 'r', encoding='utf-8') as f:
    data = json.load(f)

# Save copy of protected keys to assert zero change
PROTECTED = ['grid', 'sockets', 'equipment', 'party', 'nav', 'storage', 'tooltip']
saved_protected = {k: copy.deepcopy(data[k]) for k in PROTECTED}
saved_outerFrame = copy.deepcopy(data['rects']['outerFrame'])

# 1. Update sceneRects
data['sceneRects']['stats'] = [1144, 285, 408, 502]
data['sceneRects']['identity'] = [1144, 137, 408, 136]
data['sceneRects']['identityPortrait'] = [1147, 137, 128, 136]

# 2. Update rects
data['rects']['stats'] = [1144, 285, 408, 502]
data['rects']['identity'] = [1144, 137, 408, 136]
data['rects']['identityPortrait'] = [1147, 137, 128, 136]

# 3. Update identity
data['identity']['rect'] = [1144, 137, 408, 136]
data['identity']['fields'] = {
    "portrait": [1163, 149, 96, 113],
    "portraitFrame": [1147, 137, 128, 136],
    "name": [1281, 142, 271, 25],
    "raceLevel": [1281, 173, 271, 24],
    "race": [1281, 173, 75, 24],
    "level": [1360, 173, 192, 24],
    "xpText": [1281, 206, 271, 24],
    "xp": [1294, 247, 245, 11],
    "xpFrame": [1281, 239, 271, 27]
}

# 4. Update stats
data['stats']['rect'] = [1144, 285, 408, 502]
data['stats']['cells'] = {
    "health": [1144, 285, 134, 104],
    "magicka": [1281, 285, 134, 104],
    "stamina": [1418, 285, 134, 104],
    "armor": [1144, 398, 134, 104],
    "damage": [1281, 398, 134, 104],
    "carry": [1418, 398, 134, 104],
    "fire": [1144, 526, 200, 30],
    "frost": [1352, 526, 200, 30],
    "shock": [1144, 564, 200, 30],
    "poison": [1352, 564, 200, 30],
    "regen_health": [1144, 623, 408, 25],
    "regen_magicka": [1144, 660, 408, 25],
    "regen_stamina": [1144, 697, 408, 25],
    "gold": [1144, 752, 408, 29]
}
data['stats']['fields'] = {
    "healthLabel": [1152, 326, 118, 20],
    "healthValue": [1152, 350, 118, 26],
    "magickaLabel": [1289, 326, 118, 20],
    "magickaValue": [1289, 350, 118, 26],
    "staminaLabel": [1426, 326, 118, 20],
    "staminaValue": [1426, 350, 118, 26],
    "armorLabel": [1152, 439, 118, 20],
    "armorValue": [1152, 463, 118, 26],
    "damageLabel": [1289, 439, 118, 20],
    "damageValue": [1289, 463, 118, 26],
    "carryLabel": [1426, 439, 118, 20],
    "carryValue": [1426, 463, 118, 26],
    "fireLabel": [1178, 530, 95, 22],
    "fireValue": [1279, 530, 58, 22],
    "frostLabel": [1386, 530, 95, 22],
    "frostValue": [1487, 530, 58, 22],
    "shockLabel": [1178, 568, 95, 22],
    "shockValue": [1279, 568, 58, 22],
    "poisonLabel": [1386, 568, 95, 22],
    "poisonValue": [1487, 568, 58, 22],
    "regen_healthLabel": [1152, 624, 290, 23],
    "regen_healthValue": [1450, 624, 94, 23],
    "regen_magickaLabel": [1152, 661, 290, 23],
    "regen_magickaValue": [1450, 661, 94, 23],
    "regen_staminaLabel": [1152, 698, 290, 23],
    "regen_staminaValue": [1450, 698, 94, 23],
    "goldLabel": [1152, 754, 290, 25],
    "goldValue": [1450, 754, 94, 25]
}
data['stats']['icons'] = {
    "health": [1199, 295, 23, 23],
    "magicka": [1336, 295, 23, 23],
    "stamina": [1473, 295, 23, 23],
    "armor": [1199, 408, 23, 23],
    "damage": [1336, 408, 23, 23],
    "carry": [1473, 408, 23, 23],
    "fire": [1149, 529, 24, 24],
    "frost": [1357, 529, 24, 24],
    "shock": [1149, 567, 24, 24],
    "poison": [1357, 567, 24, 24]
}
data['stats']['resistanceHeading'] = [1144, 506, 408, 20]
data['stats']['dividers'] = [
    [1144, 608, 408, 6],
    [1152, 653, 392, 2],
    [1152, 690, 392, 2],
    [1144, 734, 408, 6]
]

# 5. Update footer with housingEllipses
data['footer']['housingEllipses'] = [
    {"cx": 836, "cy": 893, "rx": 375, "ry": 32, "alpha": 0.55},
    {"cx": 836, "cy": 892, "rx": 310, "ry": 24, "alpha": 0.45},
    {"cx": 836, "cy": 892, "rx": 220, "ry": 18, "alpha": 0.35}
]

# Verify protected keys
for k in PROTECTED:
    assert data[k] == saved_protected[k], f"Protected key {k} was altered!"
assert data['rects']['outerFrame'] == saved_outerFrame, "outerFrame was altered!"

with open(PATH, 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2)
    f.write('\n')

print("Successfully applied layout updates to approved-inventory-layout-r79.json")
