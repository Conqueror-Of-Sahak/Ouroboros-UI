#pragma once
namespace FUI::UIRoot {
inline bool session=false,live=false,inspect=false;
inline bool IsSessionOpen(){return session;}
inline bool IsBoardLive(){return live;}
inline bool IsInspectOpen(){return inspect;}
}
