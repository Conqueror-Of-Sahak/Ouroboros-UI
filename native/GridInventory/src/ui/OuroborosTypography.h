#pragma once

namespace FUI::OuroborosTypography {
// Inventory authoring coordinates are 1536 x 864 (1.2 times the menu canvas).
// Call sites apply layout.scale exactly once. Focus never rescales text.
inline constexpr float Title = 31.2f;
inline constexpr float Section = 26.4f;
inline constexpr float Navigation = 21.6f;
inline constexpr float Primary = 24.f;
inline constexpr float Body = 21.6f;
inline constexpr float Label = 18.f;
inline constexpr float Value = 26.4f;
inline constexpr float Action = 18.f;
inline constexpr float Key = 16.f;
}


namespace FUI::OuroborosTypography::Concept43 {
// Measured hierarchy of the approved sheet, in 1536 x 864 design pixels.
// Each caller multiplies by layout.scale once; no condensed glyph transform.
inline constexpr float Navigation=18.f, Name=24.f, Heading=21.f;
inline constexpr float School=19.f, Spell=21.f, Body=22.f;
inline constexpr float StatLabel=12.f, StatValue=23.f;
inline constexpr float Regen=17.f, Percent=18.f, Party=11.f;
inline constexpr float FactLabel=13.f, FactValue=23.f, Footer=22.f;
}
