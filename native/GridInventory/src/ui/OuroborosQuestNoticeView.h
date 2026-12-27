#pragma once
#include <RE/Skyrim.h>
#include <Windows.h>
#include <cmath>
#include "OuroborosQuestNoticeQueue.h"

namespace FUI::OuroborosQuestNotices {
// Owned by this HUD movie. The game still localizes, queues and sounds each
// ShowNotification. Its short-lived animated letter clips no longer time the banner.
class View final : public RE::GFxFunctionHandler {
    Queue queue;
    bool displaying = false, masked = false, fallback = false;
    void ClearMask(RE::GFxValue& controller) {
        if (!masked) return;
        RE::GFxValue effect;
        if (controller.GetMember("fog", &effect)) effect.Invoke("stop", nullptr);
        masked = false;
    }
    static bool MapPoint(Params& args, RE::GFxValue& root, RE::GFxValue& parent, double& x, double& y) {
        RE::GFxValue point, px, py;
        args.movie->CreateObject(&point);
        point.SetMember("x", RE::GFxValue(x)); point.SetMember("y", RE::GFxValue(y));
        if (!root.Invoke("localToGlobal", nullptr, &point, 1) || !parent.Invoke("globalToLocal", nullptr, &point, 1) ||
            !point.GetMember("x", &px) || !px.IsNumber() || !point.GetMember("y", &py) || !py.IsNumber()) return false;
        x = px.GetNumber(); y = py.GetNumber();
        return std::isfinite(x) && std::isfinite(y);
    }
    bool Paint(Params& args) {
        if (queue.Empty()) return true;
        RE::GFxValue controller = args.args[0], owner, host, holder, art, ready;
        if (!controller.GetMember("owner", &owner) || !owner.GetMember("host", &host)) return false;
        RE::GFxValue parent;
        if (!host.GetMember("HUDMovieBaseInstance", &parent) || !parent.IsDisplayObject()) parent = host;
        if (!parent.GetMember("__OuroborosQuestBanner", &holder) || !holder.IsDisplayObject()) {
            RE::GFxValue box;
            args.movie->CreateObject(&box);
            // Inherit the live HUD's visibility and iHUD alpha. Map the centered
            // 660 × 120 frameless notice from root coordinates into that
            // parent. The original family ornaments retain one uniform scale.
            double x=640., y=132., right=970., bottom=192.;
            if (!MapPoint(args, host, parent, x, y) || !MapPoint(args, host, parent, right, bottom)) return false;
            box.SetMember("x", RE::GFxValue(x)); box.SetMember("y", RE::GFxValue(y));
            box.SetMember("w", RE::GFxValue(2.*std::abs(right-x))); box.SetMember("h", RE::GFxValue(2.*std::abs(bottom-y)));
            box.SetMember("nativeW", RE::GFxValue(550)); box.SetMember("nativeH", RE::GFxValue(100));
            box.SetMember("uniform", RE::GFxValue(true));
            RE::GFxValue values[]{parent, RE::GFxValue("__OuroborosQuestBanner"), RE::GFxValue("quest_emblems"), box, RE::GFxValue(false)};
            if (!owner.Invoke("loadArt", &holder, values, 5) || !holder.IsDisplayObject()) return false;
            displaying = false; ClearMask(controller);
            holder.SetMember("__OuroborosLocalReveal", RE::GFxValue(true));
            holder.SetMember("_visible", RE::GFxValue(false));
        }
        RE::GFxValue failed;
        if (holder.GetMember("__crFailed", &failed) && failed.IsBool() && failed.GetBool()) {
            queue = Queue{}; displaying = false; fallback = true; ClearMask(controller); return false;
        }
        if (!holder.GetMember("__crLoaded", &ready) || !ready.IsBool() || !ready.GetBool() ||
            !holder.GetMember("art", &art) || !art.IsDisplayObject()) return true;
        const auto now = GetTickCount64();
        if (!queue.Advance(now)) {
            holder.SetMember("_visible", RE::GFxValue(false));
            ClearMask(controller);
            displaying = false;
            return true;
        }
        if (!displaying) {
            const auto& notice = queue.Current();
            RE::GFxValue category(notice.category.c_str());
            art.Invoke("gotoAndStop", nullptr, &category, 1);
            // Reuse the authored two-line text fitting without changing the
            // live queue's current status or leaking text into skill notices.
            RE::GFxValue copyMethod, copyContext, copyData;
            if (!controller.GetMember("copy", &copyMethod)) return false;
            args.movie->CreateObject(&copyContext);
            args.movie->CreateObject(&copyData);
            copyData.SetMember("__crNoticeStatus", RE::GFxValue(notice.status.c_str()));
            copyData.SetMember("__crNoticeQuestName", RE::GFxValue(notice.name.c_str()));
            copyContext.SetMember("owner", owner);
            copyContext.SetMember("base", copyData);
            copyContext.SetMember("copy", copyMethod);
            if (!copyContext.Invoke("copy", nullptr, &art, 1)) return false;
            holder.SetMember("_visible", RE::GFxValue(true));
            displaying = true;
        }
        const double coverage = queue.Visibility(now);
        holder.SetMember("_alpha", RE::GFxValue(coverage * 100.));
        RE::GFxValue effect, duration;
        if (coverage > 0 && coverage < 1 && controller.GetMember("fog", &effect) &&
            effect.GetMember("duration", &duration) && duration.IsNumber() && duration.GetNumber() > 0) {
            RE::GFxValue targets;
            args.movie->CreateArray(&targets);
            targets.PushBack(holder);
            RE::GFxValue values[]{targets, RE::GFxValue(coverage), RE::GFxValue(true)};
            effect.Invoke("localVisibility", nullptr, values, 3);
            masked = true;
        } else ClearMask(controller);
        return true;
    }
public:
    void Call(Params& args) override {
        bool accepted = false;
        if (fallback) { if (args.retVal) args.retVal->SetBoolean(false); return; }
        if (args.args && args.argCount == 3 && args.args[0].IsString() && args.args[1].IsString() && args.args[2].IsString()) {
            queue.Enqueue({args.args[0].GetString(), args.args[1].GetString(), args.args[2].GetString()});
            accepted = true;
        } else if (args.movie && args.args && args.argCount == 1 && args.args[0].IsObject())
            accepted = Paint(args);
        if (args.retVal) args.retVal->SetBoolean(accepted);
    }
};
inline void Bind(RE::GFxMovieView* movie, RE::GFxValue& root) {
    RE::GFxValue callback;
    if (root.GetMember("__OuroborosQuestNotice", &callback) && !callback.IsUndefined()) return;
    auto* handler = new View();
    movie->CreateFunction(&callback, handler);
    handler->Release();
    root.SetMember("__OuroborosQuestNotice", callback);
}
}
