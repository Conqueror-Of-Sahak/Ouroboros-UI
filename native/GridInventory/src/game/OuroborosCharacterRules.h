#pragma once
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosModernArch.h"
#include "game/OuroborosPortraitRules.h"
#include <algorithm>
#include <cmath>

namespace FUI::OuroborosCharacterRules {
// The character occupies the measured central model rectangle. Its controls
// stay in the footer and never affect the gameplay camera.
inline OuroborosLayout::Rect Panel(const OuroborosLayout::Layout& l,float) {return l.character;}
inline OuroborosLayout::Rect Stick(const OuroborosLayout::Layout& l,float) {return l.Map({861,826,139,28});}
inline OuroborosLayout::Rect Pose(const OuroborosLayout::Layout& l,float) {return l.Map({1002,826,111,28});}
inline OuroborosLayout::Rect Room(float width,float height) {
 const auto l=OuroborosLayout::FitInventory(width,height,OuroborosInventoryLayout79::Columns);
 // This rectangle includes the feet meeting the stone base, rather than
 // forcing the actor into the narrower background-world opening.
 return l.Map(OuroborosLayout::Approved(OuroborosInventoryLayout79::Model));
}
inline bool Visible(bool session, bool enabled, bool inventoryTab, bool normalInventory,
                    bool obscured, bool actorLoaded) {
    return session && enabled && inventoryTab && normalInventory && !obscured && actorLoaded;
}
// Menu-camera projection. All arguments are in the menu scene's coordinates;
// the gameplay camera's position, state and FOV are never used.
inline OuroborosPortraitRules::Crop Portrait(float headU, float headV, float displayedHeight,
                                           float screenAspect) {
    const float h=displayedHeight*.48f;
    const float w=h*(float(OuroborosPortraitRules::Width)/OuroborosPortraitRules::Height)/screenAspect;
    OuroborosPortraitRules::Crop r{headU-w*.5f, headV-h*.22f, w, h};
    return OuroborosPortraitRules::Valid(r)?r:OuroborosPortraitRules::Crop{};
}
}
