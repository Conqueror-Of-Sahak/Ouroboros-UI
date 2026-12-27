#pragma once

// UI-thread-owned visibility. Avoid synchronous browser queries and repeated
// Hide/Interop calls while no conversation is being presented.
class PresentationState {
public:
    bool Show() noexcept { if (visible_) return false; visible_ = true; return true; }
    bool Hide() noexcept { if (!visible_) return false; visible_ = false; return true; }
    bool Visible() const noexcept { return visible_; }
private:
    bool visible_ = false;
};
