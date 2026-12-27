// Compile the production queue/adapter/routing code against a minimal engine
// boundary. Deliberately provide no UI, LevelUpMenu or StatsMenu implementation.
#include <array>
#include <cstdint>
#include <cstdlib>
#include <functional>
#include <iostream>
#include <vector>
#include "ui/OuroborosMenuTabs.h"

static void Check(bool value)
{
    if(!value) { std::cerr << "Ouroboros progression flow regression failed\n"; std::abort(); }
}
namespace RE
{
    enum class ActorValue { kHealth, kMagicka, kStamina, kCarryWeight };
    enum class ACTOR_VALUE_MODIFIER { kPermanent };
    struct ActorValueOwner
    {
        std::array<float,4> values{100,100,100,300};
        float GetPermanentActorValue(ActorValue v) const { return values[static_cast<unsigned>(v)]; }
        void ModActorValue(ACTOR_VALUE_MODIFIER,ActorValue v,float amount) { values[static_cast<unsigned>(v)]+=amount; }
    };
    struct BGSPerk
    {
        struct Conditions { bool allowed=true; bool IsTrue(void*,void*) const { return allowed; } } perkConditions;
    };
    inline BGSPerk perk;
    struct TESForm { template<class T> static T* LookupByID(std::uint32_t id) { return id==1 ? &perk : nullptr; } };
    struct Actor { bool owned=false; };
    struct PlayerCharacter : Actor
    {
        struct PlayerSkills
        {
            struct Data { float xp=200,levelThreshold=100; } storage;
            Data* data=&storage;
            bool advanceWorks=true;
            unsigned advances=0;
            bool CanLevelUp() const { return data->xp>=data->levelThreshold; }
            void AdvanceLevel(bool addThreshold)
            {
                Check(!addThreshold); ++advances;
                // Earned level/XP are already visible. Claiming the attribute
                // advances only the threshold and does not issue a perk.
                if(advanceWorks) data->levelThreshold+=125;
            }
        } skills;
        struct Info { PlayerSkills* skills; } info{&skills};
        struct Stats { std::uint8_t perkCount=0; } stats;
        ActorValueOwner av;
        static PlayerCharacter* current;
        static PlayerCharacter* GetSingleton() { return current; }
        Info& GetInfoRuntimeData() { return info; }
        Stats& GetGameStatsData() { return stats; }
        ActorValueOwner* AsActorValueOwner() { return &av; }
        unsigned GetLevel() const { return 6; }
        bool HasPerk(BGSPerk*) const { return owned; }
    };
    PlayerCharacter* PlayerCharacter::current=nullptr;
    struct Setting { int GetInteger() const { return 10; } float GetFloat() const { return 5; } } setting;
    struct GameSettingCollection
    {
        static GameSettingCollection* GetSingleton() { static GameSettingCollection s; return &s; }
        Setting* GetSetting(const char*) { return &setting; }
    };
}
namespace REL
{
    template<class Fn> void RelocateVirtual(unsigned se,unsigned ae,RE::Actor* actor,RE::BGSPerk*,unsigned rank)
    { Check(se==0xFB && ae==0xFD && rank==0); actor->owned=true; }
}
namespace SKSE
{
    struct Tasks
    {
        std::vector<std::function<void()>> ui,game;
        void AddUITask(std::function<void()> f) { ui.push_back(f); }
        void AddTask(std::function<void()> f) { game.push_back(f); }
        static void Run(std::vector<std::function<void()>>& queue)
        { auto batch=std::move(queue); queue.clear(); for(auto& f:batch) f(); }
    } tasks;
    Tasks* GetTaskInterface() { return &tasks; }
    namespace log
    {
        template<class... T> void info(const char*,T...) {}
        template<class... T> void warn(const char*,T...) {}
    }
}
namespace FUI::OuroborosMenuTabs
{
    Page page=Page::kBackpack;
    unsigned customSkillsRequests=0;
    void OpenSkills() { ++customSkillsRequests; }
    void SetPage(Page value) { page=value; }
    Page CurrentPage() { return page; }
}
#include "../src/game/OuroborosProgression.cpp"

