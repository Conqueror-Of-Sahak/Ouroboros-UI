#pragma once
// Command recorder only. No renderer, browser, texture loading or screenshots.
#include <vector>
#include <array>
#include <cstdint>
using ImU32=std::uint32_t;using ImTextureID=void*;
#define IM_COL32(R,G,B,A) ((ImU32(R))|(ImU32(G)<<8)|(ImU32(B)<<16)|(ImU32(A)<<24))
#define IM_COL32_WHITE IM_COL32(255,255,255,255)
#define IM_COL32_A_MASK 0xff000000u
#define IM_COL32_A_SHIFT 24
struct ImVec2{float x{},y{};ImVec2()=default;ImVec2(float a,float b):x(a),y(b){}};
struct ImDrawVert{ImVec2 pos;ImU32 col;};
struct Vertices{int Size{};std::vector<ImDrawVert> data;ImDrawVert&operator[](int i){return data[i];}void add(ImVec2 p,ImU32 c){data.push_back({p,c});++Size;}};
struct ImDrawList{
 struct Image{ImTextureID texture;ImVec2 lo,hi,uv0,uv1;ImU32 tint;std::array<ImVec2,4>uv;};std::vector<Image>images;Vertices VtxBuffer;int strokes{},textures{};
 void PushTexture(ImTextureID){++textures;}void PopTexture(){--textures;}
 void AddLine(ImVec2,ImVec2,ImU32,float){++strokes;}
 void AddRectFilledMultiColor(ImVec2 a,ImVec2 b,ImU32 tl,ImU32 tr,ImU32 br,ImU32 bl){VtxBuffer.add(a,tl);VtxBuffer.add({b.x,a.y},tr);VtxBuffer.add(b,br);VtxBuffer.add({a.x,b.y},bl);}
 void AddImageQuad(ImTextureID t,ImVec2 a,ImVec2 b,ImVec2 c,ImVec2 d,ImVec2 u,ImVec2 v,ImVec2 w,ImVec2 x,ImU32 tint=IM_COL32_WHITE){images.push_back({t,a,c,u,w,tint,{u,v,w,x}});for(auto p:{a,b,c,d})VtxBuffer.add(p,tint);}
 void AddImage(ImTextureID t,ImVec2 a,ImVec2 b,ImVec2 u,ImVec2 v,ImU32 tint=IM_COL32_WHITE){AddImageQuad(t,a,{b.x,a.y},b,{a.x,b.y},u,{v.x,u.y},v,{u.x,v.y},tint);}
};
