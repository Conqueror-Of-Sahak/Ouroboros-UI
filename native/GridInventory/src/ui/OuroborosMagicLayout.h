#pragma once
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosHousing.h"
#include <algorithm>
#include <cstddef>
namespace FUI::OuroborosMagicLayout {
using Rect = OuroborosLayout::Rect;
// Current preview geometry measured from the approved Magic reference.
// Data, selection, model ownership and pagination remain native.
inline constexpr float K=1536.f/1672.f;
inline constexpr Rect Concept(Rect r){return {r.x*K,r.y*K,r.w*K,r.h*K};}
inline constexpr Rect SourceSchools{143,146,281,645};
inline constexpr Rect SourceNames{503,106,484,688};
inline constexpr Rect SourceInformation{1033,98,540,697};
inline constexpr Rect SourceFilter{528,204,455,34};
inline constexpr Rect SourceCount{526,736,200,36};
inline constexpr Rect SourcePager{716,736,130,36};
inline constexpr Rect SourceArchive{848,733,140,38};
inline constexpr Rect SourceFacts{1068,497,470,155};
inline constexpr Rect SourceDescription{1058,688,505,108};
inline constexpr Rect SourceDetailTitle{1103,133,430,38};
inline constexpr Rect SourceListTitle{533,133,450,38};
inline constexpr Rect SourceSchoolTitle{143,133,277,38};
inline constexpr Rect SourceFooter{102,831,1488,64};
inline constexpr Rect SchoolRowSource(int i){return {157,203+i*64.5f,267,64.5f};}
inline constexpr Rect SpellRowSource(std::size_t i){return {533,262+static_cast<float>(i)*64,454,64};}
inline constexpr Rect EffectRowSource(std::size_t i){return {533,283+static_cast<float>(i)*99,454,99};}
inline constexpr Rect Schools=OuroborosMagicLayout::Concept(SourceSchools);
inline constexpr float SchoolContentInset=0.f;
inline constexpr Rect Names=OuroborosMagicLayout::Concept(SourceNames);
inline constexpr Rect Preview=OuroborosMagicLayout::Concept(SourceInformation);
inline constexpr Rect Information=Preview;
inline constexpr Rect LivePreview=Concept({1085,200,445,290});
inline constexpr Rect EffectList=Names;
inline constexpr Rect EffectInformation=Information;
inline constexpr std::size_t SpellsPerPage=6, EffectsPerPage=4;
// Shared, engine-independent mapping for the measured world-menu canvas.
// Native rendering and portable geometry checks use this same transform.
inline OuroborosLayout::Layout Fit(float width,float height,int columns) {
 auto l=OuroborosLayout::Fit(width,height,columns);
 l.scale=(std::min)(width/1536.f,height/(941.f*K));
 l.offset={(width-1536.f*l.scale)*.5f,(height-941.f*K*l.scale)*.5f};l.viewport={0,0,width,height};
 l.shell=l.outerFrame=l.Map(Concept({56,70,1560,860}));l.wide=l.Map(Concept({92,116,1488,728}));
 l.prompts=l.Map(OuroborosMagicLayout::Concept(SourceFooter));l.navBackdrop=l.Map(Concept({303,9,1068,99}));
 l.navTitle=l.Map(Concept({735,43,208,48}));l.navNeighbours={l.Map(Concept({478,43,249,48})),l.Map(Concept({945,43,244,48}))};
 l.tabs.fill({0,0,0,0});return l;
}
inline Rect Panel(const OuroborosLayout::Layout& layout,Rect reference) {return layout.Map(reference);}
inline Rect Fixed(const OuroborosLayout::Layout& layout,Rect reference) {return layout.Map(reference);}
inline Rect PreviewBacking(const OuroborosLayout::Layout& layout) {
 const auto frame=Fixed(layout,LivePreview);const float inset=2*layout.scale;
 return {frame.x+inset,frame.y+inset,frame.w-2*inset,frame.h-2*inset};
}
inline Rect PreviewAperture(const OuroborosLayout::Layout& layout) {return PreviewBacking(layout);}
inline std::size_t PageCount(std::size_t count,std::size_t capacity) {
    return capacity ? (std::max)(std::size_t{1},count/capacity+(count%capacity!=0)) : 1;
}
inline std::size_t ClampPage(std::size_t page,std::size_t count,std::size_t capacity) {
    return (std::min)(page,PageCount(count,capacity)-1);
}
}
