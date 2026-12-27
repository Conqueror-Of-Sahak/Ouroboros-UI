#pragma once
// Portable draw-data adapter for the fog-flow test. Runtime builds use ImGui.
#include <cstddef>
#include <vector>
#define IM_DELETE(p) delete (p)
#define IM_NEW(T) new T
struct ImVec2 { float x{},y{}; ImVec2()=default;ImVec2(float a,float b):x(a),y(b){} };
template<class T> struct ImVector {
    std::vector<T> items;
    int Size{};
    void resize(int count){items.resize(count);Size=count;}
    void clear(){items.clear();Size=0;}
    void push_back(const T& v){items.push_back(v);Size=int(items.size());}
    auto begin(){return items.begin();} auto end(){return items.end();}
    auto begin()const{return items.begin();} auto end()const{return items.end();}
    T& operator[](int n){return items[n];} const T& operator[](int n)const{return items[n];}
};
struct ImDrawCmd { unsigned ElemCount{},IdxOffset{},VtxOffset{};void (*UserCallback)(){}; };
struct ImDrawListSharedData {};
struct ImDrawListSplitter {void ClearFreeMemory();};
struct ImDrawList {
    explicit ImDrawList(ImDrawListSharedData*);
    ~ImDrawList();
    ImDrawList* CloneOutput()const;
    ImVector<ImDrawCmd> CmdBuffer;
    ImVector<unsigned short> IdxBuffer;
    ImVector<unsigned> VtxBuffer;
};
struct ImDrawData {
    bool Valid{};int CmdListsCount{},TotalIdxCount{},TotalVtxCount{};
    ImVector<ImDrawList*> CmdLists;
    ImVec2 DisplayPos,DisplaySize,FramebufferScale;
    void* OwnerViewport{};void* Textures{};
    void Clear();
};
struct ImGuiIO {ImGuiIO();ImVec2 DisplaySize,DisplayFramebufferScale;float DeltaTime{};};
namespace ImGui {void* MemAlloc(std::size_t);void MemFree(void*);ImGuiIO& GetIO();double GetTime();ImDrawData* GetDrawData();}
