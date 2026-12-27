// Synthetic game boundary for check_perk_preview_native.py. Rendering calls
// below are extracted from the production page; this file is never installed.
#include "engine.h"
#include <utility>
#include "ui/UIRoot.h"
#include "ui/IconCache.h"
#include "ui/OuroborosMenuTabs.h"
#include "ui/OuroborosPages.h"
#include "ui/OuroborosMagicLayout.h"
#include "ui/OuroborosPageModel.h"
#include "ui/OuroborosPerkRules.h"
#include "ui/OuroborosPageAssets.h"
#include "ui/OuroborosSpriteBounds.h"
#include "ui/OuroborosStars.h"
#include "ui/OuroborosConstellationArt.cpp"
namespace FUI::OuroborosFogMorph{inline void KeepCategoryArt(ImDrawList*,unsigned){}}
namespace FUI::OuroborosMenuController{inline bool PromptGamepad(){return false;}}
namespace FUI::OuroborosButtonAudio{inline bool Play(std::string_view){return false;}inline std::string Key(const char*p){return p;}}
namespace FUI::Sfx{inline void PageClick(){}}
namespace FUI::Progression{inline unsigned purchased{},grants{};inline bool Busy(){return false;}inline unsigned TakePurchasedPerk(){return std::exchange(purchased,0);}}
namespace FUI::OuroborosPages {
using Rect=OuroborosLayout::Rect;
namespace Model=OuroborosPageModel;
constexpr ImU32 kSilver=IM_COL32_WHITE,kMuted=IM_COL32(204,216,228,255),kIce=IM_COL32(173,229,255,255);
OuroborosPerkRules::Confirmation g_perkConfirm;
std::atomic<bool>g_perkConfirmOpen{false},g_closePerkConfirm{false},g_resetSkills{false};std::atomic<int>g_skillStep{0};
RE::FormID g_unlockPulsePerk{};double g_unlockPulseAt=-100;
constexpr std::array<RE::ActorValue,18>kSkills={RE::ActorValue::kOneHanded,RE::ActorValue::kTwoHanded,RE::ActorValue::kArchery,RE::ActorValue::kBlock,RE::ActorValue::kSmithing,RE::ActorValue::kHeavyArmor,RE::ActorValue::kLightArmor,RE::ActorValue::kPickpocket,RE::ActorValue::kLockpicking,RE::ActorValue::kSneak,RE::ActorValue::kAlchemy,RE::ActorValue::kSpeech,RE::ActorValue::kAlteration,RE::ActorValue::kConjuration,RE::ActorValue::kDestruction,RE::ActorValue::kIllusion,RE::ActorValue::kRestoration,RE::ActorValue::kEnchanting};
inline const char* SkillName(RE::ActorValue a){static const char*names[]={"One-Handed","Two-Handed","Archery","Block","Smithing","Heavy Armor","Light Armor","Pickpocket","Lockpicking","Sneak","Alchemy","Speech","Alteration","Conjuration","Destruction","Illusion","Restoration","Enchanting"};return names[int(a)-6];}
inline int OwnedRanks(RE::PlayerCharacter*p,RE::BGSPerk*b){return p->HasPerk(b)?1:0;}
inline int RankCount(RE::BGSPerk*b){return b->nextPerk?2:1;}
inline RE::BGSPerk* NextRank(RE::PlayerCharacter*p,RE::BGSPerk*b){return p->HasPerk(b)?nullptr:b;}
inline std::string Description(RE::BGSPerk*,RE::BGSPerk*){return "Cast Destruction spells for half magicka. This description is supplied by the fixture; production reads the installed perk record.";}
inline void RequirementList(RE::PlayerCharacter*,RE::BGSPerk*,Rect r,float){ImGui::SetCursorScreenPos({r.x,r.y});ImGui::TextUnformatted("Destruction 60 / 25\nPrerequisite learned");}
inline const IconCache::Icon*OuroborosPerkNodeAtlas(bool){return nullptr;}
inline int PerkGlyphIndex(RE::BGSPerk*,RE::ActorValue){return 0;}
inline void DrawGlyph(ImDrawList*,int,ImVec2,ImVec2,ImU32){}
inline ImU32 Alpha(ImU32 c,int alpha){return (c&~IM_COL32_A_MASK)|(ImU32(alpha)<<IM_COL32_A_SHIFT);}
inline void QueueBuyPerk(RE::FormID rank,RE::FormID base){auto*p=RE::PlayerCharacter::GetSingleton();auto*r=RE::TESForm::LookupByID<RE::BGSPerk>(rank);if(r&&p->stats.perkCount&&!p->HasPerk(r)&&r->perkConditions.allowed){p->owned.insert(r);--p->stats.perkCount;++Progression::grants;Progression::purchased=base;}}
inline std::vector<RE::BGSSkillPerkTreeNode*> fixture;
inline std::set<int> visitedSkills;
inline std::vector<RE::BGSSkillPerkTreeNode*> CollectPerkNodes(RE::ActorValue av){visitedSkills.insert(int(av));return fixture;}
}
