"""Run the production render-state flow with fake D3D calls and real ImGui types.
Checks capture ordering, frame hitches, first-frame timing, retargeting and idle
work. It does not execute HLSL, render a GPU image or load the Windows DLL.
"""
from pathlib import Path
import argparse,subprocess,tempfile
from compile_fog_morph_smoke import D3D,COM,COMPILER
HARNESS=r'''
#include <imgui.h>
#include <d3d11.h>
#include <d3dcompiler.h>
#include "ui/OuroborosFogMorph.h"
#include <array>
#include <cassert>
#include <cstdlib>
#include <cstring>
#include <iostream>
#include <vector>
namespace Test { double now{};int allocations{};bool failMap{};std::array<float,40> parameters{};std::vector<int> rendered,elements;std::vector<std::array<float,40>> composites; }
ImGuiIO::ImGuiIO(){std::memset(this,0,sizeof(*this));DisplaySize={1920,1080};DisplayFramebufferScale={1,1};DeltaTime=.016f;}
void ImDrawData::Clear(){Valid=false;CmdListsCount=TotalIdxCount=TotalVtxCount=0;CmdLists.clear();DisplayPos=DisplaySize=FramebufferScale={0,0};OwnerViewport=nullptr;Textures=nullptr;}
namespace ImGui {void* MemAlloc(std::size_t n){return std::malloc(n);}void MemFree(void*p){std::free(p);}ImGuiIO& GetIO(){static ImGuiIO io;return io;}double GetTime(){return Test::now;}ImDrawData* GetDrawData(){static ImDrawData data;return &data;}}
ImDrawList::ImDrawList(ImDrawListSharedData*){}
ImDrawList::~ImDrawList(){}
void ImDrawListSplitter::ClearFreeMemory(){}
ImDrawList* ImDrawList::CloneOutput()const{auto* p=IM_NEW(ImDrawList)(nullptr);p->CmdBuffer=CmdBuffer;p->IdxBuffer=IdxBuffer;p->VtxBuffer=VtxBuffer;return p;}
void ImGui_ImplDX11_RenderDrawData(ImDrawData* data){assert(data&&data->Valid);Test::rendered.push_back(data->TotalVtxCount);int count=0;for(auto*list:data->CmdLists)for(auto&cmd:list->CmdBuffer)count+=cmd.ElemCount;Test::elements.push_back(count);}
#define RELEASE(type) unsigned long type::Release(){return 1;}
RELEASE(ID3D11Texture2D) RELEASE(ID3D11RenderTargetView) RELEASE(ID3D11ShaderResourceView)
RELEASE(ID3D11DepthStencilView) RELEASE(ID3D11BlendState) RELEASE(ID3D11DepthStencilState)
RELEASE(ID3D11RasterizerState) RELEASE(ID3D11InputLayout) RELEASE(ID3D11VertexShader)
RELEASE(ID3D11PixelShader) RELEASE(ID3D11GeometryShader) RELEASE(ID3D11HullShader)
RELEASE(ID3D11DomainShader) RELEASE(ID3D11ClassInstance) RELEASE(ID3D11Buffer) RELEASE(ID3D11SamplerState)
RELEASE(ID3DBlob)
#undef RELEASE
void* ID3DBlob::GetBufferPointer(){static char bytes[4]{};return bytes;}std::size_t ID3DBlob::GetBufferSize(){return 4;}
HRESULT D3DCompile(const void*,std::size_t,const char*,const void*,const void*,const char*,const char*,UINT,UINT,ID3DBlob** out,ID3DBlob**){*out=new ID3DBlob;return 0;}
#define CREATE(name,type,args) HRESULT ID3D11Device::name args {*out=new type;++Test::allocations;return 0;}
CREATE(CreateTexture2D,ID3D11Texture2D,(const D3D11_TEXTURE2D_DESC*,const void*,ID3D11Texture2D**out))
CREATE(CreateRenderTargetView,ID3D11RenderTargetView,(ID3D11Texture2D*,const void*,ID3D11RenderTargetView**out))
CREATE(CreateShaderResourceView,ID3D11ShaderResourceView,(ID3D11Texture2D*,const void*,ID3D11ShaderResourceView**out))
CREATE(CreateVertexShader,ID3D11VertexShader,(const void*,std::size_t,const void*,ID3D11VertexShader**out))
CREATE(CreatePixelShader,ID3D11PixelShader,(const void*,std::size_t,const void*,ID3D11PixelShader**out))
CREATE(CreateBuffer,ID3D11Buffer,(const D3D11_BUFFER_DESC*,const void*,ID3D11Buffer**out))
CREATE(CreateSamplerState,ID3D11SamplerState,(const D3D11_SAMPLER_DESC*,ID3D11SamplerState**out))
CREATE(CreateBlendState,ID3D11BlendState,(const D3D11_BLEND_DESC*,ID3D11BlendState**out))
CREATE(CreateDepthStencilState,ID3D11DepthStencilState,(const D3D11_DEPTH_STENCIL_DESC*,ID3D11DepthStencilState**out))
CREATE(CreateRasterizerState,ID3D11RasterizerState,(const D3D11_RASTERIZER_DESC*,ID3D11RasterizerState**out))
#undef CREATE
#define NOTHING(name,args) void ID3D11DeviceContext::name args {}
NOTHING(OMGetRenderTargets,(UINT,ID3D11RenderTargetView**,ID3D11DepthStencilView**))
NOTHING(OMSetRenderTargets,(UINT,ID3D11RenderTargetView*const*,ID3D11DepthStencilView*))
NOTHING(OMGetBlendState,(ID3D11BlendState**,float*,UINT*))
NOTHING(OMSetBlendState,(ID3D11BlendState*,const float*,UINT))
NOTHING(OMGetDepthStencilState,(ID3D11DepthStencilState**,UINT*))
NOTHING(OMSetDepthStencilState,(ID3D11DepthStencilState*,UINT))
NOTHING(RSGetState,(ID3D11RasterizerState**)) NOTHING(RSSetState,(ID3D11RasterizerState*))
NOTHING(RSGetViewports,(UINT*,D3D11_VIEWPORT*)) NOTHING(RSSetViewports,(UINT,const D3D11_VIEWPORT*))
NOTHING(IAGetInputLayout,(ID3D11InputLayout**)) NOTHING(IASetInputLayout,(ID3D11InputLayout*))
NOTHING(IAGetPrimitiveTopology,(D3D11_PRIMITIVE_TOPOLOGY*)) NOTHING(IASetPrimitiveTopology,(D3D11_PRIMITIVE_TOPOLOGY))
#define SHADER(prefix,type) NOTHING(prefix##GetShader,(type**,ID3D11ClassInstance**,UINT*)) NOTHING(prefix##SetShader,(type*,ID3D11ClassInstance*const*,UINT))
SHADER(VS,ID3D11VertexShader) SHADER(PS,ID3D11PixelShader) SHADER(GS,ID3D11GeometryShader) SHADER(HS,ID3D11HullShader) SHADER(DS,ID3D11DomainShader)
#undef SHADER
NOTHING(PSGetConstantBuffers,(UINT,UINT,ID3D11Buffer**)) NOTHING(PSSetConstantBuffers,(UINT,UINT,ID3D11Buffer*const*))
NOTHING(PSGetSamplers,(UINT,UINT,ID3D11SamplerState**)) NOTHING(PSSetSamplers,(UINT,UINT,ID3D11SamplerState*const*))
NOTHING(PSGetShaderResources,(UINT,UINT,ID3D11ShaderResourceView**)) NOTHING(PSSetShaderResources,(UINT,UINT,ID3D11ShaderResourceView*const*))
NOTHING(ClearRenderTargetView,(ID3D11RenderTargetView*,const float*)) NOTHING(Unmap,(ID3D11Buffer*,UINT))
#undef NOTHING
HRESULT ID3D11DeviceContext::Map(ID3D11Buffer*,UINT,int,UINT,D3D11_MAPPED_SUBRESOURCE*out){out->pData=Test::parameters.data();return Test::failMap?-1:0;}
void ID3D11DeviceContext::Draw(UINT,UINT){Test::composites.push_back(Test::parameters);}
int main(){
 using namespace FUI::OuroborosFogMorph;ID3D11Device device;ID3D11DeviceContext context;
 Initialize(&device,&context);assert(Available());
 auto&io=ImGui::GetIO();auto*data=ImGui::GetDrawData();data->Valid=true;data->DisplaySize=io.DisplaySize;data->FramebufferScale=io.DisplayFramebufferScale;data->TotalVtxCount=30;
 ImDrawList body(nullptr);ImDrawCmd bodyCmd;bodyCmd.ElemCount=30;body.CmdBuffer.push_back(bodyCmd);data->CmdLists.push_back(&body);data->CmdListsCount=1;
 Test::now=10;Render(data);assert(Test::rendered.back()==30);
 // A hitch and first allocation must not discard still-valid outgoing commands.
 io.DeltaTime=.7f;const auto captures=Test::rendered.size();BeforeFrame(2,2,true);
 assert(Test::rendered.size()==captures+1&&Test::rendered.back()==30);
 // Time can advance arbitrarily before the first render: that render is phase 0.
 data->TotalVtxCount=90;Test::now=11.3;Render(data);auto phase=Test::composites.back();assert(phase[0]==0&&phase[1]==1&&phase[2]==0&&phase[3]==1);
 Test::now=12.3;BeforeFrame(0,2,true);Render(data);phase=Test::composites.back();assert(std::abs(phase[0]-.5f)<.0001f&&std::abs(phase[1]-.5f)<.0001f);
 // Rapid retarget composites the current GPU surfaces; no new CPU/ImGui capture.
 const auto rendered=Test::rendered.size(),draws=Test::composites.size();BeforeFrame(2,2,true);assert(Test::rendered.size()==rendered&&Test::composites.size()==draws+1);
 Test::now=12.4;data->TotalVtxCount=120;Render(data);assert(Test::composites.back()[0]==0);
 Test::now=15;BeforeFrame(0,2,true);Render(data);const auto settled=Test::composites.size();const int allocations=Test::allocations;
 for(int i=0;i<100;++i){Test::now+=.016;BeforeFrame(0,2,true);Render(data);}assert(Test::composites.size()==settled&&Test::allocations==allocations);
 // Missing/invalidated source and resized surfaces begin fully masked.
 InvalidatePrevious();BeforeFrame(2,2,true);Test::now+=3;Render(data);phase=Test::composites.back();assert(phase[0]==1&&phase[1]==1&&phase[3]==1.f);
 io.DisplaySize={2560,1440};BeforeFrame(2,2,true);data->DisplaySize=io.DisplaySize;Test::now+=.016;Render(data);assert(Test::composites.back()[3]==1.f);
 // Failed GPU parameter mapping falls back to the ordinary menu immediately.
 Test::failMap=true;Test::now+=.3;auto drawn=Test::composites.size();Render(data);assert(Test::composites.size()==drawn&&Test::rendered.back()==120);Test::failMap=false;
 BeforeFrame(1,0,true);Render(data);assert(Test::composites.size()==drawn);
 BeforeFrame(1,2,false);Render(data);assert(Test::composites.size()==drawn);
 // A full-menu entry includes navigation in the fog source and leaves only
 // the cursor direct. The original draw commands must remain intact.
 ImDrawList navigation(nullptr);navigation.IdxBuffer.resize(6);navigation.VtxBuffer.resize(16);
 data->CmdLists.push_back(&navigation);data->CmdListsCount=2;
 BeforeFrame(1,2,true);KeepNavigation(&navigation);navigation.IdxBuffer.resize(24);
 ImDrawCmd cmd;cmd.IdxOffset=0;cmd.ElemCount=24;navigation.CmdBuffer.push_back(cmd);
 Render(data,&navigation,18);
 assert(Test::elements[Test::elements.size()-2]==48&&Test::elements.back()==6);
 assert(navigation.CmdBuffer[0].IdxOffset==0&&navigation.CmdBuffer[0].ElemCount==24);
 Test::now+=3;BeforeFrame(2,2,true);assert(Test::elements.back()==48);
 // A native-menu handoff can expose tabs without any captured content. That
 // must choose visible opening mist, not a blank outgoing menu transition.
 BeforeFrame(0,2,false);data->CmdLists.clear();data->CmdLists.push_back(&navigation);data->CmdListsCount=1;
 navigation.IdxBuffer.resize(0);KeepNavigation(&navigation);navigation.IdxBuffer.resize(24);Render(data,&navigation,18);
 BeforeFrame(2,2,true);data->CmdLists.push_back(&body);data->CmdListsCount=2;Render(data);
 assert(Test::composites.back()[3]==1.f);
 // Closing includes every navigation element while excluding the pointer.
 BeforeFrame(0,2,false);Render(data,&navigation,18);
 Test::now+=.1;BeforeFrame(3,1.075f,true);assert(Test::elements.back()==48);
 Render(data);assert(Closing());assert(Test::composites.back()[0]==0&&Test::composites.back()[3]==1);
 Test::now+=1.2;BeforeFrame(0,1.075f,true);const auto closedRenders=Test::rendered.size();Render(data);
 assert(!Closing()&&Test::rendered.size()==closedRenders);
 // R77 disables vapor retention. A null backdrop on close adds no second
 // composite; opening with live paper still shares the foreground phase.
 InvalidatePrevious();data->CmdLists.clear();body.VtxBuffer.resize(12);body.IdxBuffer.resize(30);
 data->CmdLists.push_back(&body);data->CmdListsCount=1;data->TotalVtxCount=12;data->TotalIdxCount=30;
 RenderBackdrop(data);Render(data);BeforeFrame(3,1.075f,true);RenderBackdrop(nullptr);Render(data);
 assert(Closing());const auto afterFirst=Test::composites.size();
 Test::now+=.5;BeforeFrame(0,1.075f,true);RenderBackdrop(nullptr);Render(data);
 assert(Test::composites.size()==afterFirst+1);
 Test::now+=1;BeforeFrame(0,1.075f,true);RenderBackdrop(nullptr);Render(data);
 const auto afterClose=Test::composites.size();RenderBackdrop(nullptr);assert(Test::composites.size()==afterClose);
 BeforeFrame(1,1.075f,true);RenderBackdrop(data);Render(data);assert(!Closing());
 assert(Test::composites[Test::composites.size()-2]==Test::composites.back());
 // A backend clock advance between prepass and foreground must not split phases.
 Test::now+=.25;BeforeFrame(0,1.075f,true);RenderBackdrop(data);
 const auto paperPhase=Test::composites.back();Test::now+=.017;Render(data);
 assert(Test::composites.back()==paperPhase);
 Test::now+=2;BeforeFrame(0,1.075f,true);RenderBackdrop(data);Render(data);
 const auto idlePaper=Test::composites.size();const int idleAlloc=Test::allocations;
 for(int i=0;i<100;++i){Test::now+=.016;BeforeFrame(0,1.075f,true);RenderBackdrop(data);Render(data);}
 assert(Test::composites.size()==idlePaper&&Test::allocations==idleAlloc);
 // Local category changes keep live category/top navigation and panel art.
 // Marker ranges may share an ImDrawCmd and overlap; no duplicated geometry.
 InvalidatePrevious();data->CmdLists.clear();data->CmdLists.push_back(&body);
 data->CmdLists.push_back(&navigation);data->CmdListsCount=2;data->TotalVtxCount=28;data->TotalIdxCount=54;
 auto paint=[&]{
   body.CmdBuffer.clear();ImDrawCmd b;b.ElemCount=30;body.CmdBuffer.push_back(b);
   body.IdxBuffer.resize(6);KeepCategoryArt(&body,0);KeepCategoryArt(&body,3);
   body.IdxBuffer.resize(18);KeepCategoryArt(&body,12);body.IdxBuffer.resize(30);
   navigation.CmdBuffer.clear();navigation.IdxBuffer.resize(0);KeepCategoryNavigation(&navigation);
   navigation.IdxBuffer.resize(8);KeepNavigation(&navigation);navigation.IdxBuffer.resize(24);
   ImDrawCmd n;n.ElemCount=24;navigation.CmdBuffer.push_back(n);
 };
 BeforeFrame(0,1.075f,true);paint();Render(data,&navigation,16);
 BeforeFrame(6,1.075f,true);assert(Test::elements.back()==18);paint();Render(data,&navigation,16);
 assert(Closing());assert(Test::elements[Test::elements.size()-2]==12&&Test::elements.back()==24);
 assert(body.CmdBuffer.Size==1&&body.CmdBuffer[0].ElemCount==30&&navigation.CmdBuffer[0].ElemCount==24);
 // Backdrop stays direct while the list/detail content dissolves.
 const auto scopedComposites=Test::composites.size();RenderBackdrop(data);
 assert(Test::composites.size()==scopedComposites&&Test::elements.back()==54);
 Test::now+=1.2;BeforeFrame(0,1.075f,true);paint();const auto doneScoped=Test::composites.size();Render(data,&navigation,16);
 assert(!Closing()&&Test::composites.size()==doneScoped);
 assert(Test::elements[Test::elements.size()-2]==12&&Test::elements.back()==24);
 // Keep the stable shell visible even between the rendered empty frame and commit.
 BeforeFrame(0,1.075f,true);paint();Render(data,&navigation,16);assert(Test::elements.back()==24);
 BeforeFrame(7,1.075f,true);paint();Render(data,&navigation,16);
 assert(Test::elements[Test::elements.size()-3]==12&&Test::elements[Test::elements.size()-2]==18&&Test::elements.back()==24);
 Test::now+=1.2;BeforeFrame(0,1.075f,true);paint();Render(data,&navigation,16);assert(Test::elements.back()==54);
 const auto scopeIdle=Test::composites.size();const auto scopeAllocations=Test::allocations;
 for(int i=0;i<100;++i){Test::now+=.016;BeforeFrame(0,1.075f,true);paint();Render(data,&navigation,16);}
 assert(Test::composites.size()==scopeIdle&&Test::allocations==scopeAllocations);
 // Inventory/Magic changes retain whole navigation controls and mist.
 // Category labels switch at commit with their plates, never in a separate fog pass.
 BeforeFrame(4,1.075f,true);assert(Test::elements.back()==38);paint();Render(data,&navigation,16);
 assert(Test::elements.back()==16);
 Test::now+=1.2;BeforeFrame(0,1.075f,true);paint();Render(data,&navigation,16);assert(Test::elements.back()==16);
 BeforeFrame(5,1.075f,true);paint();Render(data,&navigation,16);
 assert(Test::elements[Test::elements.size()-2]==38&&Test::elements.back()==16);
 Test::now+=1.2;BeforeFrame(0,1.075f,true);paint();Render(data,&navigation,16);
 // Retarget a running category exit to a different layout. Its formerly
 // retained frame is added to the GPU snapshot before restarting the exit.
 BeforeFrame(6,1.075f,true);paint();Render(data,&navigation,16);
 Test::now+=.25;BeforeFrame(0,1.075f,true);paint();Render(data,&navigation,16);
 BeforeFrame(6,1.075f,true,false,false);assert(Test::elements.back()==12);
 paint();Render(data,&navigation,16);
 Test::now+=1.2;BeforeFrame(0,1.075f,true);paint();Render(data,&navigation,16);
 BeforeFrame(7,1.075f,true,false,false);paint();Render(data,&navigation,16);
 Test::now+=1.2;BeforeFrame(0,1.075f,true);paint();Render(data,&navigation,16);
 // Effects changes panel bounds and removes its preview: all 30 panel
 // indices, including all 12 marked frame indices, must join the capture.
 BeforeFrame(6,1.075f,true,false,false);assert(Test::elements.back()==30);
 paint();Render(data,&navigation,16);assert(Test::elements.back()==24);
 Test::now+=1.2;BeforeFrame(0,1.075f,true);paint();Render(data,&navigation,16);
 BeforeFrame(7,1.075f,true,false,false);paint();Render(data,&navigation,16);
 assert(Test::elements[Test::elements.size()-2]==30&&Test::elements.back()==24);
 Test::now+=1.2;BeforeFrame(0,1.075f,true);paint();Render(data,&navigation,16);
 // Full exit includes all frames/content/navigation (46 indices), no pointer.
 BeforeFrame(3,1.075f,true);assert(Test::elements.back()==46);
 body.CmdBuffer.clear();navigation.CmdBuffer.clear();
 const auto closePasses=Test::elements.size();Render(data);assert(Closing());
 assert(Test::elements.size()==closePasses); // no retained orphan frame pass
 Test::now+=.26875;BeforeFrame(0,1.075f,true);Render(data);
 assert(std::abs(Test::composites.back()[0]-.15625f)<.00001f);
 Test::now+=1;BeforeFrame(0,1.075f,true);Render(data);
 assert(!Closing()&&Test::elements.size()==closePasses);
 // One persistent shell, retained across page, category and cross-owner transitions.
 // A local change holds the source intact until both UI surfaces are available.
 InvalidatePrevious();BeforeFrame(0,1,true);
 auto shared=[&]{
   body.IdxBuffer.resize(6);KeepSharedArtwork(&body,0);body.IdxBuffer.resize(30);
   body.CmdBuffer.clear();ImDrawCmd content;content.ElemCount=30;body.CmdBuffer.push_back(content);
   navigation.IdxBuffer.resize(0);KeepNavigation(&navigation);navigation.IdxBuffer.resize(24);
   navigation.CmdBuffer.clear();ImDrawCmd top;top.ElemCount=24;navigation.CmdBuffer.push_back(top);
 };
 shared();Render(data,&navigation,16);
 for(int mode:{8,9}){
   auto passes=Test::composites.size();
   BeforeFrame(mode,1,true);assert(!Closing()&&!Active());
   assert(Test::elements.back()==24); // captured body only, six shell indices and header excluded
   shared();Render(data,&navigation,16);assert(Test::composites.size()==passes&&Test::elements.back()==54);
   BeforeFrame(mode+2,1,true);shared();Render(data,&navigation,16);
   assert(Test::composites.size()==passes+1&&Test::composites.back()[7]==1);
   const auto n=Test::elements.size();assert(Test::elements[n-3]==24&&Test::elements[n-2]==6&&Test::elements[n-1]==24);
   Test::now+=1.1;BeforeFrame(0,1,true);shared();Render(data,&navigation,16);
 }
 BeforeFrame(8,1,true);shared();Render(data,&navigation,16);
 io.DisplaySize.x+=4;data->DisplaySize=io.DisplaySize;BeforeFrame(10,1,true);shared();Render(data,&navigation,16);
 assert(Test::composites.back()[7]==0); // stale pixels are not compared after a resize
 Test::now+=2;BeforeFrame(0,1,true);shared();Render(data,&navigation,16);
 BeforeFrame(3,1,true);assert(Test::elements.back()==40); // body and live header, never the six shell indices
 BeforeFrame(0,1,true);shared();Render(data,&navigation,16);assert(Test::elements.back()==6);
 data->CmdLists.clear();InvalidatePrevious();
 std::cout<<"PASS: production capture ordering, page/category scopes, live navigation/mist, unchanged category frames, changing frame capture, Journal curve and synchronous paper pass, full exits, hitch, first-frame clock, rapid retarget, resize, GPU failure and zero idle passes\n";
}
'''
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--imgui',type=Path,required=True);a=p.parse_args()
 source=Path(__file__).resolve().parents[1]/'native/GridInventory/src'
 with tempfile.TemporaryDirectory(prefix='fog-flow-') as tmp:
  d=Path(tmp);(d/'wrl').mkdir()
  for name,value in {'d3d11.h':D3D,'d3dcompiler.h':COMPILER,'wrl/client.h':COM,'imgui_impl_dx11.h':'struct ImDrawData;void ImGui_ImplDX11_RenderDrawData(ImDrawData*);','flow.cpp':HARNESS}.items():(d/name).write_text(value)
  subprocess.run(['g++','-std=c++23','-O1','-UNDEBUG','-I'+str(d),'-I'+str(a.imgui.resolve()),'-I'+str(source),str(source/'ui/OuroborosFogMorph.cpp'),str(d/'flow.cpp'),'-o',str(d/'flow')],check=True)
  subprocess.run([str(d/'flow')],check=True)
if __name__=='__main__':main()
