"""Execute production spell-manager transactions with typed RE/SKSE test doubles.
Optional --imgui syntax-checks the production popup against real ImGui headers.
This does not compile the Windows DLL or validate Skyrim engine behaviour.
"""
from pathlib import Path
import argparse, subprocess, tempfile
STUB = r'''
#pragma once
#include <algorithm>
#include <cassert>
#include <cstdint>
#include <cstring>
#include <functional>
#include <map>
#include <set>
#include <string>
#include <vector>
namespace logger { template<class...T> void error(T...){} template<class...T> void warn(T...){} }
namespace RE {
namespace MagicSystem { enum class SpellType{kSpell,kPower,kLesserPower,kVoicePower,kAbility,kDisease}; }
struct TESFile {std::string name;const char* GetFilename(){return name.c_str();}};
struct SpellItem;
struct TESForm {static inline std::map<std::uint32_t,SpellItem*> forms;template<class T>static T* LookupByID(std::uint32_t id){auto i=forms.find(id);return i==forms.end()?nullptr:static_cast<T*>(i->second);}};
struct SpellItem:TESForm {std::uint32_t id,local;TESFile* file;std::string name;MagicSystem::SpellType type;
 SpellItem(std::uint32_t i,std::uint32_t l,TESFile* f,std::string n,MagicSystem::SpellType t):id(i),local(l),file(f),name(n),type(t){forms[id]=this;}
 TESFile* GetFile(int){return file;}const char* GetName(){return name.c_str();}std::uint32_t GetFormID(){return id;}std::uint32_t GetLocalFormID(){assert(file);return local;}auto GetSpellType(){return type;}
};
struct PlayerCharacter {static PlayerCharacter* GetSingleton(){static PlayerCharacter p;return &p;}
 bool loaded=true,failRemove=false,failAdd=false;std::set<SpellItem*> known;
 bool Is3DLoaded(){return loaded;}bool HasSpell(SpellItem* s){return known.contains(s);}bool RemoveSpell(SpellItem*s){if(failRemove)return false;return known.erase(s)>0;}bool AddSpell(SpellItem*s){if(failAdd)return false;return known.insert(s).second;}
};
struct MagicFavorites {static MagicFavorites* GetSingleton(){static MagicFavorites f;return &f;}std::vector<TESForm*> spells;
 void RemoveFavorite(TESForm*f){std::erase(spells,f);}void SetFavorite(TESForm*f){if(std::find(spells.begin(),spells.end(),f)==spells.end())spells.push_back(f);}
};
struct TESDataHandler {static TESDataHandler* GetSingleton(){static TESDataHandler d;return &d;}template<class T>T* LookupForm(std::uint32_t id,std::string_view name){for(auto [_,s]:TESForm::forms)if(s->file&&s->file->name==name&&s->local==id)return static_cast<T*>(s);return nullptr;}};
}
namespace SKSE {
struct TaskInterface {std::vector<std::function<void()>> work;void AddUITask(std::function<void()> task){work.push_back(task);}void Run(){auto tasks=std::move(work);work.clear();for(auto& t:tasks)t();}};
inline TaskInterface* GetTaskInterface(){static TaskInterface q;return &q;}
struct SerializationInterface {std::uint32_t type{},version{};std::vector<std::uint8_t> bytes;bool OpenRecord(std::uint32_t t,std::uint32_t v){type=t;version=v;bytes.clear();return true;}bool WriteRecordData(const void* p,std::uint32_t n){auto b=static_cast<const std::uint8_t*>(p);bytes.assign(b,b+n);return true;}std::uint32_t ReadRecordData(void* p,std::uint32_t n){n=std::min(n,std::uint32_t(bytes.size()));std::memcpy(p,bytes.data(),n);return n;}bool ResolveFormID(std::uint32_t old,std::uint32_t& value){value=old;return RE::TESForm::forms.contains(old);}};
}
'''
UIROOT = r'''
#pragma once
struct ImFont;
namespace FUI::UIRoot {inline bool session=true;inline bool IsSessionOpen(){return session;}void NoteOverlayRect();ImFont* ReadableFont();}
'''
TABS = r'''
#pragma once
namespace FUI::OuroborosMenuTabs {enum class Page{kBackpack,kSpells,kEffects,kSkills,kMap};inline Page page=Page::kSpells;inline Page CurrentPage(){return page;}}
'''
THEME = r'''
#pragma once
#include <imgui.h>
namespace FUI::Theme {
float SnapAbs(float);bool MaterialPanel(ImDrawList*,ImVec2,ImVec2,unsigned int);
void RasterContentFrame(ImDrawList*,ImVec2,ImVec2,bool,bool=false);
ImVec2 TrackedSize(const char*,float,float);
void TextOutlined(ImDrawList*,ImVec2,ImU32,const char*,float=0,float=0);
void RasterPlaque(ImDrawList*,ImVec2,ImVec2,bool,bool,bool=false);
}
'''
TEST = r'''
#include "PCH.h"
#include "game/OuroborosSpellArchive.h"
#include "ui/UIRoot.h"
#include "ui/OuroborosMenuTabs.h"
#include "ui/Wheeler.h"
#include <iostream>
namespace A=FUI::OuroborosSpellArchive;
int main(){
 using T=RE::MagicSystem::SpellType;
 RE::TESFile base{"Skyrim.esm"},mod{"Magic.esl"};
 RE::SpellItem fire(0x12e8,0x12e8,&base,"Flames",T::kSpell),power(0xfe002812,0x812,&mod,"Power",T::kPower),voice(19,19,&base,"Shout internal",T::kVoicePower),ability(20,20,&base,"Passive",T::kAbility),dynamic(0xff002233,0x2233,nullptr,"Dynamic",T::kSpell);
 auto*p=RE::PlayerCharacter::GetSingleton();auto*f=RE::MagicFavorites::GetSingleton();auto*q=SKSE::GetTaskInterface();
 p->known={&fire,&power,&voice,&ability,&dynamic};f->SetFavorite(&fire);
 assert(A::CanForget(&fire)&&A::CanForget(&power)&&!A::CanForget(&voice)&&!A::CanForget(&ability)&&!A::CanForget(&dynamic));
 // Cancel and save-switch guards invalidate already enqueued UI work.
 assert(A::QueueForget(fire.id));A::CancelPending();q->Run();assert(p->HasSpell(&fire)&&A::Count()==0);
 assert(A::QueueForget(fire.id));A::Revert();q->Run();assert(p->HasSpell(&fire)&&A::Count()==0);
 assert(A::QueueForget(fire.id));FUI::UIRoot::session=false;q->Run();assert(p->HasSpell(&fire)&&A::Count()==0);FUI::UIRoot::session=true;
 assert(A::QueueForget(fire.id));FUI::OuroborosMenuTabs::page=FUI::OuroborosMenuTabs::Page::kMap;q->Run();assert(p->HasSpell(&fire)&&A::Count()==0);FUI::OuroborosMenuTabs::page=FUI::OuroborosMenuTabs::Page::kSpells;
 p->failRemove=true;assert(A::QueueForget(fire.id));q->Run();assert(A::TakeResult()==A::Result::failed&&A::Count()==0&&p->HasSpell(&fire));p->failRemove=false;
 assert(A::QueueForget(fire.id));assert(!A::QueueForget(power.id));q->Run();assert(A::TakeResult()==A::Result::forgotten&&!p->HasSpell(&fire)&&f->spells.empty()&&FUI::Wheeler::unequipped==&fire);
 auto entry=A::Snapshot()[0].entry;assert(entry.favourite);
 p->failAdd=true;assert(A::QueueRestore(entry));q->Run();assert(A::TakeResult()==A::Result::failed&&A::Count()==1&&!p->HasSpell(&fire));p->failAdd=false;
 // Per-save codec restores the archive, not the game-owned known-spell list.
 SKSE::SerializationInterface save;A::Save(&save);A::Revert();assert(A::Count()==0);
 A::Load(&save,save.version,save.bytes.size());assert(A::Count()==1&&!p->HasSpell(&fire));
 assert(A::QueueRestore(entry));q->Run();assert(A::TakeResult()==A::Result::restored&&p->HasSpell(&fire)&&f->spells.size()==1&&A::Count()==0);
 assert(A::QueueForget(power.id));q->Run();auto archived=A::Snapshot()[0].entry;A::Save(&save);
 RE::TESForm::forms.erase(power.id);A::Revert();A::Load(&save,save.version,save.bytes.size());
 assert(A::Count()==1&&!A::Snapshot()[0].available);assert(A::QueueRestore(archived));q->Run();assert(A::TakeResult()==A::Result::unavailable&&A::Count()==1);
 // Missing plugin restored at a different load-order index (ESL) resolves stable ID.
 power.id=0xfe124812;RE::TESForm::forms[power.id]=&power;
 assert(A::Snapshot()[0].available);assert(A::QueueRestore(archived));q->Run();assert(A::TakeResult()==A::Result::restored&&p->HasSpell(&power)&&A::Count()==0);
 assert(A::QueueForget(fire.id));q->Run();entry=A::Snapshot()[0].entry;
 p->AddSpell(&fire);assert(A::Snapshot()[0].known);assert(A::QueueRestore(entry));q->Run();assert(A::Count()==0&&p->HasSpell(&fire));
 A::Revert();A::Load(&save,save.version+1,save.bytes.size());assert(A::Count()==0);
 save.bytes.resize(5);A::Load(&save,save.version,save.bytes.size());assert(A::Count()==0);
 p->loaded=false;assert(!A::QueueForget(fire.id));p->loaded=true;
 std::cout<<"Production archive adapter: forget/restore, favourites, missing plugin, ESL order, stale task, corrupt record passed\n";
}
'''
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--imgui',type=Path);args=parser.parse_args()
 root=Path(__file__).resolve().parents[1];source=root/'native/GridInventory/src'
 with tempfile.TemporaryDirectory(prefix='spell-archive-check-') as temp:
  tmp=Path(temp);(tmp/'game').mkdir();(tmp/'ui').mkdir()
  for sub in ['game/OuroborosSpellArchive.cpp','game/OuroborosSpellArchive.h','game/OuroborosSpellArchiveRules.h','ui/OuroborosSpellArchiveUI.cpp','ui/OuroborosSpellArchiveUI.h']:(tmp/sub).write_bytes((source/sub).read_bytes())
  for name,text in {'PCH.h':STUB,'ui/UIRoot.h':UIROOT,'ui/OuroborosMenuTabs.h':TABS,'ui/Theme.h':THEME,'ui/Wheeler.h':'#pragma once\nnamespace RE{struct SpellItem;} namespace FUI::Wheeler{inline RE::SpellItem* unequipped{};inline void UnequipManagedSpell(RE::SpellItem*s){unequipped=s;}}','ui/OuroborosSpellPreview.h':'#pragma once\nnamespace RE{struct TESForm;}namespace FUI::OuroborosSpellPreview{void Select(RE::TESForm*);}','test.cpp':TEST}.items():(tmp/name).write_text(text)
  flags=['g++','-std=c++23','-Wall','-Wextra','-Werror','-I'+str(tmp)]
  subprocess.run([*flags,str(tmp/'game/OuroborosSpellArchive.cpp'),str(tmp/'test.cpp'),'-o',str(tmp/'test')],check=True)
  subprocess.run([str(tmp/'test')],check=True)
  if args.imgui:
   subprocess.run([*flags,'-I'+str(args.imgui.resolve()),'-fsyntax-only',str(tmp/'ui/OuroborosSpellArchiveUI.cpp')],check=True)
   print('Production popup syntax passed against real ImGui headers; Windows/Skyrim execution unverified')
if __name__=='__main__':main()
