#include "ui/OuroborosLoadingBackdrop.h"
#include "ui/OuroborosBookCoverSettings.h"
#include <RE/Skyrim.h>
#include <SKSE/SKSE.h>
#include <Windows.h>
#include <algorithm>
#include <atomic>
#include <cmath>
#include <mutex>
#include <utility>

namespace FUI::OuroborosLoadingBackdrop {
namespace {
// MistMenu owns the loading 3D scene (menu depth 8); LoadingMenu's movie is
// the labels/frames above it (depth 9). An opaque image in LoadingMenu.swf
// would therefore cover the model. This independent light-only movie is
// displayed immediately BEFORE the original MistMenu::PostDisplay call.
// No extra model render, model animation update, render-target capture, or
// position/scale/camera write is performed here. Only a movie explicitly
// marked as animated advances after its first frame; unmarked movies stay still.
class Backdrop final : public RE::IMenu {
public:
    void Prepare() {
        if (uiMovie || attempted_) return;
        auto* manager=RE::BSScaleformManager::GetSingleton();
        if (!manager) return;
        attempted_=true;
        if (!manager->LoadMovie(this,uiMovie,
                "Ouroboros/loading_backdrop_r7",RE::GFxMovieView::ScaleModeType::kShowAll,0.f) || !uiMovie) {
            SKSE::log::warn("[Ouroboros loading] wallpaper unavailable; native loading model and controls remain active");
            return;
        }
        uiMovie->SetViewScaleMode(RE::GFxMovieView::ScaleModeType::kShowAll);
        uiMovie->SetViewAlignment(RE::GFxMovieView::AlignType::kCenter);
        uiMovie->SetBackgroundAlpha(0.f);
        uiMovie->SetMouseCursorCount(0);
        uiMovie->SetControllerCount(0);
        uiMovie->Advance(0.f);
        InstallBookBackground();
        RE::GFxValue marker;
        animated_=uiMovie->GetVariable(&marker,"_root.__OuroborosAnimatedBackdrop") &&
            marker.IsBool() && marker.GetBool();
        uiMovie->SetPause(!animated_);
        RE::GFxValue synchronized;
        synchronized_=uiMovie->GetVariable(&synchronized,"_root.__OuroborosSynchronizedLightR11") &&
            synchronized.IsBool() && synchronized.GetBool();
        SKSE::log::info("[Ouroboros loading] {} wallpaper ready before native MistMenu model pass",
            animated_ ? "animated" : "static");
    }

    void Advance(float interval) {
        if (!uiMovie || !animated_ || !std::isfinite(interval) || interval<=0.f) return;
        // Advance only this wallpaper timeline. Long loading stalls must not
        // cause a burst of catch-up frames; the model keeps its original delta.
        const float step=std::clamp(interval,0.f,.1f);
        uiMovie->Advance(step);
        if(synchronized_) {
            elapsed_=std::fmod(elapsed_+double(step),12.0);
            lightFrame_=1+static_cast<int>(std::floor(elapsed_*30.0));
            Seek(uiMovie.get(),"_root.__OuroborosSunlightR11.leather",lightFrame_);
            Seek(uiMovie.get(),"_root.__OuroborosSunlightR11.metal",lightFrame_);
        }
    }

    void SynchronizeForeground(RE::GFxMovieView* loadingMovie) {
        // Seek only authored lighting during UI advance, never during rendering.
        if(!uiMovie || !loadingMovie || !synchronized_)return;
        loadingMovie->SetVariable("_root.__OuroborosLightTimeR28", RE::GFxValue(elapsed_*1000.0));
        RE::GFxValue lit;
        if(loadingMovie->GetVariable(&lit,"_root.__OuroborosLitIndicatorR11") && lit.IsBool() && lit.GetBool())
            Seek(loadingMovie,"_root.Menu_mc.CrimsonRelicSpinner",lightFrame_);
    }

    void ResetPresentation() {
        if (!uiMovie) return;
        // Clear both the passive border and its asynchronous light receiver
        // synchronously on a fresh loading entry; never reset the water clock.
        uiMovie->SetVariable("_root.__OuroborosLoadingFrameAlphaR42", RE::GFxValue(0.0));
        uiMovie->SetVariable("_root.__OuroborosLoadingFrameProgressR43", RE::GFxValue(0.0));
        uiMovie->Invoke("_root.__OuroborosResetLoadingR42",nullptr,nullptr,0);
        uiMovie->SetVariable("_root.LoadingOuterFrameR42._alpha", RE::GFxValue(0.0));
        uiMovie->SetVariable("_root.WaterCaustics37.MetalResponse39._alpha", RE::GFxValue(0.0));
    }