int main()
{
    using namespace FUI;
    using namespace FUI::Progression;
    for(int choice=0;choice<3;++choice) {
        RE::PlayerCharacter player; RE::PlayerCharacter::current=&player;
        CancelPending(); OuroborosMenuTabs::SetPage(OuroborosMenuTabs::Page::kBackpack);
        OuroborosXPState::playerXP.Reset(true);
        Check(OuroborosXPState::playerXP.Publish(OuroborosXPState::playerXP.BeginCapture(),200,100));
        Check(QueueAttribute(choice));
        Check(Busy() && TakeAttributeResult()==AttributeResult::pending && !QueueAttribute(choice));
        Check(player.stats.perkCount==0 && player.skills.advances==0);
        SKSE::Tasks::Run(SKSE::tasks.ui);
        // No popup/result polling has occurred. Points and routing must already
        // be committed, even if the chooser stopped drawing during the task.
        Check(!Busy() && player.stats.perkCount==1 && player.skills.advances==1);
        const auto shownXP=OuroborosXPState::playerXP.Read();
        Check(shownXP.valid && shownXP.current==200 && shownXP.required==225);
        Check(OuroborosMenuTabs::customSkillsRequests==static_cast<unsigned>(choice+1));
        Check(OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kBackpack);
        for(int n=0;n<3;++n) Check(player.av.values[n]==100+(n==choice?10:0));
        Check(player.av.values[3]==300+(choice==2?5:0));
        Check(TakeAttributeResult()==AttributeResult::applied && TakeAttributeResult()==AttributeResult::none);
        Check(!QueueAttribute(choice) && !PendingLevel());
        QueuePerk(1,1); SKSE::Tasks::Run(SKSE::tasks.ui);
        Check(player.owned && player.stats.perkCount==0 && TakePurchasedPerk()==1);
        QueuePerk(1,1); SKSE::Tasks::Run(SKSE::tasks.ui);
        Check(player.stats.perkCount==0 && TakePurchasedPerk()==0);
        Check(Sfx::perks==static_cast<unsigned>(choice+1)&&Sfx::levelUps==static_cast<unsigned>(choice+1));
    }
    RE::PlayerCharacter player; RE::PlayerCharacter::current=&player;
    OuroborosMenuTabs::SetPage(OuroborosMenuTabs::Page::kBackpack);
    Check(QueueAttribute(0)); CancelPending(); SKSE::Tasks::Run(SKSE::tasks.ui);
    Check(player.skills.advances==0 && player.stats.perkCount==0);
    Check(OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kBackpack);
    player.skills.advanceWorks=false;
    Check(QueueAttribute(0)); SKSE::Tasks::Run(SKSE::tasks.ui);
    Check(TakeAttributeResult()==AttributeResult::failed && player.av.values[0]==100 && player.stats.perkCount==0);
    Check(OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kBackpack && PendingLevel());
    Check(Sfx::levelUps==3&&Sfx::perks==3); // cancellation/failure cannot play rewards
    Check(OuroborosMenuTabs::customSkillsRequests==3); // Failed/cancelled rewards cannot open a menu.
    player.skills.advanceWorks=true;
    player.skills.storage.xp=350;
    Check(QueueAttribute(1)); SKSE::Tasks::Run(SKSE::tasks.ui);
    Check(TakeAttributeResult()==AttributeResult::applied && player.stats.perkCount==1 && PendingLevel());
    Check(QueueAttribute(2)); SKSE::Tasks::Run(SKSE::tasks.ui);
    Check(TakeAttributeResult()==AttributeResult::applied && player.stats.perkCount==2 && PendingLevel());
    Check(QueueAttribute(0)); SKSE::Tasks::Run(SKSE::tasks.ui);
    Check(TakeAttributeResult()==AttributeResult::applied && player.stats.perkCount==3 && !PendingLevel());
    CancelPending(); // Closing/reopening the inventory cannot erase banked points.
    Check(player.stats.perkCount==3 && !QueueAttribute(0));
    Check(Sfx::levelUps==6&&Sfx::perks==3);
    RE::perk.perkConditions.allowed=false;
    QueuePerk(1,1); SKSE::Tasks::Run(SKSE::tasks.ui);
    Check(Sfx::perks==3&&player.stats.perkCount==3&&!player.owned);
    RE::perk.perkConditions.allowed=true;
    // A paused attribute task queued in the previous session cannot publish
    // its completed scalar result after the XP snapshot has been reset.
    // Perk purchase must run on the UI queue while gameplay is paused.
    RE::PlayerCharacter perkPlayer;RE::PlayerCharacter::current=&perkPlayer;
    perkPlayer.stats.perkCount=2;CancelPending();
    QueuePerk(1,1);Check(SKSE::tasks.game.empty());
    CancelPending();SKSE::Tasks::Run(SKSE::tasks.ui);
    Check(!perkPlayer.owned&&perkPlayer.stats.perkCount==2);
    RE::perk.perkConditions.allowed=false;QueuePerk(1,1);SKSE::Tasks::Run(SKSE::tasks.ui);
    Check(!perkPlayer.owned&&perkPlayer.stats.perkCount==2);RE::perk.perkConditions.allowed=true;
    RE::PlayerCharacter previous; RE::PlayerCharacter::current=&previous;
    OuroborosXPState::playerXP.Reset(true);
    Check(QueueAttribute(0));
    OuroborosXPState::playerXP.Reset(true);
    SKSE::Tasks::Run(SKSE::tasks.ui);
    Check(TakeAttributeResult()==AttributeResult::applied && !OuroborosXPState::playerXP.Read().valid);
    std::cout << "Production flow: choose each attribute, award point, request custom Perk Tree, preserve transactional perk awards passed\n";
    std::cout << "Hidden chooser, duplicate clicks, queued cancellation, failed advance, reopen and stacked levels passed\n";
    std::cout << "Perk and level-up cues fire once after success, never after cancellation, refusal or duplicate claims passed\n";
}
