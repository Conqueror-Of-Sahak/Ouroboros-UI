"""Compile and exercise the production live-preview adapter and perk draw function.

Requires g++ and --imgui pointing at ImGui 1.92.8 sources. Engine and D3D are
explicit test doubles. This is NOT a Windows DLL build or a Skyrim runtime test.
"""
from pathlib import Path
import argparse, subprocess, tempfile

D3D=r'''
#pragma once
#include <cstdint>
#include <cstddef>
using UINT=unsigned;using BOOL=int;using HRESULT=int;
constexpr auto TRUE=1,E_FAIL=-1,D3D11_BLEND_ONE=1,D3D11_BLEND_ZERO=0,D3D11_BLEND_INV_SRC_ALPHA=2,D3D11_BLEND_SRC_ALPHA=3,D3D11_BLEND_OP_ADD=1,D3D11_COLOR_WRITE_ENABLE_ALL=15,D3D11_USAGE_DEFAULT=0,D3D11_BIND_SHADER_RESOURCE=8;
#define SUCCEEDED(x) ((x)>=0)
struct D3D11_TEXTURE2D_DESC {UINT Width{},Height{},MipLevels{},ArraySize{},Format{};struct{UINT Count{},Quality{};} SampleDesc;UINT Usage{},BindFlags{},CPUAccessFlags{},MiscFlags{};};
struct D3D11_RENDER_TARGET_BLEND_DESC{BOOL BlendEnable{};UINT SrcBlend{},DestBlend{},BlendOp{},SrcBlendAlpha{},DestBlendAlpha{},BlendOpAlpha{},RenderTargetWriteMask{};};
struct D3D11_BLEND_DESC{BOOL AlphaToCoverageEnable{},IndependentBlendEnable{};D3D11_RENDER_TARGET_BLEND_DESC RenderTarget[8];};
struct D3D11_BOX{UINT left,top,front,right,bottom,back;};
struct ID3D11Device;struct ID3D11DeviceContext;
struct ID3D11BlendState{void Release(){}};
inline int textureCount{},viewCount{},copies{};
struct ID3D11Texture2D {D3D11_TEXTURE2D_DESC desc{};bool allocated{};void GetDevice(ID3D11Device**);void GetDesc(D3D11_TEXTURE2D_DESC*d){*d=desc;}void Release(){if(allocated){--textureCount;delete this;}}};
struct ID3D11ShaderResourceView{bool allocated{};void GetDevice(ID3D11Device**);void Release(){if(allocated){--viewCount;delete this;}}};
struct ID3D11DeviceContext{void Release(){}void OMGetBlendState(ID3D11BlendState** s,float*,UINT*){*s=nullptr;}void OMSetBlendState(ID3D11BlendState*,const float*,UINT){}void CopySubresourceRegion(ID3D11Texture2D*,UINT,UINT,UINT,UINT,ID3D11Texture2D*,UINT,const D3D11_BOX*){++copies;}};
inline ID3D11DeviceContext deviceContext;
struct ID3D11Device {
 void Release(){}void GetImmediateContext(ID3D11DeviceContext** c){*c=&deviceContext;}
 HRESULT CreateBlendState(const D3D11_BLEND_DESC*,ID3D11BlendState** b){static ID3D11BlendState state;*b=&state;return 0;}
 HRESULT CreateTexture2D(const D3D11_TEXTURE2D_DESC*d,const void*,ID3D11Texture2D** t){*t=new ID3D11Texture2D{*d,true};++textureCount;return 0;}
 HRESULT CreateShaderResourceView(ID3D11Texture2D*,const void*,ID3D11ShaderResourceView** v){*v=new ID3D11ShaderResourceView{true};++viewCount;return 0;}
};
inline ID3D11Device device;
inline void ID3D11Texture2D::GetDevice(ID3D11Device**p){*p=&device;}
inline void ID3D11ShaderResourceView::GetDevice(ID3D11Device**p){*p=&device;}
'''
ENGINE=r'''
#pragma once
#include <algorithm>
#include <array>
#include <atomic>
#include <cassert>
#include <cmath>
#include <cfloat>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <map>
#include <memory>
#include <set>
#include <span>
#include <string>
#include <string_view>
#include <unordered_map>
#include <unordered_set>
#include <vector>
#include <strings.h>
#include <imgui.h>
#include <d3d11.h>
#define _stricmp strcasecmp
namespace SKSE::log{template<class...T>void info(T...){}template<class...T>void warn(T...){}}
namespace RE {
using FormID=std::uint32_t;
enum class ActorValue {kOneHanded=6,kTwoHanded,kArchery,kBlock,kSmithing,kHeavyArmor,kLightArmor,kPickpocket,kLockpicking,kSneak,kAlchemy,kSpeech,kAlteration,kConjuration,kDestruction,kIllusion,kRestoration,kEnchanting};
struct TESModel {std::string path="spell.nif";const char*GetModel(){return path.c_str();}};
struct TESForm {inline static std::map<FormID,TESForm*> forms;FormID id{};virtual~TESForm()=default;template<class T>T*As(){return dynamic_cast<T*>(this);}FormID GetFormID(){return id;}template<class T=TESForm>static T*LookupByID(FormID id){auto it=forms.find(id);return it==forms.end()?nullptr:dynamic_cast<T*>(it->second);}};
struct TESBoundObject:TESForm,TESModel {};
struct Conditions{bool allowed=true;bool IsTrue(void*,void*){return allowed;}};
struct BGSPerk:TESForm{BGSPerk* nextPerk{};std::string name="Perk";Conditions perkConditions;const char*GetName(){return name.c_str();}};
struct BGSSkillPerkTreeNode{std::vector<BGSSkillPerkTreeNode*>children;BGSPerk*perk{};std::uint32_t perkGridX{},perkGridY{};float horizontalPosition{},verticalPosition{};};
struct PlayerCharacter{struct Stats{unsigned char perkCount=3;}stats;std::set<BGSPerk*>owned;static PlayerCharacter*GetSingleton(){static PlayerCharacter p;return &p;}bool HasPerk(BGSPerk*p){return owned.contains(p);}Stats&GetGameStatsData(){return stats;}float GetBaseActorValue(ActorValue){return 60;}};
template<class T>struct NiPointer{std::shared_ptr<T> ptr;NiPointer()=default;NiPointer(T*p):ptr(p){}T*get()const{return ptr.get();}T*operator->()const{return get();}explicit operator bool()const{return bool(ptr);}void reset(T*p=nullptr){ptr.reset(p);}};
struct FixedString{std::string value;const char*c_str()const{return value.c_str();}};
struct NiNode;struct BSGeometry;
struct NiAVObject{virtual~NiAVObject()=default;virtual NiNode*AsNode(){return nullptr;}virtual BSGeometry*AsGeometry(){return nullptr;}};
struct NiNode:NiAVObject{std::vector<NiPointer<NiAVObject>> children;auto&GetChildren(){return children;}NiNode*AsNode()override{return this;}};
namespace BSGraphics{struct Texture{ID3D11ShaderResourceView*resourceView{};unsigned short width{},height{};};}
struct NiSourceTexture{FixedString name;BSGraphics::Texture*rendererTexture{};};
struct Shader{NiSourceTexture*GetBaseTexture(){return nullptr;}};
struct BSGeometry:NiAVObject{struct Data{NiPointer<Shader>shaderProperty;}data;Data&GetGeometryRuntimeData(){return data;}BSGeometry*AsGeometry()override{return this;}};
namespace BSModelDB{struct DBTraits{struct ArgsType{};};inline unsigned demands{};inline void Demand(const char*path,NiPointer<NiNode>&node,const DBTraits::ArgsType&){++demands;if(std::string(path).find("INTPerk")!=std::string::npos)return;node.reset(new NiNode);}}
}
'''
UIROOT=r'''
#pragma once
#include "engine.h"
namespace FUI::UIRoot{
inline bool open=true,blocked=false;inline ImFont*font{};
inline bool IsSessionOpen(){return open;}inline bool IsBookOpen(){return false;}inline bool IsConsoleOpen(){return false;}inline bool IsSuppressed(){return false;}inline bool HasBlockingWindow(){return blocked;}
inline bool TransitionBusy(){return false;}inline bool IsTextInputActive(){return false;}
inline ImFont*ReadableFont(){return font?font:ImGui::GetFont();}inline ImFont*BoldFont(const char*){return ReadableFont();}
}
'''
IC=r'''
#pragma once
#include "engine.h"
namespace FUI {
struct IconCache {
 struct Icon{ID3D11ShaderResourceView*srv{};int w{},h{};};
 inline static RE::TESBoundObject display;inline static unsigned paused{},prefetched{};
 static IconCache*GetSingleton(){static IconCache c;return &c;}
 static RE::TESBoundObject*MagicDisplayObject(RE::TESForm*form){display.id=99;return form?&display:nullptr;}
 void PauseForLivePreview(){++paused;}const Icon*Get(RE::TESBoundObject*){return nullptr;}void Prefetch(RE::TESBoundObject*){++prefetched;}
};
}
'''
PREVIEW=r'''
#pragma once
#include "engine.h"
namespace FUI {
struct ItemPreview {
 inline static unsigned stamp=1;RE::TESBoundObject*current{};RE::TESForm*source{};bool running{},live{};
 ID3D11Texture2D tex;ID3D11ShaderResourceView view;
 ItemPreview(){tex.desc.Width=tex.desc.Height=2048;tex.desc.SampleDesc.Count=1;}
 static ItemPreview*GetSingleton(){static ItemPreview p;return &p;}
 ID3D11Texture2D*GetTexture(){return &tex;}ID3D11ShaderResourceView*GetShaderResourceView(){return &view;}
 unsigned GetCaptureStamp(){return stamp;}void SetLiveCapture(bool b){live=b;if(!b)source=nullptr;}
 void SetInspectScale(float){}void UnloadCurrent(){current=nullptr;}bool LoadPending(){return false;}
 bool IsCurrent(RE::TESBoundObject*m){return m==current;}bool IsRunning(){return running;}void Begin(){running=true;}
 void SetMagicSource(RE::TESForm*s){if(s!=source){source=s;current=nullptr;}}
 int SceneModelCount(){return 1;}int ParkTicks(){return 2;}void SetParkPos(ImVec2){}void SetLightOffset(float,float){}
 void Request(RE::TESBoundObject*m,ImVec2,ImVec2,float,float,float,const void*,bool){current=m;}
 void GetMarginUV(ImVec2&a,ImVec2&b){a={0,0};b={640.f/2048,640.f/2048};}
};
}
'''
TABS=r'''
#pragma once
namespace FUI::OuroborosMenuTabs{enum class Page{kBackpack,kSpells,kEffects,kSkills,kMap};inline Page page=Page::kSpells;inline Page CurrentPage(){return page;}}
'''
THEME=r'''
#pragma once
#include "engine.h"
namespace FUI::Theme{
inline float scale=1;inline float Scale(){return scale;}inline float SnapAbs(float f){return f;}
inline bool RasterPanel(ImDrawList*d,ImVec2 a,ImVec2 b,unsigned){d->AddRectFilled(a,b,IM_COL32(11,14,20,255));return true;}
inline bool RasterFrame(ImDrawList*d,ImVec2 a,ImVec2 b,bool,bool){d->AddRect(a,b,IM_COL32(210,220,230,255),1,0,2*scale);return true;}
inline void RasterSlot(ImDrawList*d,ImVec2 a,ImVec2 b,bool,bool){d->AddCircleFilled({(a.x+b.x)*.5f,(a.y+b.y)*.5f},(b.x-a.x)*.5f,IM_COL32(80,95,109,255));}
inline void RasterSelectionFrame(ImDrawList*d,ImVec2 a,ImVec2 b){d->AddRect(a,b,IM_COL32(113,201,235,255));}
inline void RasterRail(ImDrawList*d,ImVec2 a,ImVec2 b,float t){d->AddLine(a,b,IM_COL32(180,202,219,255),t);}
inline bool RasterAssetInfo(const char*,ImTextureID&,int&,int&){return false;}
inline bool RasterPromptPlate(ImDrawList*d,ImVec2 a,ImVec2 b,float){d->AddRectFilled(a,b,IM_COL32(35,41,50,255));d->AddRect(a,b,IM_COL32(151,164,180,255));return true;}
}
'''
FLOW=r'''
#include "ui/OuroborosSpellPreview.cpp"
#include "ui/OuroborosConstellationArt.cpp"
int main(){
 ImGui::CreateContext();auto&io=ImGui::GetIO();io.IniFilename=nullptr;io.DisplaySize={1920,1080};io.DeltaTime=1.f/60;
 io.Fonts->AddFontDefault();unsigned char*p;int w,h;io.Fonts->GetTexDataAsRGBA32(&p,&w,&h);io.Fonts->SetTexID(1);
 namespace P=FUI::OuroborosSpellPreview;namespace T=FUI::OuroborosMenuTabs;
 RE::TESBoundObject a,b;a.id=10;b.id=11;RE::TESForm::forms={{10,&a},{11,&b}};
 auto*c=FUI::ItemPreview::GetSingleton();
 auto start=[&]{ImGui::NewFrame();ImGui::Begin("Test");};auto end=[&]{ImGui::End();ImGui::Render();};
 start();P::Select(&a);assert(P::PrepareFrame());assert(!P::Draw(ImGui::GetWindowDrawList(),{20,20,280,280}));end();
 ++c->stamp;P::HarvestFrame();assert(textureCount==1&&viewCount==1&&copies==1);
 start();assert(P::Draw(ImGui::GetWindowDrawList(),{20,20,280,280}));P::Select(&b);
 assert(!P::Draw(ImGui::GetWindowDrawList(),{20,20,280,280}));assert(P::PrepareFrame());assert(!P::Draw(ImGui::GetWindowDrawList(),{20,20,280,280}));end();
 ++c->stamp;P::HarvestFrame();assert(textureCount==2);T::page=T::Page::kBackpack;assert(!P::PrepareFrame());
 start();P::Select(&a);assert(P::Draw(ImGui::GetWindowDrawList(),{20,20,280,280}));end();
 assert(textureCount==2);T::page=T::Page::kSpells;P::PrepareFrame();++c->stamp;P::HarvestFrame();assert(textureCount==2);
 RE::TESForm*forms[]={&a,&b,&a};P::QueueWarm(forms);P::nextWarm=0;P::WarmNext();P::nextWarm=0;P::WarmNext();assert(P::warmModels.size()==1);
 // Exercise eviction and source identity with many spells sharing one display.
 std::array<RE::TESBoundObject,30> more;
 for(unsigned i=0;i<more.size();++i){more[i].id=100+i;P::Select(&more[i]);P::PrepareFrame();++c->stamp;P::HarvestFrame();assert(P::budget.Bytes()<=24ull*1024*1024);}
 assert(textureCount<30&&textureCount==viewCount);
 P::InvalidateCaches();P::PrepareFrame();assert(textureCount==0&&viewCount==0&&P::warmModels.empty());
 start();assert(!P::Draw(ImGui::GetWindowDrawList(),{20,20,280,280}));end();
 ImGui::DestroyContext();puts("Production preview: same-MDOB source switch, immediate revisit, scene ownership, model deduplication, GPU eviction and load invalidation passed");
}
'''

