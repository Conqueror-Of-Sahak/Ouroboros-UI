#pragma once
#include <array>
struct ID3D11Device;
struct ID3D11DeviceContext;
struct ImDrawData;
struct ImDrawList;

namespace FUI::OuroborosFogMorph {
// All GPU work stays on the render thread. Request 1 forms an opening menu;
// request 2 dissolves the previous draw data into the next menu.
// request 3 dissolves menu content (including tab labels) to transparency.
// All changing frames and controls participate with their page content.
// Requests 4/5 exit/enter local page content and paper; navigation stays live.
// Requests 6/7 retain category navigation and only geometrically unchanged art.
// Requests 8/9 hold the current page/category; 10/11 morph only differing pixels.
void Initialize(ID3D11Device*, ID3D11DeviceContext*);
bool Available();
bool Closing();
bool Active();
void InvalidatePrevious();
void BeforeFrame(int request, float duration, bool enabled, bool darkFog=true, bool sameCategoryFrames=true);
bool RetainsCategoryFrames();
// Call before painting navigation on the foreground list. Its artwork and
// subsequent pointer remain sharp and fixed while the content morphs.
void KeepNavigation(ImDrawList*);
void KeepCategoryNavigation(ImDrawList*);
// Mark panel ranges that can stay only across a category with the same layout.
void KeepArtwork(ImDrawList*,unsigned firstIndex);
// The common outer window never enters a capture or vapor pass.
void KeepSharedArtwork(ImDrawList*,unsigned firstIndex);
// Stable interior fill is submitted below the animated foreground.
void KeepUnderlay(ImDrawList*,unsigned firstIndex);
struct JournalRegion {float x{},y{},w{},h{};};
using JournalRegions=std::array<JournalRegion,4>;
void SetJournalRegions(const JournalRegions& regions);
// Compatibility name for existing category panel call sites.
void KeepCategoryArt(ImDrawList*,unsigned firstIndex);
// UI leather only, morphed before the native model using the foreground phase.
// Never captures the scene or model; settled rendering has no fog GPU passes.
void RenderBackdrop(ImDrawData*);
void Render(ImDrawData*, ImDrawList* cursorList=nullptr, unsigned cursorFirstIndex=0);
}
