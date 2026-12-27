#include "ui/OuroborosLevelUp.h"
#include "game/OuroborosProgression.h"
#include "ui/GridMenu.h"
#include "ui/Theme.h"
#include "ui/UIRoot.h"
#include "ui/Wheeler.h"
#include "ui/Sfx.h"
#include "ui/Grid.h"
#include "ui/OuroborosChrome.h"
#include <imgui.h>
#include <imgui_impl_dx11.h>
#include <imgui_impl_win32.h>
#include <atomic>
#include <cmath>

namespace FUI::OuroborosLevelUp
{
    namespace
    {
        constexpr std::string_view kHudMenu = "OuroborosLevelUpHUD";
        std::atomic<bool> g_shown{false}, g_requestPopup{false}, g_popupOpen{false}, g_closePopup{false};
        std::atomic<bool> g_click{false};
        std::atomic<bool> g_resetCursor{false};
        std::atomic<float> g_dx{0}, g_dy{0};
        bool g_submitted = false;
        const char* g_error = nullptr;
        bool g_wasInteractive = false;
        ImVec2 g_cursor{};

        bool GameplayContext()
        {
            auto* ui = RE::UI::GetSingleton();
            if (!ui || ui->GameIsPaused() || !ui->IsMenuOpen(RE::HUDMenu::MENU_NAME) ||
                UIRoot::IsSessionOpen() || Wheeler::IsOpen() || !Theme::IsOuroborosLayout()) return false;
            for (const auto& menu : ui->menuStack) {
                if (menu && menu->menuFlags.any(RE::UI_MENU_FLAGS::kUsesMenuContext,
                    RE::UI_MENU_FLAGS::kUsesCursor, RE::UI_MENU_FLAGS::kModal)) return false;
            }
            return true;
        }

        ImVec2 HudCentre(const ImVec2& display)
        {
            const float s = (std::max)(0.5f, display.y / 1080.0f);
            return {display.x - 260.0f*s, 80.0f*s};
        }

        void Medallion(ImDrawList* dl, ImVec2 centre, float radius, bool close, bool hover, bool held, bool pulse)
        {
            OuroborosChrome::Medallion(dl,centre,radius,close,hover,held,
                pulse ? OuroborosChrome::Pulse(ImGui::GetTime()) : .7f);
        }

        bool Button(const char* id, ImVec2 centre, float radius, bool close, bool pulse=false)
        {
            ImGui::SetCursorScreenPos({centre.x-radius,centre.y-radius});
            const bool clicked=ImGui::InvisibleButton(id,{radius*2,radius*2},ImGuiButtonFlags_EnableNav);
            Medallion(ImGui::GetWindowDrawList(),centre,radius,close,ImGui::IsItemHovered(),ImGui::IsItemActive(),pulse);
            return clicked;
        }

        class HudMenu final : public RE::IMenu
        {
        public:
            static RE::IMenu* Create()
            {
                auto* menu=new HudMenu();
                menu->menuFlags.set(RE::UI_MENU_FLAGS::kCustomRendering,RE::UI_MENU_FLAGS::kAllowSaving);
                menu->depthPriority=10;
                return menu;
            }
            void AdvanceMovie(float, std::uint32_t) override
            {
                if (auto* ui=RE::UI::GetSingleton(); ui && ui->GameIsPaused()) Tick();
            }
            void PostDisplay() override
            {
                if (!g_shown.load() || !GameplayContext() || !Progression::PendingLevel() || !UIRoot::TryInitD3D()) return;
                ImGui_ImplDX11_NewFrame();
                ImGui_ImplWin32_NewFrame();
                UIRoot::SyncDisplaySize();
                auto& io=ImGui::GetIO();
                const auto centre=HudCentre(io.DisplaySize);
                const float s=(std::max)(.5f,io.DisplaySize.y/1080.0f);
                const bool interactive=HudInteractive();
                if (g_resetCursor.exchange(false)) g_wasInteractive=false;
                if (interactive && !g_wasInteractive) g_cursor=centre;
                g_wasInteractive=interactive;
                const float dx=g_dx.exchange(0),dy=g_dy.exchange(0);
                if (interactive) {
                    g_cursor.x=(std::clamp)(g_cursor.x+dx,0.0f,io.DisplaySize.x);
                    g_cursor.y=(std::clamp)(g_cursor.y+dy,0.0f,io.DisplaySize.y);
                }
                io.MouseDrawCursor=false;
                ImGui::NewFrame();
                UIRoot::UseMipSampler(ImGui::GetBackgroundDrawList());
                auto* dl=ImGui::GetForegroundDrawList();
                const float dxButton=g_cursor.x-centre.x,dyButton=g_cursor.y-centre.y;
                const bool hover=interactive && dxButton*dxButton+dyButton*dyButton<27*s*27*s;
                Medallion(dl,centre,29*s,false,hover,false,true);
                if (interactive) {
                    dl->AddTriangleFilled(g_cursor,{g_cursor.x+3*s,g_cursor.y+17*s},
                        {g_cursor.x+13*s,g_cursor.y+11*s},IM_COL32(243,234,206,255));
                }
                const bool click=g_click.exchange(false);
                if (hover && click) {
                    g_requestPopup.store(true);
                    UIRoot::Open();
                }
                ImGui::Render();
                ImGui_ImplDX11_RenderDrawData(ImGui::GetDrawData());
            }
        };
    }