def block(source,needle):
    a=source.index(needle);b=source.index('{',a);depth=1;p=b+1
    # These selected functions have balanced braces inside comments/strings.
    while depth:
        depth+=(source[p]=='{')-(source[p]=='}');p+=1
    return source[a:p]

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--imgui',type=Path,required=True);args=ap.parse_args()
    root=Path(__file__).resolve().parents[1];src=root/'native/GridInventory/src';imgui=args.imgui.resolve()
    with tempfile.TemporaryDirectory(prefix='ouroboros-perk-preview-') as tmp:
        p=Path(tmp)
        files={'d3d11.h':D3D,'engine.h':ENGINE,'ui/UIRoot.h':UIROOT,'ui/IconCache.h':IC,'ui/ItemPreview.h':PREVIEW,'ui/OuroborosMenuTabs.h':TABS,'ui/Theme.h':THEME,
               'ui/OuroborosPages.h':'#pragma once\nnamespace FUI::OuroborosPages {inline int MagicTab(){return 0;}}',
               'RE/B/BSModelDB.h':'#pragma once\n#include "engine.h"','RE/N/NiSourceTexture.h':'#pragma once\n#include "engine.h"'}
        for name,content in files.items():
            f=p/name;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(content)
        # Copy both complete translation units: local quote includes resolve to
        # the explicit boundary doubles above, not to an accidental host SDK.
        for name in ['OuroborosSpellPreview.cpp','OuroborosSpellPreview.h','OuroborosConstellationArt.cpp','OuroborosConstellationArt.h']:
            (p/'ui'/name).write_bytes((src/'ui'/name).read_bytes())
        (p/'flow.cpp').write_text(FLOW)
        common=['g++','-std=c++23','-O0','-g','-Wall','-Wextra','-Wno-unused-parameter','-I'+str(p),'-I'+str(imgui),'-I'+str(src),'-include',str(p/'engine.h')]
        objects=[]
        for name in ['imgui','imgui_draw','imgui_widgets','imgui_tables']:
            obj=p/(name+'.o');subprocess.run(['g++','-std=c++20','-O1','-I'+str(imgui),'-c',str(imgui/(name+'.cpp')),'-o',str(obj)],check=True);objects.append(str(obj))
        subprocess.run([*common,str(p/'flow.cpp'),*objects,'-o',str(p/'flow')],check=True)
        subprocess.run([str(p/'flow')],check=True)
        # The page test below compiles the actual DrawSkills body and helper
        # drawing functions against the real ImGui API and synthetic records.
        page=(src/'ui/OuroborosPages.cpp').read_text()
        support=(root/'tests/perk_draw_fixture.h').read_text()
        functions=['void ConfirmPerk(','void Label(','void FitLabel(','void Heading(','void Line(','void Frame(','bool Button(','void Paragraph(','void RankPips(','void PerkDetails(','bool PerkConfirmationOpen(','bool ClosePerkConfirmation(','void ResetSkills(','void StepSkill(','void DrawSkills(']
        code=support+'\nnamespace FUI::OuroborosPages {\n'+ '\n'.join(block(page,n) for n in functions)+'\n}\n'+(root/'tests/perk_draw_main.cpp').read_text()
        (p/'page.cpp').write_text(code)
        subprocess.run([*common,str(p/'page.cpp'),*objects,'-o',str(p/'page')],check=True)
        subprocess.run([str(p/'page')],check=True)
if __name__=='__main__':main()
