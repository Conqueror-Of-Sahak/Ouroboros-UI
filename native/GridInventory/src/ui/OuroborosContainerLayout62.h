#pragma once
#include "ui/OuroborosConceptWorld62.h"

namespace FUI::OuroborosContainerLayout62 {
using Rect=OuroborosLayout::Rect;
inline constexpr int VisibleRows=15;
inline constexpr Rect Shell{118,80,1434,793};
inline constexpr Rect PlayerWindow{174,111,655,677};
inline constexpr Rect PartnerWindow{846,111,654,677};
// The native inventory owns17logical columns. The illustrated example used
// irregular item-sized subdivisions, so both actual boards share620/17
// square cells. Their15logical rows remain intact and overflow scrolls.
inline constexpr Rect PlayerBoard{193,178,620,620.f/17.f*VisibleRows};
inline constexpr Rect PartnerBoard{869,178,620,620.f/17.f*VisibleRows};
inline constexpr Rect PlayerTitle{337,118,346,38};
inline constexpr Rect PartnerTitle{1004,118,376,38};
inline constexpr Rect PartnerFooter{874,735,610,43};
inline constexpr Rect Capacity{241,813,270,36};
inline constexpr Rect Prompts{552,811,960,42};
inline OuroborosLayout::Layout Fit(float w,float h,int columns){return OuroborosConceptWorld62::Fit(w,h,columns);}
inline Rect Screen(const OuroborosLayout::Layout& l,Rect r){return OuroborosConceptWorld62::Screen(l,r);}
}
