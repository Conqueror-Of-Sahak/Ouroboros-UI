#pragma once
#include <imgui.h>

namespace FUI::OuroborosBackdrop {
// Standalone texture pass, before Skyrim's menu character. The supplied DX11
// renderer saves/restores the game pipeline. Do not nest engine rendering in it.
template<class Paint, class Render>
void Draw(ImVec2 size, Paint paint, Render render) {
    if(size.x<=0||size.y<=0)return;
    ImDrawList list(ImGui::GetDrawListSharedData());
    // A standalone ImDrawList constructor does not create its first command.
    list._ResetForNewFrame();
    list.PushClipRect({0,0},size);
    paint(&list);
    list.PopClipRect();
    if(list.IdxBuffer.empty())return;
    ImDrawData pass;
    pass.Valid=true;pass.DisplayPos={0,0};pass.DisplaySize=size;
    pass.FramebufferScale={1,1};pass.AddDrawList(&list);
    render(&pass);
}
}
