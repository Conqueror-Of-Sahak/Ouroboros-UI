#pragma once
#include "ui/OuroborosInventoryArtModel.h"
#include <imgui.h>
namespace FUI::OuroborosInventoryArt {
// Equipment wells use the current original; other regions belong to the
// approved menu renderers. Interactive controls remain with their live owners.
bool Paint(Place,ImDrawList*,ImVec2 lo,ImVec2 hi,float border=4.f);
bool UsingOriginal(Place);
// Compatibility entry point: retired per-place artwork overrides are ignored.
bool PaintOverride(Place,ImDrawList*,ImVec2,ImVec2,float);
bool UsingReference(Place);
Light Lighting();
void ContactQuad(ImDrawList*,ImTextureID,const ImVec2 points[4],float scale,ImVec2 uv0={0,0},ImVec2 uv1={1,1});
void ContactRect(ImDrawList*,ImTextureID,ImVec2 lo,ImVec2 hi,float scale,ImVec2 uv0={0,0},ImVec2 uv1={1,1});
void Editor(float scale);
}
