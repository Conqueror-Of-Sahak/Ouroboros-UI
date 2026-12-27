#pragma once

namespace FUI::OuroborosCatalogue {
// Categories only change emphasis. Packing, ownership and input use physical cells.
enum Group { All, Arms, Alchemy, Books, Keys, Goods };
inline constexpr bool Matches(int selected, int itemGroup) {
    return selected == All || selected == itemGroup;
}
}
