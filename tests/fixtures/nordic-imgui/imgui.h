#pragma once
#include <vector>
#include <cstdint>
using ImU32=std::uint32_t;
using ImTextureID=void*;
#define IM_COL32(R,G,B,A) ((ImU32(R))|(ImU32(G)<<8)|(ImU32(B)<<16)|(ImU32(A)<<24))
#define IM_COL32_WHITE IM_COL32(255,255,255,255)
struct ImVec2 {float x{},y{};ImVec2()=default;ImVec2(float a,float b):x(a),y(b){}};
struct ImDrawList {
 struct Stroke{std::vector<ImVec2> points;float width;};std::vector<Stroke> strokes;
 struct Image{ImTextureID texture;ImVec2 lo,hi,uv0,uv1;};std::vector<Image> images;
 void AddPolyline(const ImVec2* p,int count,ImU32,int,float w){strokes.push_back({{p,p+count},w});}
 void AddLine(ImVec2 a,ImVec2 b,ImU32,float w){strokes.push_back({{a,b},w});}
 void AddImageQuad(ImTextureID texture,ImVec2 a,ImVec2,ImVec2 c,ImVec2,ImVec2 u,ImVec2,ImVec2 v,ImVec2){images.push_back({texture,a,c,u,v});}
 void AddImage(ImTextureID texture,ImVec2 lo,ImVec2 hi,ImVec2 uv0,ImVec2 uv1,ImU32 tint=IM_COL32_WHITE){images.push_back({texture,lo,hi,uv0,uv1});}
};
