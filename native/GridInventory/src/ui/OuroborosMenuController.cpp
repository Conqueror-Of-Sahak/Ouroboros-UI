#include "ui/OuroborosMenuController.h"
#include "ui/OuroborosMenuTabs.h"
#include "ui/OuroborosFogSettings.h"
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosConceptNavigation62.h"
#include "ui/OuroborosMapContainment79.h"
#include "ui/OuroborosMenuWindow.h"
#include "ui/OuroborosBookCover.h"
#include "ui/UIRoot.h"
#include "ui/Grid.h"
#include "ui/GridMenu.h"
#include "ui/LootBarter.h"
#include "ui/Wheeler.h"
#include "ui/OuroborosLevelUp.h"
#include "ui/Sfx.h"
#include "ui/Theme.h"
#include <atomic>
#include <chrono>
#include <cmath>

namespace FUI::OuroborosMenuController {
namespace {
using namespace OuroborosNavigationRules;
constexpr std::string_view kOverlay = "OuroborosNavigationMenu";
std::atomic<int> requested{int(Destination::kNone)};
std::atomic<bool> mouseDown{false},skipTabMotion{false};
std::atomic<float> navWidth{}, navHeight{}, stripBottom{};
Transition transition;
std::atomic<int> handoffTab{int(Destination::kNone)};
std::chrono::steady_clock::time_point began;
bool mouseWasDown{};
std::atomic<int> journalAction{int(Destination::kNone)};
// Read Scaleform on the UI thread. The input/render hooks only read these snapshots.
std::atomic<int> visibleJournalPage{int(Destination::kNone)};
std::atomic<bool> journalHeaderReady{false}, journalModal{false};
std::atomic<bool> questBookExpanded{false};
std::atomic<bool> configurationOpen62{false};
std::atomic<int> pendingJournalPage{int(Destination::kNone)};
std::chrono::steady_clock::time_point nextJournalProbe{}, journalDeadline{};
bool journalHeaderHidden{};
std::atomic<int> promptDevice{-1}; // -1: no physical input observed yet
OuroborosMapContainment79::ButtonGate mapButtonGate;
std::atomic<bool> mapContainedReady79{false};

std::uint32_t TabKey(int direction) {
    // Quest_Journal handles GAMEPAD_L2/R2 navigation. The game's CLIK
    // InputDelegate maps keyboard VK_NUMPAD5/8 to those same navigation codes.
    // Use the physical numpad keys, independently of Num Lock. Do not borrow
    // PrevPage/NextPage from book/debug contexts: they are different actions.
    static const auto previous = static_cast<std::uint32_t>(GetPrivateProfileIntA(
        "Controls", "KeyboardTabPrevious", 76, ".\\Data\\SKSE\\Plugins\\OuroborosMenuControls.ini"));
    static const auto next = static_cast<std::uint32_t>(GetPrivateProfileIntA(
        "Controls", "KeyboardTabNext", 72, ".\\Data\\SKSE\\Plugins\\OuroborosMenuControls.ini"));
    const auto key = direction < 0 ? previous : next;
    return key > 0 && key < 255 ? key : 0;
}

bool Enabled() {
    static const bool enabled = GetPrivateProfileIntA("Controls", "Enabled", 1,
        ".\\Data\\SKSE\\Plugins\\OuroborosMenuControls.ini") != 0;
    return enabled;
}
OpenMenus Snapshot() {
    auto* ui = RE::UI::GetSingleton();
    return ui ? OpenMenus{ui->IsMenuOpen(GridInventoryMenu::MENU_NAME),
        ui->IsMenuOpen(RE::StatsMenu::MENU_NAME), ui->IsMenuOpen(RE::MapMenu::MENU_NAME),
        ui->IsMenuOpen(RE::JournalMenu::MENU_NAME), ui->IsMenuOpen(RE::TweenMenu::MENU_NAME)} : OpenMenus{};
}
std::string BlockReason(bool explicitTab = false) {
    auto* ui = RE::UI::GetSingleton();
    auto* player = RE::PlayerCharacter::GetSingleton();
    if (!ui || !player) return "game not ready";
    const auto open = Snapshot();
    if (const auto* controls = RE::ControlMap::GetSingleton()) {
        if (controls->GetRuntimeData().textEntryCount > 0) return "native text entry";
        if (!Any(open) && !controls->IsMenuControlsEnabled()) return "menu controls disabled";
    }
    if (player->IsDead()) return "player dead";
    if (Wheeler::IsOpen()) return "equipment wheel";
    if (OuroborosLevelUp::HudInteractive()) return "level-up control";
    // A clicked tab intentionally leaves the search field. Stale ImGui text
    // focus from the previous render must not veto that mouse selection.
    if (!explicitTab && open.grid && UIRoot::IsTextInputActive()) return "grid text entry";
    if (open.grid && UIRoot::IsSuppressed()) return "grid suppressed";
    if (open.grid && LootBarter::CurrentMode() != LootBarter::Mode::kNormal) return "container/barter";
    for (auto name : {"CharSelectMenu", "Main Menu", "Loading Menu", "Dialogue Menu", "MessageBoxMenu",
                     "RemapMenu", "Console", "RaceSex Menu", "Lockpicking Menu", "Book Menu"})
        if (ui->IsMenuOpen(name)) return name;
    for (const auto& [name, entry] : ui->menuMap) {
        if (!entry.menu || !ui->IsMenuOpen(name)) continue;
        if (BlocksNavigation(name.c_str(), entry.menu->menuFlags.underlying())) return name.c_str();
    }
    return {};
}
bool Blocked() { return !BlockReason().empty(); }
void Send(std::string_view name, RE::UI_MESSAGE_TYPE type) {
    if (auto* queue = RE::UIMessageQueue::GetSingleton()) queue->AddMessage(name, type, nullptr);
}
void CloseScreens(OpenMenus s) {
    if (s.grid) UIRoot::Close(false);
    if (s.tree) Send(RE::StatsMenu::MENU_NAME, RE::UI_MESSAGE_TYPE::kHide);
    if (s.map) Send(RE::MapMenu::MENU_NAME, RE::UI_MESSAGE_TYPE::kHide);
    if (s.journal) Send(RE::JournalMenu::MENU_NAME, RE::UI_MESSAGE_TYPE::kHide);
    if (s.tween) Send(RE::TweenMenu::MENU_NAME, RE::UI_MESSAGE_TYPE::kHide);
}
// Hide just the old three tab clips while the unified strip owns navigation.
void JournalHeader(RE::GFxValue& journal, bool hide) {
    if (journalHeaderHidden==hide) return;
    for (const char* name : {"QuestsTab","StatsTab","SystemTab","previousTabButton","nextTabButton"}) {
        RE::GFxValue button,value;
        if (!journal.GetMember(name,&button) || !button.GetMember("_visible",&value)) continue;
        if (hide) {
            button.SetMember("__OuroborosWasVisible44",value);
            button.SetMember("_visible",RE::GFxValue(false));
        } else if (button.GetMember("__OuroborosWasVisible44",&value) && value.IsBool()) {
            button.SetMember("_visible",value);
        }
    }
    journalHeaderHidden=hide;
}

void QueueJournalPage(Destination d) {
    journalDeadline=std::chrono::steady_clock::now()+std::chrono::seconds(5);
    pendingJournalPage=int(d);
    nextJournalProbe={};
}

void OwnJournalFrame() {
    auto* ui=RE::UI::GetSingleton();
    const auto journal=ui?ui->GetMenu(RE::JournalMenu::MENU_NAME):nullptr;
    if(!journal||!journal->uiMovie){configurationOpen62=false;return;}
    const bool nativeShell=Enabled()&&Theme::IsOuroborosLayout()&&UIRoot::TryInitD3D();
    RE::GFxValue root;
    if(journal->uiMovie->GetVariable(&root,"_root")&&root.IsObject())
        root.SetMember("__OuroborosNativeSharedShell79",RE::GFxValue(nativeShell));
    if(!nativeShell){configurationOpen62=false;return;}
    RE::GFxValue route;
    configurationOpen62=journal->uiMovie->GetVariable(&route,"_root.__OuroborosConceptSystemRoute62")&&route.IsString()&&std::string_view(route.GetString())=="mcm";
    // The actual quest movie sets this only after its fitted leather is ready.
    // Its own tab, popup and MCM changes remain authoritative for the shared rim.
    RE::GFxValue wide;
    questBookExpanded=journal->uiMovie->GetVariable(&wide,"_root.__OuroborosQuestWide") && wide.IsBool() && wide.GetBool();
    constexpr const char* paths[]={"_root.QuestJournalFader.__OuroborosEdging.art",
        "_root.ConfigPanelFader.__OuroborosEdging.art", "_root.__OuroborosEdging.art"};
    for(const auto* path:paths){
        RE::GFxValue edge,visible;
        if(journal->uiMovie->GetVariable(&edge,path) && edge.GetMember("_visible",&visible) && visible.IsBool() && visible.GetBool())
            edge.SetMember("_visible",RE::GFxValue(false));
    }
}
// Keep Scaleform references inside the live movie. The shared book and footer sit outside Page_mc.
using JournalClock=std::chrono::steady_clock;
int paintIndex=-1;
JournalClock::time_point paintStart{};
int paintDuration{};
double pageAlpha=100.;
bool paintFog{},paintEntrance{},instantJournalEntrance{};
void StopJournalPaint(RE::GFxValue& journal) {
    if(paintIndex<0)return;
    RE::GFxValue page,fog;
    if(journal.GetMember("__tabFog",&fog) && fog.IsObject())fog.Invoke("stop",nullptr);
    if(journal.GetMember("__tabPaintPage",&page) && page.IsDisplayObject())
        page.SetMember("_alpha",RE::GFxValue(pageAlpha));
    journal.DeleteMember("__tabFog");
    journal.DeleteMember("__tabPaintPage");
    paintIndex=-1;
}
void AdvanceJournalPaint(RE::GFxValue& journal,JournalClock::time_point now) {
    if(paintIndex<0)return;
    const double t=std::clamp(std::chrono::duration<double,std::milli>(now-paintStart).count()/paintDuration,0.,1.);
    if(t>=1. || skipTabMotion.load()){StopJournalPaint(journal);return;}
    const double mix=t*t*(3.-2.*t);
    RE::GFxValue fog,nodes,page;
    if(paintFog && journal.GetMember("__tabFog",&fog) && fog.GetMember("nodes",&nodes) && nodes.IsArray()){
        for(unsigned i=0;i<nodes.GetArraySize();++i){
            RE::GFxValue args[2];args[1]=RE::GFxValue(mix);
            if(nodes.GetElement(i,&args[0]))fog.Invoke("draw",nullptr,args,2);
        }
    }else if(journal.GetMember("__tabPaintPage",&page) && page.IsDisplayObject()){
        page.SetMember("_alpha",RE::GFxValue(pageAlpha*mix));
    }
}
void StartJournalPaint(RE::GFxMovieView* movie,RE::GFxValue& journal,int index,JournalClock::time_point now) {
    StopJournalPaint(journal);
    constexpr const char* names[]={"QuestsFader","StatsFader","SystemFader"};
    RE::GFxValue fader,page,alpha;
    if(skipTabMotion.load() || !journal.GetMember(names[index],&fader) || !fader.GetMember("Page_mc",&page) ||
       !page.IsDisplayObject() || !page.GetMember("_alpha",&alpha) || !alpha.IsNumber())return;
    pageAlpha=alpha.GetNumber();
    if(pageAlpha<=0.)return;
    paintIndex=index;paintStart=now;paintDuration=OuroborosFogSettings::MenuFadeMs;paintFog=false;
    journal.SetMember("__tabPaintPage",page);
    RE::GFxValue fog,nodes;
    // The journal's global timeline is still. Borrow its authored black masks only for the incoming page body.
    if(OuroborosFogSettings::Enabled() &&
       movie->GetVariable(&fog,"_root.__OuroborosThemeDriver.__crController.fog") && fog.IsObject()){
        fog.Invoke("stop",nullptr);
        fog.SetMember("scopeName",RE::GFxValue("journal-content"));
        RE::GFxValue args[]={page,RE::GFxValue(0)};
        fog.Invoke("collect",nullptr,args,2);
        if(fog.GetMember("nodes",&nodes) && nodes.IsArray() && nodes.GetArraySize()>0){
            journal.SetMember("__tabFog",fog);
            paintDuration=OuroborosFogSettings::MenuDurationMs();paintFog=true;
        }
    }
    AdvanceJournalPaint(journal,now);
}
void UpdateJournal() {
    OwnJournalFrame();
    const auto now=std::chrono::steady_clock::now();
    if (paintIndex<0 && pendingJournalPage.load()==int(Destination::kNone) && now<nextJournalProbe) return;
    auto* ui=RE::UI::GetSingleton();
    auto menu=ui ? ui->GetMenu(RE::JournalMenu::MENU_NAME) : nullptr;
    RE::GFxValue journal,current,button,disabled,locked,group;
    if (!menu || !menu->uiMovie || !menu->uiMovie->GetVariable(&journal,"_root.QuestJournalFader.Menu_mc"))return;
    AdvanceJournalPaint(journal,now);
    if (now<nextJournalProbe)return;
    nextJournalProbe=now+std::chrono::milliseconds(85);
    if (!journal.GetMember("iCurrentTab",&current) || !current.IsNumber() ||
        !journal.GetMember("QuestsTab",&button) || !button.GetMember("disabled",&disabled) ||
        !journal.GetMember("TabButtonGroup",&group)) {
        journalHeaderReady=false; journalModal=false;
        if (now>journalDeadline) pendingJournalPage=int(Destination::kNone);
        return;
    }
    const int index=static_cast<int>(current.GetNumber());
    // SkyUI disables its own tabs during MCM and modal interactions. Inherit that policy.
    const bool ready=index>=0 && index<int(kJournalPages.size()) && !(disabled.IsBool() && disabled.GetBool()) &&
        !(journal.GetMember("bTabsDisabled",&locked) && locked.IsBool() && locked.GetBool());
    journalModal=!ready;
    JournalHeader(journal,ready);
    journalHeaderReady=ready;
    const auto previous=Destination(visibleJournalPage.load());
    if (ready) visibleJournalPage=int(kJournalPages[index]);
    else StopJournalPaint(journal);
    if (now>journalDeadline) pendingJournalPage=int(Destination::kNone);
    if (!ready) return;
    const int wanted=JournalIndex(Destination(pendingJournalPage.exchange(int(Destination::kNone))));
    if (wanted<0 || wanted==index) {
        if(!instantJournalEntrance && (paintEntrance || (JournalIndex(previous)>=0 && previous!=kJournalPages[index])))
            StartJournalPaint(menu->uiMovie.get(),journal,index,now);
        paintEntrance=false;instantJournalEntrance=false;
        return;
    }
    constexpr const char* names[]={"QuestsTab","StatsTab","SystemTab"};
    RE::GFxValue item,event;
    if (!journal.GetMember(names[wanted],&item)) return;
    menu->uiMovie->CreateObject(&event);
    event.SetMember("item",item);
    // Use the game's own tab lifecycle and R43a's deferred click/change animation.
    if (journal.Invoke("onTabClick",nullptr,&event,1)){
        group.Invoke("setSelectedButton",nullptr,&item,1);
        nextJournalProbe={};
    }
}

void ShowScreen(Destination d) {
    if (IsGrid(d)) { OuroborosMenuTabs::SetPage(static_cast<OuroborosMenuTabs::Page>(d)); UIRoot::Open(); }
    else if (d == Destination::kMap) Send(RE::MapMenu::MENU_NAME, RE::UI_MESSAGE_TYPE::kShow);
    else if (JournalIndex(d)>=0) {
        instantJournalEntrance=skipTabMotion.load();
        paintEntrance=InTabHandoff() && !instantJournalEntrance;
        QueueJournalPage(d);
        Send(RE::JournalMenu::MENU_NAME, RE::UI_MESSAGE_TYPE::kShow);
    }
}
ButtonAction ActionFor(const RE::ButtonEvent* b) {
    if (!b || !Enabled()) return ButtonAction::kPass;
    const auto device=b->GetDevice(); const auto id=b->GetIDCode();
    using Pad=RE::BSWin32GamepadDevice::Keys;
    Key key=Key::kOther;
    if(device==RE::INPUT_DEVICE::kKeyboard) {
        if(id==0x17)key=Key::kInventory;
        else if(id==0x01)key=Key::kJournal;
        else if(id!=0 && id==TabKey(-1))key=Key::kLeft;
        else if(id!=0 && id==TabKey(1))key=Key::kRight;
    } else if(device==RE::INPUT_DEVICE::kGamepad) {
        if(id==Pad::kBack)key=Key::kInventory;
        else if(id==Pad::kStart)key=Key::kJournal;
        else if(id==Pad::kLeftShoulder)key=Key::kLeft;
        else if(id==Pad::kRightShoulder)key=Key::kRight;
        else if(id==Pad::kB)key=Key::kCancel;
    } else if(device==RE::INPUT_DEVICE::kMouse && id==0)key=Key::kMouse;
    if(key==Key::kOther)if(const auto* ue=RE::UserEvents::GetSingleton();ue && b->QUserEvent()==ue->tweenMenu)
        key=Key::kTween;
    if(key==Key::kOther)return ButtonAction::kPass;
    const auto s=Snapshot();
    if(s.grid && device==RE::INPUT_DEVICE::kGamepad && id==Pad::kBack)return ButtonAction::kPass;
    // The grid already tracks complete gamepad press/release pairs on its
    // render thread. Keep that owner, including release events around popups,
    // instead of consuming half of a pair and leaving a shoulder held.
    if(s.grid && (key==Key::kLeft || key==Key::kRight) &&
       (device==RE::INPUT_DEVICE::kGamepad || !Theme::IsOuroborosLayout()))
        return ButtonAction::kPass;
    return Decide(key,s,Blocked(),(s.grid && UIRoot::HasBlockingWindow()) || (s.journal && !journalHeaderReady.load()),MouseOverTabs() && b->IsDown(),mouseDown.load());
}
void Perform(ButtonAction a, RE::ButtonEvent* b, bool bothShoulders) {
    if (a == ButtonAction::kMouse) { mouseDown = b->IsPressed(); return; }
    if (!b->IsDown()) return;
    if (a == ButtonAction::kJournal) Request(Destination::kJournal);
    else if (a == ButtonAction::kInventory) {
        if (Snapshot().grid) {
            SKSE::GetTaskInterface()->AddUITask([] {
                if (Blocked()) return;
                if (Grid::IsHolding()) { Grid::CancelHold(); return; }
                if (!UIRoot::CloseTopWindow()) Request(Destination::kGameplay);
            });
        } else Request(Destination::kBackpack);
    } else if (!bothShoulders && (a == ButtonAction::kLeft || a == ButtonAction::kRight)) {
        OuroborosMenuTabs::Step(a == ButtonAction::kLeft ? -1 : 1);
    }
}

class NavigationMenu final : public RE::IMenu {
public:
    static RE::IMenu* Create() {
        UIRoot::TryInitD3D();
        auto* m = new NavigationMenu();
        m->menuFlags.set(RE::UI_MENU_FLAGS::kCustomRendering, RE::UI_MENU_FLAGS::kAllowSaving,
            RE::UI_MENU_FLAGS::kRequiresUpdate);
        // No input context, cursor ownership, pause, movement or camera flag.
        // StatsMenu/MapMenu keep all of their normal rendering and input.
        m->depthPriority = 100;
        return m;
    }
    void AdvanceMovie(float dt, std::uint32_t now) override { Tick(); IMenu::AdvanceMovie(dt, now); }
    void PostDisplay() override { if (NativeFrameVisible()) UIRoot::RenderNavigation(); }
    RE::UI_MESSAGE_RESULTS ProcessMessage(RE::UIMessage& message) override {
        // Input is filtered narrowly at MenuControls; the overlay itself
        // must never swallow an event intended for the actual vanilla menu.
        return IMenu::ProcessMessage(message);
    }
};
}

void Register() {
    logger::info("[Ouroboros navigation] stability-candidate-3: enabled={} Back=Inventory Start=Journal", Enabled());
    if (auto* ui = RE::UI::GetSingleton()) ui->Register(kOverlay, NavigationMenu::Create);
}
void ObserveInput(RE::InputEvent* event) {
    if (!event) return;
    if (auto* button = event->AsButtonEvent(); button && button->IsDown()) {
        static unsigned reports = 0;
        static const bool diagnostics = GetPrivateProfileIntA("Controls", "Diagnostics", 0,
            ".\\Data\\SKSE\\Plugins\\OuroborosMenuControls.ini") != 0;
        const auto device = button->GetDevice();
        const auto code = button->GetIDCode();
        using Pad = RE::BSWin32GamepadDevice::Keys;
        const bool menuShortcut = (device == RE::INPUT_DEVICE::kGamepad && (code == Pad::kBack || code == Pad::kStart)) ||
            (device == RE::INPUT_DEVICE::kKeyboard && (code == 0x17 || code == 0x01));
        if (diagnostics && menuShortcut && reports++ < 20) {
            const auto* controls = RE::ControlMap::GetSingleton();
            const auto reason=BlockReason();
            logger::info("[Ouroboros navigation] device={} code={} event={} action={} blocked={} textEntry={} grid={} reason={}",
                static_cast<int>(device), code, button->QUserEvent().c_str(), static_cast<int>(ActionFor(button)),
                !reason.empty(), controls ? controls->GetRuntimeData().textEntryCount : 0, Snapshot().grid, reason);
        }
        if (button->GetDevice() == RE::INPUT_DEVICE::kGamepad) promptDevice = 1;
        else if (button->GetDevice() == RE::INPUT_DEVICE::kKeyboard ||
                 button->GetDevice() == RE::INPUT_DEVICE::kMouse) promptDevice = 0;
    } else if (auto* stick = event->AsThumbstickEvent()) {
        if (stick->xValue * stick->xValue + stick->yValue * stick->yValue > .1225f) promptDevice = 1;
    } else if (auto* mouse = event->AsMouseMoveEvent()) {
        if (std::fabs(static_cast<float>(mouse->mouseInputX)) > 1 || std::fabs(static_cast<float>(mouse->mouseInputY)) > 1) promptDevice = 0;
    }
}
bool PromptGamepad() {
    // Inventory footer, shoulder labels and magic category prompts share the
    // same physical input observer. Other menus retain their existing policy.
    if(UIRoot::IsBoardLive())return UIRoot::GamepadInputActive();
    const int device = promptDevice.load();
    if (device >= 0) return device == 1;
    auto* input = RE::BSInputDeviceManager::GetSingleton();
    return input && input->IsGamepadEnabled();
}
std::string TabKeyLabel(int direction) {
    if (PromptGamepad()) return direction < 0 ? "LB" : "RB";
    const auto code = TabKey(direction);
    if (code == 0x4C) return "Num 5";
    if (code == 0x48) return "Num 8";
    if (!code) return "--";
    wchar_t name[64]{};
    const LONG scan = (static_cast<LONG>(code & 0x7F) << 16) | ((code & 0x80) ? (1L << 24) : 0);
    const int length = GetKeyNameTextW(scan, name, static_cast<int>(std::size(name)));
    if (length <= 0) return "--";
    const int bytes = WideCharToMultiByte(CP_UTF8, 0, name, length, nullptr, 0, nullptr, nullptr);
    std::string label(bytes, '\0');
    WideCharToMultiByte(CP_UTF8, 0, name, length, label.data(), bytes, nullptr, nullptr);
    return label;
}
void RequestNow(Destination target) {
    if (!Enabled() || target == Destination::kNone) return;
    requested.store(int(target));
    SKSE::GetTaskInterface()->AddUITask([] {
        if (requested.load() == int(Destination::kNone)) return;
        const auto reason = BlockReason(true);
        if (!reason.empty()) {
            logger::warn("[Ouroboros navigation] request={} blocked by {}", requested.load(), reason);
            requested = int(Destination::kNone); return;
        }
        if (auto* ui = RE::UI::GetSingleton(); ui && !ui->IsMenuOpen(kOverlay))
            Send(kOverlay, RE::UI_MESSAGE_TYPE::kShow);
    });
}
void Request(Destination target) {
    if(!Enabled() || target==Destination::kNone)return;
    if(journalAction.load()!=int(Destination::kNone))return;
    const auto s=Snapshot();
    const auto from=s.map?Destination::kMap:s.tree?Destination::kSkills:s.grid?
        static_cast<Destination>(OuroborosMenuTabs::CurrentPage()):HighlightedTab();
    const bool instant=IsWorldTab(target)||IsWorldTab(from);
    if(!UIRoot::NavigationAvailable() && !instant)return;
    skipTabMotion=instant;
    if(instant)UIRoot::CancelTabMotion();
    if (s.journal && JournalIndex(target)>=0) {
        if (!journalHeaderReady.load()) return;
        SKSE::GetTaskInterface()->AddUITask([target] {
            if (Snapshot().journal && !Blocked()) QueueJournalPage(target);
        });
        return;
    }
    if(s.journal){
        if (journalModal.load()) return;
        if(IsTab(target) || !OuroborosFogSettings::Enabled()){RequestNow(target);return;}
        journalAction=int(target);
        SKSE::GetTaskInterface()->AddUITask([target]{
            auto* ui=RE::UI::GetSingleton();auto journal=ui?ui->GetMenu(RE::JournalMenu::MENU_NAME):nullptr;
            RE::GFxValue root;
            if(journal && journal->uiMovie && journal->uiMovie->GetVariable(&root,"_root") && root.IsObject()){
                root.SetMember("__OuroborosExitScope48",RE::GFxValue(IsTab(target)?"journal-content":"all"));
                if(root.Invoke("__OuroborosBeginExternalExit",nullptr)){
                    Send(kOverlay,RE::UI_MESSAGE_TYPE::kShow);
                    return;
                }
            }
            journalAction=int(Destination::kNone);
            RequestNow(target);
        });
        return;
    }
    if(s.grid && IsGrid(target)){
        if(int(OuroborosMenuTabs::CurrentPage())==int(target)&&!UIRoot::TransitionBusy())return;
        OuroborosMenuTabs::ShowRequestedPage(static_cast<OuroborosMenuTabs::Page>(target));
        auto commit=[target]{OuroborosMenuTabs::SetPage(static_cast<OuroborosMenuTabs::Page>(target));};
        if(instant){commit();skipTabMotion=false;}
        else if(!UIRoot::DeferContentAction(commit,false,true))commit();
        return;
    }
    auto route=[target]{RequestNow(target);};
    if(IsTab(target)) {
        if(!instant && s.grid && UIRoot::DeferContentAction(route,false,true))return;
    } else if(UIRoot::DeferMenuAction(route,false))return;
    RequestNow(target);
}
void Tick() {
    UIRoot::TickMenuAction();
    {
        auto* ui=RE::UI::GetSingleton();
        auto map=ui?ui->GetMenu(RE::MapMenu::MENU_NAME):nullptr;
        RE::GFxValue ready;
        mapContainedReady79=map && map->uiMovie &&
            map->uiMovie->GetVariable(&ready,"_root.__OuroborosMapContained79") && ready.IsBool() && ready.GetBool();
    }
    if (Snapshot().journal) UpdateJournal();
    if(journalAction.load()!=int(Destination::kNone)){
        auto* ui=RE::UI::GetSingleton();auto journal=ui?ui->GetMenu(RE::JournalMenu::MENU_NAME):nullptr;
        RE::GFxValue root,finished;
        if(!journal || !journal->uiMovie){journalAction=int(Destination::kNone);}
        else if(journal->uiMovie->GetVariable(&root,"_root") && root.IsObject() &&
                root.GetMember("__OuroborosExitFinished",&finished) && finished.IsBool() && finished.GetBool()){
            RequestNow(Destination(journalAction.exchange(int(Destination::kNone))));
        } else return; // keep the overlay's AdvanceMovie alive until AS2 exits
    }
    const auto next = Destination(requested.exchange(int(Destination::kNone)));
    if (next != Destination::kNone) {
        // Grid can consume this request before the queued UI task runs. Keep
        // an updating owner alive before closing Grid, or the transition
        // would lose its only callback while waiting to open Map/Skills.
        if(auto* ui=RE::UI::GetSingleton();ui && !ui->IsMenuOpen(kOverlay))
            Send(kOverlay,RE::UI_MESSAGE_TYPE::kShow);
        handoffTab=IsTab(next)?int(next):int(Destination::kNone);
        transition.Request(next);
        began = std::chrono::steady_clock::now();
    }
    const auto s = Snapshot();
    if(transition.phase==Phase::kIdle) {
        if(!(s.tree||s.map||s.journal))if(auto* ui=RE::UI::GetSingleton();ui&&ui->IsMenuOpen(kOverlay))Send(kOverlay,RE::UI_MESSAGE_TYPE::kHide);
        return;
    }
    const auto target = transition.target;
    const auto reason = BlockReason(true);
    const bool blocked = !reason.empty();
    const bool expired = transition.phase != Phase::kIdle &&
        std::chrono::steady_clock::now() - began > std::chrono::seconds(5);
    // Keep the render owner alive before releasing the previous Skyrim menu.
    if (!blocked && !expired && IsTab(target)) {
        if (auto* ui=RE::UI::GetSingleton(); ui && !ui->IsMenuOpen(kOverlay)) {
            Send(kOverlay, RE::UI_MESSAGE_TYPE::kShow);
            return;
        }
    }
    switch (transition.Advance(s, blocked, expired)) {
    case Action::kClose: CloseScreens(s); break;
    case Action::kOpen: logger::info("[Ouroboros navigation] opening destination={}", int(target)); ShowScreen(target); break;
    case Action::kDone:
        logger::info("[Ouroboros navigation] completed destination={}", int(target));
        if (IsTab(target) && JournalIndex(target)<0) OuroborosMenuTabs::SetPage(static_cast<OuroborosMenuTabs::Page>(target));
        handoffTab=int(Destination::kNone);
        skipTabMotion=false;
        break;
    case Action::kAbort:
        skipTabMotion=false;paintEntrance=false;
        handoffTab=int(Destination::kNone);
        UIRoot::ResetMenuTransition(Snapshot().grid || Snapshot().tree || Snapshot().map);
        if (blocked) logger::warn("[Ouroboros navigation] destination={} interrupted by {}", int(target), reason);
        if (expired) { logger::warn("[Ouroboros navigation] menu transition timed out"); Sfx::Notify("The current menu could not finish closing."); }
        break;
    default: break;
    }
    if (transition.phase == Phase::kIdle && requested.load() == int(Destination::kNone) &&
        !(s.tree || s.map || s.journal)) {
        if (auto* ui=RE::UI::GetSingleton(); ui && ui->IsMenuOpen(kOverlay))
            Send(kOverlay, RE::UI_MESSAGE_TYPE::kHide);
    }
}
void Reset() {
    questBookExpanded=false;
    skipTabMotion=false;paintIndex=-1;paintEntrance=false;instantJournalEntrance=false;
    journalHeaderReady=false; journalModal=false; visibleJournalPage=int(Destination::kNone); pendingJournalPage=int(Destination::kNone);
    journalHeaderHidden=false; nextJournalProbe={};
    UIRoot::ResetMenuTransition();journalAction=int(Destination::kNone);
    handoffTab=int(Destination::kNone);
    requested = int(Destination::kNone); transition.Cancel(); mouseDown = false;
    stripBottom = 0; Send(kOverlay, RE::UI_MESSAGE_TYPE::kHide);
}
void OnMenuEvent(const RE::MenuOpenCloseEvent& e) {
    if (!Enabled()) return;
    if (e.menuName == GridInventoryMenu::MENU_NAME && e.opening &&
        IsNative(static_cast<Destination>(OuroborosMenuTabs::CurrentPage())))
        OuroborosMenuTabs::SetPage(OuroborosMenuTabs::Page::kBackpack);
    if (e.menuName == RE::TweenMenu::MENU_NAME && e.opening) {
        Send(RE::TweenMenu::MENU_NAME, RE::UI_MESSAGE_TYPE::kHide);
        return;
    }
    if (e.opening && (e.menuName == "CharSelectMenu" || e.menuName == "Loading Menu" || e.menuName == "Main Menu")) { Reset(); return; }
    if (e.menuName==RE::JournalMenu::MENU_NAME) {
        questBookExpanded=false;
        journalHeaderReady=false; journalModal=false;
        visibleJournalPage=int(Destination::kNone);
        journalHeaderHidden=false;
        nextJournalProbe={};
        if (e.opening) Send(kOverlay,RE::UI_MESSAGE_TYPE::kShow);
        else {
            auto* ui=RE::UI::GetSingleton();
            auto closing=ui?ui->GetMenu(RE::JournalMenu::MENU_NAME):nullptr;
            RE::GFxValue journal;
            if(paintIndex>=0 && closing && closing->uiMovie && closing->uiMovie->GetVariable(&journal,"_root.QuestJournalFader.Menu_mc"))StopJournalPaint(journal);
            paintIndex=-1;paintEntrance=false;instantJournalEntrance=false;
            pendingJournalPage=int(Destination::kNone); mouseDown=false; stripBottom=0;
        }
    }
    if (e.menuName == RE::StatsMenu::MENU_NAME || e.menuName == RE::MapMenu::MENU_NAME) {
        if (e.opening) {
            UIRoot::ResetMenuTransition(true);
            OuroborosMenuTabs::SetPage(e.menuName == RE::MapMenu::MENU_NAME ?
                OuroborosMenuTabs::Page::kMap : OuroborosMenuTabs::Page::kSkills);
            Send(kOverlay, RE::UI_MESSAGE_TYPE::kShow);
        } else { mouseDown = false; stripBottom = 0;
            if(transition.phase==Phase::kIdle)UIRoot::ResetMenuTransition();
        }
    }
}
Destination HighlightedTab() {
    const auto crossing=Destination(handoffTab.load());
    if(IsTab(crossing))return crossing;
    const auto open=Snapshot();
    if(open.map)return Destination::kMap;
    if(open.tree)return Destination::kSkills;
    if (open.journal) {
        const auto page=Destination(visibleJournalPage.load());
        if (JournalIndex(page)>=0) return page;
        const auto pending=Destination(pendingJournalPage.load());
        return JournalIndex(pending)>=0 ? pending : Destination::kJournal;
    }
    return static_cast<Destination>(OuroborosMenuTabs::HighlightedPage());
}
bool SkipTabMotion(){return skipTabMotion.load() || IsWorldTab(HighlightedTab());}
bool InTabHandoff() { return IsTab(Destination(handoffTab.load())); }
bool NativeTabsVisible() {
    const auto s = Snapshot();
    return Enabled() && (s.tree || s.map || (s.journal && journalHeaderReady.load())) && !s.grid && !Blocked();
}
bool NativeFrameVisible() {
    const auto s=Snapshot();
    if(!Enabled() || s.grid || !(s.tree||s.map||s.journal||IsTab(Destination(handoffTab.load()))))return false;
    auto* ui=RE::UI::GetSingleton();
    if(!ui)return false;
    for(const char* covering:{"CharSelectMenu","Main Menu","Loading Menu","Dialogue Menu","Console","RaceSex Menu","Book Menu","Lockpicking Menu"})
        if(ui->IsMenuOpen(covering))return false;
    return true;
}
bool MouseOverTabs() {
    const auto* cursor = RE::MenuCursor::GetSingleton();
    if(!cursor || stripBottom.load()<=0)return false;
    const auto layout=OuroborosConceptNavigation62::Fit(navWidth.load(),navHeight.load(),Grid::BaseCols(),TabIndex(HighlightedTab()),configurationOpen62.load());
    return OuroborosConceptNavigation62::Hit(layout,{cursor->cursorPosX,cursor->cursorPosY});
}
bool ConfigurationOpen(){return configurationOpen62.load();}
bool OwnsButton(const RE::ButtonEvent* b) { return ActionFor(b) != ButtonAction::kPass; }
void FeedMouse() {
    auto& io = ImGui::GetIO();
    if (auto* cursor = RE::MenuCursor::GetSingleton())
        io.AddMousePosEvent(cursor->cursorPosX, cursor->cursorPosY);
    const bool down = mouseDown.load();
    if (down != mouseWasDown) { io.AddMouseButtonEvent(0, down); mouseWasDown = down; }
}
void DrawTopTabs() {
    const auto display = ImGui::GetIO().DisplaySize;
    auto layout = OuroborosConceptNavigation62::Fit(display.x,display.y,Grid::BaseCols(),TabIndex(HighlightedTab()),configurationOpen62.load());
    navWidth=display.x;navHeight=display.y;
    const bool interactive=NativeTabsVisible() && !UIRoot::Closing();
    stripBottom=interactive?layout.navBackdrop.Bottom():0.f;
    ImGui::SetNextWindowPos({0,0});
    ImGui::SetNextWindowSize(display);
    ImGui::PushStyleVar(ImGuiStyleVar_WindowPadding, {0, 0});
    constexpr auto flags = ImGuiWindowFlags_NoDecoration | ImGuiWindowFlags_NoBackground |
        ImGuiWindowFlags_NoMove | ImGuiWindowFlags_NoSavedSettings | ImGuiWindowFlags_NoNav |
        ImGuiWindowFlags_NoFocusOnAppearing | ImGuiWindowFlags_NoScrollWithMouse;
    if (ImGui::Begin(OuroborosMenuWindow::Name,nullptr,flags)) {
        auto* draw=ImGui::GetWindowDrawList();
        OuroborosFogMorph::SetJournalRegions({});
        // The native header keeps one fixed outer frame across tab handoffs.
        // Skyrim retains the vanilla map terrain, markers and camera; Scaleform
        // fits its live controls and yields the outer rim to this owner.
        if(Snapshot().journal && !Theme::IsOuroborosLayout()){
            const auto book=questBookExpanded.load()?OuroborosLayout::Fit(display.x,display.y,12,true):layout;
            if(!book.expandedBook){
                const auto first=static_cast<unsigned>(draw->IdxBuffer.Size);
                const auto& s=book.shell;
                const OuroborosLayout::Rect header{s.x,s.y,s.w,book.character.y-s.y};
                OuroborosBookCover::Paint(draw,s,header,book.scale);
                OuroborosFogMorph::KeepSharedArtwork(draw,first);
            }
            // This legacy non-Ouroboros branch retains its own edging holder.
            // Ouroboros uses the native persistent rim via MenuTabs below.
        }
        ImGui::BeginDisabled(!interactive);
        OuroborosMenuTabs::Draw(layout);
        ImGui::EndDisabled();
    }
    ImGui::End(); ImGui::PopStyleVar();
}
InputFilter::InputFilter(RE::InputEvent* const* events) {
    if (!events) return;
    static bool reported = false;
    if (!reported) { logger::info("[Ouroboros navigation] input filter reached"); reported = true; }
    bool left = false, right = false;
    for (auto* e = *events; e; e = e->next) {
        ObserveInput(e);
        if (auto* b = e->AsButtonEvent(); b && b->IsPressed()) {
            const auto action = ActionFor(b);
            left |= action == ButtonAction::kLeft;
            right |= action == ButtonAction::kRight;
        }
    }
    RE::InputEvent* tail = nullptr;
    for (auto* e = *events; e;) {
        auto* next = e->next;
        links_.emplace_back(e, next);
        auto* b = e->AsButtonEvent();
        const auto action = ActionFor(b);
        bool mapExterior=false;
        const bool mapAccept=b && b->GetDevice()==RE::INPUT_DEVICE::kGamepad &&
            b->GetIDCode()==RE::BSWin32GamepadDevice::Keys::kA;
        if(b && (b->GetDevice()==RE::INPUT_DEVICE::kMouse || mapAccept)) {
            const auto* cursor=RE::MenuCursor::GetSingleton();
            const float width=navWidth.load(),height=navHeight.load();
            const bool active=mapContainedReady79.load() && Snapshot().map && Theme::IsOuroborosLayout() && Enabled() &&
                !Blocked() && cursor && width>0 && height>0;
            const bool outside=active && !OuroborosMapContainment79::Contains(
                OuroborosMapContainment79::Aperture(width,height,Grid::BaseCols()),
                cursor->cursorPosX,cursor->cursorPosY);
            // Retain whole down/up pairs. A drag begun inside may finish outside;
            // a press begun on the matte never reaches a hidden native marker.
            mapExterior=mapButtonGate.Filter(mapAccept?8u:b->GetIDCode(),b->IsDown(),!b->IsPressed(),outside,active);
        }
        if (action == ButtonAction::kPass && !mapExterior) {
            if (tail) tail->next = e; else head_ = e;
            tail = e;
        } else Perform(action, b, left && right);
        e = next;
    }
    if (tail) tail->next = nullptr;
}
InputFilter::~InputFilter() { for (auto [event, next] : links_) event->next = next; }
}
