#pragma once
#include "ui/OuroborosTooltipReference63.h"

// Legacy metadata retains tier identity and colour. The current renderer uses
// four unchanged supplied gem frames through OuroborosGemTooltipFrames79,
// proportional corners/rails and one source ornament beneath the live title.
namespace FUI::OuroborosTooltipArt {
using Artwork=OuroborosTooltipReference63::Artwork;
inline const Artwork& For(unsigned tier){return OuroborosTooltipReference63::For(tier);}
inline constexpr OuroborosTooltipLayout::Metrics Metrics(unsigned){return {};}
inline constexpr float TitleFontSize=22.f,BodyFontSize=17.f; // retained legacy text API
}
