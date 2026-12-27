#pragma once
#include "ui/OuroborosConceptWorld62.h"
#include "ui/OuroborosMenuFinish80.h"
#include "ui/OuroborosReferenceNavigationData63.h"
#include "ui/OuroborosApprovedReference79.h"
#include "ui/OuroborosSharedMenuLayout79.h"
#include <vector>

namespace FUI::OuroborosConceptNavigation62 {
using Rect=OuroborosLayout::Rect;using Layout=OuroborosLayout::Layout;
using Profile=OuroborosReferenceNavigationData63::Profile;
inline Profile OriginalProfile(int tab,bool mcm=false){
 namespace N=OuroborosReferenceNavigationData63;
 switch(tab){
  case 0:return N::InventoryProfile;case 2:return N::PerkProfile;
  case 3:return N::MapProfile;case 4:return N::JournalProfile;
  case 5:return mcm?N::McmProfile:N::SystemProfile;
  default:return N::MagicProfile;
 }
}
// Six destinations share the header. The selected tab rises while the
// bottom edge, icon proportions and input badges keep their authored sizes.
inline Rect Move(Rect r,float x,float y){return {r.x+x,r.y+y,r.w,r.h};}
inline Profile Get(int tab,bool mcm=false){
 auto p=OriginalProfile(tab,mcm);namespace A=OuroborosInventoryLayout79;
 p.body={A::Outer.x,A::Outer.y,A::Outer.w,A::Outer.h};
 p.frame={A::Navigation.x,A::Navigation.y,A::Navigation.w,A::Navigation.h};p.title={};
 const auto& left=A::NavTriggers[0];const auto& right=A::NavTriggers[1];
 p.left=p.keyLeft={left.x,left.y,left.w,left.h};p.right=p.keyRight={right.x,right.y,right.w,right.h};
 return p;
}
inline Rect TabSource(int selected,std::size_t index){
 const auto r=OuroborosInventoryLayout79::NavTabs[index];const float lift=selected==int(index)?OuroborosInventoryLayout79::NavSelectedLift:0.f;return {r.x,r.y-lift,r.w,r.h};
}
inline Layout Fit(float w,float h,int columns,int selected,bool=false){
 auto l=OuroborosLayout::FitInventory(w,h,columns);
 for(std::size_t i=0;i<l.tabs.size();++i)l.tabs[i]=l.Map(OuroborosLayout::Concept(TabSource(selected,i)));
 return l;
}
inline Rect Key(const Layout& l,int,int side,bool=false){return l.navNeighbours[side?1:0];}
inline Rect Icon(const Layout& l,std::size_t index){
 namespace A=OuroborosInventoryLayout79;
 const auto& source=A::NavTabs[index];const auto& icon=A::NavIcons[index];
 const float s=OuroborosLayout::kConceptToReference*l.scale;
 const float left=(icon.x-source.x)*s,top=(icon.y-source.y)*s;
 const float right=(source.x+source.w-icon.x-icon.w)*s,bottom=(source.y+source.h-icon.y-icon.h)*s;
 const auto& r=l.tabs[index];return {r.x+left,r.y+top,icon.w*s,icon.h*s};
}
// The approved tab silhouette, leather and icon are sampled from one unchanged
// reference atlas. Raised tabs 1..6 add height only below their icon, so the
// sculpted head never becomes a taller semicircle or a stretched emblem.
inline bool PaintReferenceTab(ImDrawList*dl,const OuroborosApprovedReference79::Component&part,Rect r,float,bool,bool){return OuroborosApprovedReference79::PaintAt(dl,part,r);}
inline void InventoryTab(ImDrawList* dl,const Layout& l,std::size_t index,bool hovered,bool held,bool enabled=true,bool selected=false){
 if(!dl||index>=OuroborosInventoryLayout79::NavTabs.size())return;
 const auto r=l.tabs[index];const float u=OuroborosLayout::kConceptToReference*l.scale;
 const float press=held?2*u:hovered?-u:0;
 const Rect dst{r.x,r.y+press,r.w,r.h};
 namespace A=OuroborosOriginalAssets81;
  const A::Asset* assets[]={&A::TabInventory,&A::TabMagic,&A::TabPerks,&A::TabMap,&A::TabJournal,&A::TabSystem};
  A::Paint(dl,*assets[index],dst,IM_COL32(255,255,255,enabled?255:130));
  if(selected)dl->AddLine({r.x+r.w*.25f,r.Bottom()-3*u},{r.x+r.w*.75f,r.Bottom()-3*u},IM_COL32(82,194,239,255),1.5f*u);

 (void)enabled;
}
// Individual arched buttons own the header art on every page. No rectangular
// title/previous/next rail is painted behind or over the shared icon strip.
inline void Paint(ImDrawList* draw,const Layout& l,int tab,bool=false,bool=true,bool handoff=false){
 // Inventory already owns this exact perimeter; all other routes keep it
 // above their content, including while the shared header survives a handoff.
 if(tab!=0||handoff)OuroborosOuterFrame79::Paint(draw,l.Map(OuroborosLayout::Concept(OuroborosSharedMenuLayout79::Outer)),OuroborosLayout::kConceptToReference*l.scale);
}
inline bool Hit(const Layout& l,ImVec2 p){
 const auto inside=[&](Rect r){return p.x>=r.x&&p.y>=r.y&&p.x<r.Right()&&p.y<r.Bottom();};
 if(l.navTitle.w<=0)for(const auto& tab:l.tabs)if(inside(tab))return true;
 return inside(l.navTitle)||inside(l.navNeighbours[0])||inside(l.navNeighbours[1]);
}
}
