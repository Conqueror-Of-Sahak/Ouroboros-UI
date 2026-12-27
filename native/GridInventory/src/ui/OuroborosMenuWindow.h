#pragma once

#include "ui/OuroborosLayout.h"
#include "ui/OuroborosBookCover.h"
#include "ui/OuroborosFogMorph.h"
#include "ui/Theme.h"

namespace FUI::OuroborosMenuWindow {
inline constexpr const char* Name="##ouroboros_character_main";

// The shared silver family replaces the old menu perimeter at this owner.
// Character/equipment art and the independent Scaleform Journal keep theirs.
inline void DrawFrame(const OuroborosLayout::Layout& layout, ImDrawList* draw=ImGui::GetWindowDrawList(), bool inventory=false,
                      OuroborosBookCover::FrameProfile profile=OuroborosBookCover::FrameProfile::Standard) {
    const auto first=static_cast<unsigned>(draw->IdxBuffer.Size);
    const auto bounds=inventory?OuroborosLayout::InventoryShell(layout):layout.shell;
    OuroborosBookCover::Frame(bounds,OuroborosBookCover::Kind::Wide,profile).Paint(draw);
    OuroborosFogMorph::KeepSharedArtwork(draw,first);
}
}