    void RegisterMenu()
    {
        if (auto* ui=RE::UI::GetSingleton()) ui->Register(kHudMenu,HudMenu::Create);
    }
    void Tick()
    {
        const bool want=GameplayContext() && Progression::PendingLevel();
        if (want==g_shown.load()) return;
        if (auto* queue=RE::UIMessageQueue::GetSingleton()) {
            g_shown.store(want);
            queue->AddMessage(kHudMenu,want ? RE::UI_MESSAGE_TYPE::kShow : RE::UI_MESSAGE_TYPE::kHide,nullptr);
        }
    }
    bool HudInteractive()
    {
        return g_shown.load() && GameplayContext() && (GetAsyncKeyState(VK_RCONTROL)&0x8000)!=0;
    }
    bool OnButton(const RE::ButtonEvent* event)
    {
        if (!event || !HudInteractive() || event->GetDevice()!=RE::INPUT_DEVICE::kMouse) return false;
        if (event->GetIDCode()==0 && event->IsDown()) g_click.store(true);
        return true;
    }
    bool OnMouseMove(const RE::MouseMoveEvent* event)
    {
        if (!event || !HudInteractive()) return false;
        g_dx.fetch_add(static_cast<float>(event->mouseInputX));
        g_dy.fetch_add(static_cast<float>(event->mouseInputY));
        return true;
    }
    bool IsPopupOpen() { return g_popupOpen.load() || g_requestPopup.load(); }

