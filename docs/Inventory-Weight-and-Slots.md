# Inventory weight and slot guide

A slot is one backpack cell. Read dimensions as columns × rows. The game uses the item's unit weight to choose a footprint from its physical category. Heavier items in the same category step up at weight thresholds. Long weapons need length, rigid armor needs width, and a folded cape packs down smaller than a metal ingot.

## Examples

The weights below are inputs to the sizing rule. A mod that changes a record's weight can move it into another band. The occupied area is the product of the two dimensions.

| Item | Unit weight | Footprint | Slots |
|---|---:|:---:|---:|
| Silver ring | 0.25 | 1 × 1 | 1 |
| Healing potion | 0.5 | 1 × 1 | 1 |
| Light travel cape, folded | 2 | 1 × 1 | 1 |
| Silver ingot | 1 | 2 × 1 | 2 |
| Heavy ingot | 6 | 2 × 2 | 4 |
| Oversized ingot | 24 | 3 × 2 | 6 |
| Leather cuirass | 6 | 3 × 3 | 9 |
| Iron cuirass | 30 | 4 × 4 | 16 |
| Steel plate armor | 38 | 5 × 5 | 25 |
| Iron gauntlets | 5 | 2 × 2 | 4 |
| Iron boots | 6 | 2 × 2 | 4 |
| Iron helmet | 5 | 2 × 2 | 4 |
| Iron shield | 12 | 2 × 3 | 6 |
| Dagger | 2 | 1 × 2 | 2 |
| Iron sword | 9 | 1 × 3 | 3 |
| Heavy greatsword | 40 | 2 × 5 | 10 |
| Warhammer | 30 | 3 × 5 | 15 |
| Bow | 12 | 2 × 4 | 8 |
| Arrow bundle | 0 | 1 × 4 | 4 |
| Crossbow bolts | 0 | 1 × 3 | 3 |
| Spell tome | 1 | 1 × 2 | 2 |
| Rolled scroll | 0.5 | 2 × 1 | 2 |
| Key | 0 | 1 × 1 | 1 |
| Soul gem | 1 | 1 × 1 | 1 |
| Ore chunk | 1 | 1 × 1 | 1 |
| Large hide | 5 | 2 × 3 | 6 |
| Haunch of meat | 3 | 1 × 2 | 2 |
| Tool head | 10 | 2 × 3 | 6 |


## Packing rules

A stack uses one footprint up to its stack limit. A stack of arrows takes four cells whether it contains one arrow or twenty. With the default 100-arrow limit, 101 arrows need two stacks and eight cells. Each unstackable weapon or piece of armor uses its own footprint. Rotating an item swaps its width and height and preserves its slot count.

Weight thresholds are inclusive. A heavy cuirass at 34.9 weight takes 16 slots. At 35 weight, the same category steps up to 25. Arrows and bolts have fixed lengths even when their records have zero weight.

Bags keep their authored storage interiors, and their exterior footprint cannot shrink below the authored bag size. A custom T- or L-shaped item keeps its cutouts. Count its occupied cells individually.

For ordinary clutter, tools, and unclassified weapons, the native sizing code can also use the two longest dimensions of the game record. This gives long, light objects room for their actual length. The item's mesh keeps its proportions inside the resulting rectangle.

After an upgrade, items keep an old position when the new footprint fits. In an old shelved bag that is too small for an item, open the bag and choose **Recover** to pick up the displaced stack.

## Category reference

Each entry gives the minimum unit weight followed by its width × height in cells. A weight between two thresholds uses the lower threshold. The last band covers all heavier items. Categories with identical rules share a row.

