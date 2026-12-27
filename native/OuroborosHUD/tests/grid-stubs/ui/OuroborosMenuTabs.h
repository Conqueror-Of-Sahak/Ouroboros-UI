#pragma once
namespace FUI::OuroborosMenuTabs {
enum class Page{kBackpack,kSpells,kEffects,kSkills,kMap};
inline Page page=Page::kBackpack;
inline Page CurrentPage(){return page;}
}
