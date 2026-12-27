#pragma once
#include <imgui.h>
#include <cmath>
#include "ui/OuroborosInventoryLayout79.h"
#include "ui/OuroborosLayout.h"

namespace FUI::OuroborosFooterHousing {
inline void Draw(ImDrawList* dl, const OuroborosLayout::Layout& l) {
    if (!dl) return;
    for (const auto& e : OuroborosInventoryLayout79::FooterHousing) {
        const auto center = l.Map(OuroborosLayout::Concept({e.cx, e.cy, 0, 0}));
        const float rx = e.rx * OuroborosLayout::kConceptToReference * l.scale;
        const float ry = e.ry * OuroborosLayout::kConceptToReference * l.scale;
        const int numSegments = 32;
        const ImU32 centerCol = IM_COL32(6, 6, 8, static_cast<int>(e.alpha * 255.f));
        const ImU32 edgeCol = IM_COL32(6, 6, 8, 0);

        const ImVec2 c{center.x, center.y};
        const unsigned int centerIdx = static_cast<unsigned int>(dl->VtxBuffer.Size);
        dl->PrimReserve(numSegments * 3, numSegments + 1);
        dl->PrimWriteVtx(c, {0.5f, 0.5f}, centerCol);
        for (int i = 0; i <= numSegments; ++i) {
            const float a = (static_cast<float>(i) / static_cast<float>(numSegments)) * 6.28318530718f;
            const ImVec2 p{c.x + std::cos(a) * rx, c.y + std::sin(a) * ry};
            dl->PrimWriteVtx(p, {0.5f, 0.5f}, edgeCol);
        }
        for (int i = 0; i < numSegments; ++i) {
            dl->PrimWriteIdx(static_cast<ImDrawIdx>(centerIdx));
            dl->PrimWriteIdx(static_cast<ImDrawIdx>(centerIdx + 1 + i));
            dl->PrimWriteIdx(static_cast<ImDrawIdx>(centerIdx + 1 + i + 1));
        }
    }
}
}