| Item family | Minimum weight → footprint |
|---|---|
| Arrows | 0 → 1×4 |
| Bolts | 0 → 1×3 |
| Armor accessories, Pauldrons | 0 → 1×2 · 2 → 2×2 · 8 → 2×3 · 18 → 3×3 · 35 → 3×4 |
| Amulets, Rings, Ingredients, Keys, Gems | 0 → 1×1 · 3 → 1×2 · 10 → 2×2 · 35 → 2×3 |
| Heavy cuirasses | 0 → 3×3 · 16 → 4×4 · 35 → 5×5 · 56 → 5×6 · 80 → 6×6 |
| Light cuirasses | 0 → 2×3 · 5 → 3×3 · 12 → 3×4 · 24 → 4×4 · 38 → 4×5 · 60 → 5×5 |
| Folded capes | 0 → 1×1 · 3 → 1×2 · 8 → 2×2 · 15 → 2×3 · 30 → 3×3 |
| Circlets, Helmets, Hoods | 0 → 1×2 · 3 → 2×2 · 10 → 2×3 · 22 → 3×3 |
| Clothes | 0 → 1×2 · 2 → 2×2 · 7 → 2×3 · 15 → 3×3 · 30 → 3×4 |
| Boots, Shoes | 0 → 1×2 · 3 → 2×2 · 10 → 2×3 · 23 → 3×3 |
| Gloves, Gauntlets | 0 → 1×2 · 5 → 2×2 · 12 → 2×3 · 28 → 3×3 |
| Shields | 0 → 2×2 · 7 → 2×3 · 15 → 3×3 · 25 → 3×4 · 42 → 4×4 |
| Books, Skill books, Spell tomes | 0 → 1×2 · 4 → 2×2 · 10 → 2×3 · 25 → 3×3 |
| Notes | 0 → 1×1 · 2 → 1×2 · 8 → 2×2 · 20 → 2×3 |
| Prepared food, Raw food, Animal parts | 0 → 1×1 · 2 → 1×2 · 5 → 2×2 · 12 → 2×3 · 22 → 3×3 · 45 → 3×4 |
| Drinks, Poisons, Potions | 0 → 1×1 · 1.5 → 1×2 · 4 → 2×2 · 12 → 2×3 · 30 → 3×3 |
| Unclassified items, Clutter | 0 → 1×1 · 3 → 1×2 · 7 → 2×2 · 15 → 2×3 · 30 → 3×3 · 55 → 4×4 · 90 → 5×5 |
| Hides | 0 → 1×2 · 2 → 2×2 · 5 → 2×3 · 12 → 3×3 · 25 → 3×4 |
| Ingots | 0 → 2×1 · 6 → 2×2 · 24 → 3×2 · 80 → 3×3 |
| Ore, Soul gems | 0 → 1×1 · 2 → 1×2 · 8 → 2×2 · 20 → 2×3 · 50 → 3×3 |
| Tools | 0 → 1×2 · 3 → 2×2 · 10 → 2×3 · 24 → 3×3 · 40 → 3×4 |
| Scrolls | 0 → 2×1 · 3 → 3×1 · 10 → 3×2 · 30 → 4×2 |
| Battleaxes, Warhammers | 0 → 2×4 · 16 → 2×5 · 30 → 3×5 · 54 → 3×6 · 80 → 4×6 |
| Bows | 0 → 2×4 · 14 → 2×5 · 30 → 3×5 · 55 → 3×6 |
| Crossbows | 0 → 2×3 · 12 → 3×3 · 22 → 3×4 · 40 → 4×4 |
| Daggers | 0 → 1×2 · 5 → 1×3 · 12 → 2×3 · 28 → 2×4 |
| Greatswords | 0 → 2×4 · 12 → 2×5 · 45 → 3×5 · 70 → 3×6 |
| Maces, War axes | 0 → 1×3 · 10 → 2×3 · 18 → 2×4 · 32 → 3×4 · 55 → 3×5 |
| Other weapons | 0 → 1×2 · 5 → 1×3 · 12 → 2×3 · 24 → 2×4 · 45 → 3×5 |
| Staves, One-handed swords | 0 → 1×3 · 10 → 1×4 · 16 → 2×4 · 30 → 2×5 · 55 → 3×5 |