    void SynchronizePresentation(RE::GFxMovieView* loadingMovie, std::uint32_t generation) {
        if (!uiMovie || !loadingMovie) return;
        loadingMovie->SetVariable("_root.__OuroborosLoadingEntryTokenR42", RE::GFxValue(double(generation)));
        // A reused foreground cannot publish the previous entry's completed
        // frame phase before its loading-only controller accepts the new token.
        double progress=0.0;
        RE::GFxValue seen, value;
        if (loadingMovie->GetVariable(&seen,"_root.__OuroborosLoadingSeenTokenR42") &&
            seen.IsNumber() && seen.GetNumber()==double(generation) &&
            loadingMovie->GetVariable(&value,"_root.__OuroborosLoadingFrameProgressR43") && value.IsNumber()) {
            const double current=value.GetNumber();
            if(std::isfinite(current))progress=std::clamp(current,0.0,1.0);
        }
        // Both movies apply the same quintic fog mask to raw phase progress.
        uiMovie->SetVariable("_root.__OuroborosLoadingFrameProgressR43", RE::GFxValue(progress));
        uiMovie->SetVariable("_root.__OuroborosFogWhite", RE::GFxValue(false));
    }

    void Paint(RE::GFxMovieView* loadingMovie) {
        if (!uiMovie || !loadingMovie) return;
        RE::GViewport viewport;
        loadingMovie->GetViewport(&viewport);
        if (viewport.width<=0 || viewport.height<=0) return;
        // Follow the actual loading viewport. The passive dark landscape uses
        // its own uniform contain fit below the model.
        uiMovie->SetViewport(viewport);
        uiMovie->Display();
    }
private:
    void InstallBookBackground() {
        RE::GFxValue root,background;
        if(!uiMovie->GetVariable(&root,"_root") || !root.IsDisplayObject())return;
        const auto& cover=OuroborosBookCoverSettings::Selected();
        root.SetMember("__OuroborosBookCoverTheme",RE::GFxValue(cover.id.data()));
        root.SetMember("__OuroborosBookCoverPath",RE::GFxValue(OuroborosBookCoverSettings::ImagePath()));
        root.SetMember("__OuroborosBookCoverBrightness",RE::GFxValue(double(OuroborosBookCoverStyles::Brightness*100)));
        root.SetMember("__OuroborosBookCoverVersion",RE::GFxValue(double(3)));
        // This private backdrop's authored depth 1 is BlackR42; AS2 exposes
        // timeline depth 1 as -16383. Replace only that passive paper owner.
        // Original outer-frame depth 2 and water depth 900 are untouched.
        if(!root.CreateEmptyMovieClip(&background,"BlackR42",-16383))return;
        background.SetMember("hitTestDisable",RE::GFxValue(true));
        background.SetMember("tabEnabled",RE::GFxValue(false));
        background.SetMember("enabled",RE::GFxValue(false));
        RE::GFxValue fill[]{RE::GFxValue(0.0),RE::GFxValue(100.0)};
        background.Invoke("beginFill",nullptr,fill,2);
        for(const auto point:{std::pair{0.0,0.0},std::pair{1280.0,0.0},std::pair{1280.0,720.0},std::pair{0.0,720.0},std::pair{0.0,0.0}}) {
            RE::GFxValue xy[]{RE::GFxValue(point.first),RE::GFxValue(point.second)};
            background.Invoke("lineTo",nullptr,xy,2);
        }
        background.Invoke("endFill",nullptr,nullptr,0);
        RE::GFxValue source("Ouroboros/book_cover_loading.swf");
        if(!background.Invoke("loadMovie",nullptr,&source,1))
            SKSE::log::warn("[Ouroboros loading] dark loading landscape unavailable; black backing retained");
    }
    static void Seek(RE::GFxMovieView* movie,const char* path,int frame) {
        RE::GFxValue clip;
        RE::GFxValue argument{double(frame)};
        if(movie->GetVariable(&clip,path) && clip.IsDisplayObject())
            clip.Invoke("gotoAndStop",nullptr,&argument,1);
    }
    bool synchronized_{false};
    double elapsed_{0.0};
    int lightFrame_{1};
    bool attempted_{false};
    bool animated_{false};
};

Backdrop* wallpaper{};
std::mutex wallpaperMutex;
bool enabled{};
std::atomic_uint32_t presentationGeneration{1};

class PresentationEvents final : public RE::BSTEventSink<RE::MenuOpenCloseEvent> {
    RE::BSEventNotifyControl ProcessEvent(const RE::MenuOpenCloseEvent* event,
        RE::BSTEventSource<RE::MenuOpenCloseEvent>*) override {
        if(!event || event->menuName!=RE::LoadingMenu::MENU_NAME)
            return RE::BSEventNotifyControl::kContinue;
        const auto generation=event->opening?presentationGeneration.fetch_add(1)+1:presentationGeneration.load();
        std::scoped_lock lock(wallpaperMutex);
        if(wallpaper)wallpaper->ResetPresentation();
        if(auto* ui=RE::UI::GetSingleton())if(const auto movie=ui->GetMovieView(RE::LoadingMenu::MENU_NAME)) {
            movie->SetVariable("_root.__OuroborosLoadingEntryTokenR42",RE::GFxValue(double(generation)));
            // These callbacks change masks/ornament alpha only. The menu event
            // and original game completion are always forwarded immediately.
            movie->Invoke(event->opening?"_root.__OuroborosLoadingResetR42":"_root.__OuroborosLoadingCancelR42",nullptr,nullptr,0);
        }
        return RE::BSEventNotifyControl::kContinue;
    }
};

RE::GPtr<RE::GFxMovieView> LoadingMovie() {
    auto* ui=RE::UI::GetSingleton();
    if (!enabled || !ui || !ui->IsMenuOpen(RE::LoadingMenu::MENU_NAME) ||
        ui->IsMenuOpen(RE::MainMenu::MENU_NAME)) return {};
    auto movie=ui->GetMovieView(RE::LoadingMenu::MENU_NAME);
    if (!movie) return {};
    RE::GViewport viewport;
    movie->GetViewport(&viewport);
    if (viewport.width<=0 || viewport.height<=0) return {};
    RE::GFxValue visible;
    // Some loading movies do not expose this property during initialization.
    // Preserve their existing behavior; only an explicit false means hidden.
    if (movie->GetVariable(&visible,"_root._visible") && visible.IsBool() && !visible.GetBool()) return {};
    return movie;
}

struct AdvanceHook {
    static void Thunk(RE::MistMenu* menu,float interval,std::uint32_t time) {
        original(menu,interval,time);
        const auto loading=LoadingMovie();
        if (!loading) return;
        // Asset loading/first-frame evaluation happens during the UI advance
        // phase, never halfway through the model's render call.
        std::scoped_lock lock(wallpaperMutex);
        if (!wallpaper) wallpaper=new Backdrop();
        wallpaper->Prepare();
        wallpaper->SynchronizePresentation(loading.get(),presentationGeneration.load());
        wallpaper->Advance(interval);
        if(std::isfinite(interval) && interval>0.f)wallpaper->SynchronizeForeground(loading.get());
    }
    static inline REL::Relocation<decltype(Thunk)> original;
};

struct DisplayHook {
    static void Thunk(RE::MistMenu* menu) {
        if (const auto loading=LoadingMovie()) {
            std::scoped_lock lock(wallpaperMutex);
            if (wallpaper) wallpaper->Paint(loading.get());
        }
        // Always forward exactly once, including missing-asset/disabled paths.
        // The engine renders the existing model over the wallpaper.
        original(menu);
    }
    static inline REL::Relocation<decltype(Thunk)> original;
};
}

void Install() {
    static bool installed=false;
    if (installed) return;
    enabled=GetPrivateProfileIntA("MenuTheme","Enabled",1,
        ".\\Data\\SKSE\\Plugins\\OuroborosUI.ini")!=0;
    if (!enabled) return;
    REL::Relocation<std::uintptr_t> table(RE::VTABLE_MistMenu[0]);
    AdvanceHook::original=table.write_vfunc(0x5,&AdvanceHook::Thunk);
    DisplayHook::original=table.write_vfunc(0x6,&DisplayHook::Thunk);
    static PresentationEvents presentationEvents;
    if(auto* ui=RE::UI::GetSingleton())ui->AddEventSink<RE::MenuOpenCloseEvent>(&presentationEvents);
    installed=true;
    SKSE::log::info("[Ouroboros loading] wallpaper-before-model pass installed");
}
}
