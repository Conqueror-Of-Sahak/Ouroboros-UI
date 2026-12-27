#pragma once
#include "ui/OuroborosSharedMenuLayout79.h"
#include <array>

// The real map stays in its engine coordinate space. The visible opening and
// input exclusion use the same fixed shell as Inventory, without scaling the
// map camera or moving a marker away from its native pick location.
namespace FUI::OuroborosMapContainment79 {
using Rect=OuroborosLayout::Rect;
inline Rect Aperture(float width,float height,int columns=14) {
    const auto l=OuroborosLayout::FitInventory(width,height,columns);
    return l.Map(OuroborosLayout::Concept(OuroborosSharedMenuLayout79::Content));
}
inline bool Contains(Rect r,float x,float y) {
    return x>=r.x && y>=r.y && x<r.Right() && y<r.Bottom();
}
struct ButtonGate {
    std::array<bool,9> suppressed{}; // eight mouse buttons and gamepad Accept
    bool Filter(unsigned button,bool down,bool released,bool outside,bool active) {
        if(button>=suppressed.size())return false;
        if(released) {const bool result=suppressed[button];suppressed[button]=false;return result;}
        if(down)suppressed[button]=active&&outside;
        return suppressed[button];
    }
    void Reset(){suppressed.fill(false);}
};
}