    bool ClosePopup()
    {
        const bool open=g_popupOpen.exchange(false);
        const bool requested=g_requestPopup.exchange(false);
        if (open || requested) {
            g_closePopup.store(true);
            Progression::CancelPending();
            return true;
        }
        return false;
    }
    void Reset()
    {
        ClosePopup();
        Progression::CancelPending();
        g_click.store(false); g_dx.store(0); g_dy.store(0);
        g_resetCursor.store(true);
        if (g_shown.exchange(false)) {
            if (auto* queue=RE::UIMessageQueue::GetSingleton())
                queue->AddMessage(kHudMenu,RE::UI_MESSAGE_TYPE::kHide,nullptr);
        }
    }
    void RequestChoice(){if(Progression::PendingLevel())g_requestPopup=true;}
    void DrawControls(const OuroborosLayout::Layout& layout)
    {
        const auto centres=OuroborosLayout::HeaderControls(layout);
        const float r=22*layout.scale;
        const bool modal=ImGui::IsPopupOpen(nullptr,ImGuiPopupFlags_AnyPopupId|ImGuiPopupFlags_AnyPopupLevel);
        const bool allowed=!modal && !UIRoot::MouseInOverlay() && !Grid::IsHolding();
        auto* dl=ImGui::GetForegroundDrawList();
        // Foreground drawing and matching circle hit tests are independent of
        // parent/child window order. A clicked inventory can no longer cover us.
        auto control=[&](OuroborosLayout::Point p,bool close) {
            const auto mouse=ImGui::GetIO().MousePos;
            const float dx=mouse.x-p.x,dy=mouse.y-p.y;
            const bool hover=allowed && dx*dx+dy*dy<=r*r;
            const float light=OuroborosChrome::Pulse(ImGui::GetTime())*(modal?.22f:1.0f);
            OuroborosChrome::Medallion(dl,{p.x,p.y},r,close,hover,
                hover&&ImGui::IsMouseDown(ImGuiMouseButton_Left),light);
            if(hover) UIRoot::NoteHoverHint(close?"Close inventory":"Level up: choose an attribute");
            return hover&&ImGui::IsMouseClicked(ImGuiMouseButton_Left);
        };
        if(control(centres[1],true)) {
            ClosePopup(); Sfx::MenuClose(); GridInventoryMenu::MarkCloseSfxPlayed(); UIRoot::Close();
        }
        if(Progression::PendingLevel() && control(centres[0],false)) { OuroborosButtonAudio::Play("inventory/choose_attribute");g_requestPopup.store(true); }
    }
    void DrawPopup()
    {
        if (g_requestPopup.exchange(false) && Progression::PendingLevel()) {
            g_popupOpen.store(true); g_closePopup.store(false); g_submitted=false;
            g_error=nullptr;
            ImGui::OpenPopup("##ouroboros_attribute_choice");
        }
        // Consume results even when a popup was hidden by another overlay.
        // Successful routing has already happened in the completed UI task.
        bool finished=false;
        if(g_submitted) {
            const auto result=Progression::TakeAttributeResult();
            finished=result==Progression::AttributeResult::applied;
            if(result!=Progression::AttributeResult::pending) {
                g_submitted=false;
                if(!finished && result!=Progression::AttributeResult::none)
                    g_error="Level-up did not complete. Your choice is still available.";
            }
        }
        const auto display=ImGui::GetIO().DisplaySize;
        const float s=(std::clamp)((std::min)(display.y/1080.0f,display.x/900.0f),.4f,2.0f);
        ImGui::SetNextWindowSize({720*s,414*s},ImGuiCond_Always);
        ImGui::SetNextWindowPos({display.x*.5f,display.y*.5f},ImGuiCond_Always,{.5f,.5f});
        ImGui::PushStyleVar(ImGuiStyleVar_WindowPadding,{0,0});
        const bool showing=ImGui::BeginPopupModal("##ouroboros_attribute_choice",nullptr,
            ImGuiWindowFlags_NoDecoration|ImGuiWindowFlags_NoMove|ImGuiWindowFlags_NoSavedSettings|
            ImGuiWindowFlags_NoBackground|ImGuiWindowFlags_NoScrollbar|ImGuiWindowFlags_NoScrollWithMouse);
        if (showing) {
            UIRoot::NoteOverlayRect();
            if (g_closePopup.exchange(false) || finished ||
                (!g_submitted && !g_error && !Progression::PendingLevel() && !Progression::Busy())) {
                g_popupOpen.store(false); ImGui::CloseCurrentPopup();
            } else {
                const auto p=ImGui::GetWindowPos();
                auto* dl=ImGui::GetWindowDrawList();
                const ImVec2 inner0(p.x+23*s,p.y+20*s),inner1(p.x+697*s,p.y+394*s);
                dl->AddRectFilled(inner0,inner1,IM_COL32(17,19,19,252));
                Theme::MaterialPanel(dl,inner0,inner1,0x53414331u);
                dl->AddRectFilled(inner0,inner1,IM_COL32(3,9,13,96));
                Theme::RasterContentFrame(dl,inner0,inner1,false);
                ImGui::PushFont(UIRoot::ReadableFont(),Theme::SnapAbs(18*s));
                auto centred=[&](const char* text,float x,float y,float size,ImU32 colour) {
                    const float px=Theme::SnapAbs(size*s);
                    const float width=Theme::TrackedSize(text,px,0).x;
                    Theme::TextOutlined(dl,{p.x+x*s-width*.5f,p.y+y*s},colour,text,px);
                };
                const ImU32 ivory=IM_COL32(236,224,196,255);
                centred("LEVEL UP",360,43,29,ivory);
                centred("Choose an attribute to strengthen",360,87,17,IM_COL32(190,186,167,255));
                const char* labels[]={"HEALTH","MAGICKA","STAMINA"};
                const char* details[]={"Endure more damage","Cast more spells","Unlock four backpack slots per Stamina level-up, up to 256"};
                const ImVec4 colours[]={{.85f,.25f,.20f,1},{.21f,.61f,.92f,1},{.34f,.77f,.39f,1}};
                const RE::ActorValue values[]={RE::ActorValue::kHealth,RE::ActorValue::kMagicka,RE::ActorValue::kStamina};
                auto* player=RE::PlayerCharacter::GetSingleton();
                auto* av=player?player->AsActorValueOwner():nullptr;
                const bool busy=g_submitted||Progression::Busy()||!Progression::PendingLevel();
                ImGui::BeginDisabled(busy);
                for (int i=0;i<3;++i) {
                    const float x=52.0f+i*208.0f,cx=x+100.0f;
                    const ImVec2 lo(p.x+x*s,p.y+129*s),hi(lo.x+200*s,p.y+319*s);
                    ImGui::SetCursorScreenPos(lo);
                    const bool pressed=ImGui::InvisibleButton(labels[i],{200*s,190*s},ImGuiButtonFlags_EnableNav);
                    const bool hover=ImGui::IsItemHovered()||ImGui::IsItemFocused(),held=ImGui::IsItemActive();
                    dl->AddRectFilled(lo,hi,IM_COL32(6,12,14,230),4*s);
                    Theme::RasterSlot(dl,lo,hi,false,false);
                    const auto colour=colours[i];
                    dl->AddRectFilled(lo,hi,ImGui::ColorConvertFloat4ToU32({colour.x,colour.y,colour.z,held?.26f:hover?.18f:.06f}),4*s);
                    if(hover) dl->AddRect(lo,hi,ImGui::ColorConvertFloat4ToU32({colour.x,colour.y,colour.z,.75f}),4*s,0,1.5f*s);
                    const ImVec2 c(p.x+cx*s,p.y+189*s+(held?2*s:0));
                    OuroborosChrome::Aura(dl,c,28*s,hover?.80f:.22f,colour);
                    Theme::RasterSlot(dl,{c.x-40*s,c.y-40*s},{c.x+40*s,c.y+40*s},false,true);
                    const ImU32 ink=ImGui::ColorConvertFloat4ToU32(colour);
                    auto rune=[&](float x0,float y0,float x1,float y1) {
                        const ImVec2 a(c.x+x0*s,c.y+y0*s),b(c.x+x1*s,c.y+y1*s);
                        dl->AddLine(a,b,IM_COL32(0,0,0,150),5*s);
                        dl->AddLine(a,b,ink,2.7f*s);
                    };
                    if(i==0) { rune(0,19,0,-20);rune(0,-3,-13,-17);rune(0,-3,13,-17); }
                    if(i==1) { rune(11,-21,-9,-4);rune(-9,-4,9,4);rune(9,4,-11,21); }
                    if(i==2) { rune(0,20,0,-20);rune(0,-20,-13,-5);rune(0,-20,13,-5); }
                    centred(labels[i],cx,244,21,ivory);
                    char current[64];
                    std::snprintf(current,sizeof(current),"Current  %.0f",av?av->GetPermanentActorValue(values[i]):0.0f);
                    centred(current,cx,277,16,IM_COL32(202,199,178,255));
                    if(hover) UIRoot::NoteHoverHint(details[i]);
                    if(pressed) {
                        g_error=nullptr;
                        g_submitted=Progression::QueueAttribute(i);
                        if(g_submitted)OuroborosButtonAudio::Play("inventory/"+OuroborosButtonAudio::Key(labels[i]));
                        if(!g_submitted) g_error="Level-up is not ready. Your choice was kept.";
                    }
                }
                ImGui::EndDisabled();
                if(g_error) centred(g_error,360,329,14,IM_COL32(245,156,124,255));
                else if(g_submitted) centred("Applying your choice...",360,329,14,IM_COL32(144,222,233,255));
                const ImVec2 later0(p.x+276*s,p.y+351*s),later1(p.x+444*s,p.y+387*s);
                ImGui::SetCursorScreenPos(later0);
                const bool later=ImGui::InvisibleButton("##attribute_later",{168*s,36*s},ImGuiButtonFlags_EnableNav);
                Theme::RasterPlaque(dl,later0,later1,false,ImGui::IsItemHovered(),ImGui::IsItemActive());
                centred("LATER",360,359,17,ivory);
                if(later) { OuroborosButtonAudio::Play("inventory/later");ClosePopup(); ImGui::CloseCurrentPopup(); }
                ImGui::PopFont();
                if (Button("##close_attribute",{p.x+671*s,p.y+48*s},18*s,true,true)) {
                    OuroborosButtonAudio::Play("inventory/close_attribute");ClosePopup(); ImGui::CloseCurrentPopup();
                }
            }
            ImGui::EndPopup();
        }
        ImGui::PopStyleVar();
    }
}
