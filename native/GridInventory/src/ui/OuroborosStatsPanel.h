#pragma once
#include "ui/OuroborosLayout.h"
#include <string>
namespace FUI::OuroborosParty { struct Snapshot; }
namespace FUI::OuroborosStatsPanel {
OuroborosLayout::Rect LedgerRect(const OuroborosLayout::Layout&);
OuroborosLayout::Rect CarryControl(const OuroborosLayout::Layout&);
void Draw(const OuroborosLayout::Layout&,float damage,const std::string& gold,const OuroborosParty::Snapshot* follower=nullptr);
void DrawIdentity(const OuroborosLayout::Layout&,const OuroborosParty::Snapshot*);
}
