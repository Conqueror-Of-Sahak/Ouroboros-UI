#pragma once
#include <cstdint>
#include <vector>
#include <cstring>
using ImU32=std::uint32_t;using ImTextureID=std::uintptr_t;
#define IM_COL32_A_MASK 0xff000000u
#define IM_COL32_A_SHIFT 24
struct ImVec2{float x{},y{};ImVec2()=default;ImVec2(float a,float b):x(a),y(b){}};
struct ImDrawVert{ImVec2 pos,uv;ImU32 col;};
struct TestVertices{std::vector<ImDrawVert> data;int Size=0;ImDrawVert&operator[](int i){return data[i];}void push_back(ImDrawVert v){data.push_back(v);Size=int(data.size());}};
struct ImDrawList{TestVertices VtxBuffer;void AddImageQuad(ImTextureID,ImVec2 a,ImVec2 b,ImVec2 c,ImVec2 d,ImVec2 u,ImVec2 v,ImVec2 w,ImVec2 x,ImU32 col=0xffffffffu){for(auto p:{ImDrawVert{a,u,col},ImDrawVert{b,v,col},ImDrawVert{c,w,col},ImDrawVert{d,x,col}})VtxBuffer.push_back(p);}void AddImage(ImTextureID t,ImVec2 a,ImVec2 b,ImVec2 u={0,0},ImVec2 v={1,1},ImU32 col=0xffffffffu){AddImageQuad(t,a,{b.x,a.y},b,{a.x,b.y},u,{v.x,u.y},v,{u.x,v.y},col);}};
namespace FUI::Theme{inline bool RasterAssetInfo(const char* s,ImTextureID& t,int& w,int& h){t=1;w=std::strstr(s,"06_Journal")?1671:1672;h=941;return true;}}
