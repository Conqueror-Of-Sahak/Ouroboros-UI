"""Syntax-check the actual D3D11 morph translation unit against real ImGui.

The Windows platform declarations are typed stubs. This does not compile HLSL,
link the Windows DLL, emulate the GPU or validate Skyrim rendering.
"""
from pathlib import Path
import argparse, subprocess, tempfile

D3D = r'''
#pragma once
#include <cstddef>
#include <cstdint>
using UINT=unsigned; using HRESULT=long; using BOOL=int;
#define TRUE 1
#define FAILED(x) ((x)<0)
constexpr float D3D11_FLOAT32_MAX=3.402823466e+38F;
#define DECL(name) struct name { unsigned long Release(); };
DECL(ID3D11Texture2D) DECL(ID3D11RenderTargetView) DECL(ID3D11ShaderResourceView)
DECL(ID3D11DepthStencilView) DECL(ID3D11BlendState) DECL(ID3D11DepthStencilState)
DECL(ID3D11RasterizerState) DECL(ID3D11InputLayout) DECL(ID3D11VertexShader)
DECL(ID3D11PixelShader) DECL(ID3D11GeometryShader) DECL(ID3D11HullShader)
DECL(ID3D11DomainShader) DECL(ID3D11ClassInstance) DECL(ID3D11Buffer) DECL(ID3D11SamplerState)
#undef DECL
using D3D11_PRIMITIVE_TOPOLOGY=int;
constexpr int D3D11_PRIMITIVE_TOPOLOGY_TRIANGLELIST=4, DXGI_FORMAT_R8G8B8A8_UNORM=28;
constexpr int D3D11_USAGE_DEFAULT=0,D3D11_USAGE_DYNAMIC=2,D3D11_BIND_RENDER_TARGET=32,D3D11_BIND_SHADER_RESOURCE=8;
constexpr int D3D11_BIND_CONSTANT_BUFFER=4,D3D11_CPU_ACCESS_WRITE=65536,D3D11_MAP_WRITE_DISCARD=4;
constexpr int D3D11_FILTER_MIN_MAG_MIP_LINEAR=21,D3D11_TEXTURE_ADDRESS_BORDER=4,D3D11_COMPARISON_ALWAYS=8;
constexpr int D3D11_BLEND_ONE=2,D3D11_BLEND_INV_SRC_ALPHA=6,D3D11_BLEND_OP_ADD=1,D3D11_COLOR_WRITE_ENABLE_ALL=15;
constexpr int D3D11_FILL_SOLID=3,D3D11_CULL_NONE=1;
struct D3D11_VIEWPORT { float TopLeftX,TopLeftY,Width,Height,MinDepth,MaxDepth; };
struct D3D11_TEXTURE2D_DESC {UINT Width,Height,MipLevels,ArraySize;int Format;struct {UINT Count,Quality;} SampleDesc;int Usage;UINT BindFlags,CPUAccessFlags,MiscFlags;};
struct D3D11_BUFFER_DESC {UINT ByteWidth;int Usage;UINT BindFlags,CPUAccessFlags,MiscFlags,StructureByteStride;};
struct D3D11_SAMPLER_DESC {int Filter,AddressU,AddressV,AddressW;float MipLODBias;UINT MaxAnisotropy;int ComparisonFunc;float BorderColor[4],MinLOD,MaxLOD;};
struct D3D11_RENDER_TARGET_BLEND_DESC {BOOL BlendEnable;int SrcBlend,DestBlend,BlendOp,SrcBlendAlpha,DestBlendAlpha,BlendOpAlpha;unsigned char RenderTargetWriteMask;};
struct D3D11_BLEND_DESC {BOOL AlphaToCoverageEnable,IndependentBlendEnable;D3D11_RENDER_TARGET_BLEND_DESC RenderTarget[8];};
struct D3D11_DEPTH_STENCIL_DESC {BOOL DepthEnable;int DepthWriteMask,DepthFunc;BOOL StencilEnable;unsigned char StencilReadMask,StencilWriteMask;};
struct D3D11_RASTERIZER_DESC {int FillMode,CullMode;BOOL FrontCounterClockwise;int DepthBias;float DepthBiasClamp,SlopeScaledDepthBias;BOOL DepthClipEnable,ScissorEnable,MultisampleEnable,AntialiasedLineEnable;};
struct D3D11_MAPPED_SUBRESOURCE {void* pData;UINT RowPitch,DepthPitch;};
struct ID3D11Device {
 HRESULT CreateTexture2D(const D3D11_TEXTURE2D_DESC*,const void*,ID3D11Texture2D**);
 HRESULT CreateRenderTargetView(ID3D11Texture2D*,const void*,ID3D11RenderTargetView**);
 HRESULT CreateShaderResourceView(ID3D11Texture2D*,const void*,ID3D11ShaderResourceView**);
 HRESULT CreateVertexShader(const void*,std::size_t,const void*,ID3D11VertexShader**);
 HRESULT CreatePixelShader(const void*,std::size_t,const void*,ID3D11PixelShader**);
 HRESULT CreateBuffer(const D3D11_BUFFER_DESC*,const void*,ID3D11Buffer**);
 HRESULT CreateSamplerState(const D3D11_SAMPLER_DESC*,ID3D11SamplerState**);
 HRESULT CreateBlendState(const D3D11_BLEND_DESC*,ID3D11BlendState**);
 HRESULT CreateDepthStencilState(const D3D11_DEPTH_STENCIL_DESC*,ID3D11DepthStencilState**);
 HRESULT CreateRasterizerState(const D3D11_RASTERIZER_DESC*,ID3D11RasterizerState**);
};
struct ID3D11DeviceContext {
 void OMGetRenderTargets(UINT,ID3D11RenderTargetView**,ID3D11DepthStencilView**);
 void OMSetRenderTargets(UINT,ID3D11RenderTargetView* const*,ID3D11DepthStencilView*);
 void OMGetBlendState(ID3D11BlendState**,float*,UINT*);
 void OMSetBlendState(ID3D11BlendState*,const float*,UINT);
 void OMGetDepthStencilState(ID3D11DepthStencilState**,UINT*);
 void OMSetDepthStencilState(ID3D11DepthStencilState*,UINT);
 void RSGetState(ID3D11RasterizerState**);void RSSetState(ID3D11RasterizerState*);
 void RSGetViewports(UINT*,D3D11_VIEWPORT*);void RSSetViewports(UINT,const D3D11_VIEWPORT*);
 void IAGetInputLayout(ID3D11InputLayout**);void IASetInputLayout(ID3D11InputLayout*);
 void IAGetPrimitiveTopology(D3D11_PRIMITIVE_TOPOLOGY*);void IASetPrimitiveTopology(D3D11_PRIMITIVE_TOPOLOGY);
#define SHADER(prefix,type) void prefix##GetShader(type**,ID3D11ClassInstance**,UINT*);void prefix##SetShader(type*,ID3D11ClassInstance* const*,UINT);
 SHADER(VS,ID3D11VertexShader) SHADER(PS,ID3D11PixelShader) SHADER(GS,ID3D11GeometryShader) SHADER(HS,ID3D11HullShader) SHADER(DS,ID3D11DomainShader)
#undef SHADER
 void PSGetConstantBuffers(UINT,UINT,ID3D11Buffer**);void PSSetConstantBuffers(UINT,UINT,ID3D11Buffer* const*);
 void PSGetSamplers(UINT,UINT,ID3D11SamplerState**);void PSSetSamplers(UINT,UINT,ID3D11SamplerState* const*);
 void PSGetShaderResources(UINT,UINT,ID3D11ShaderResourceView**);void PSSetShaderResources(UINT,UINT,ID3D11ShaderResourceView* const*);
 void ClearRenderTargetView(ID3D11RenderTargetView*,const float*);
 HRESULT Map(ID3D11Buffer*,UINT,int,UINT,D3D11_MAPPED_SUBRESOURCE*);void Unmap(ID3D11Buffer*,UINT);
 void Draw(UINT,UINT);
};
'''
COM = r'''
#pragma once
namespace Microsoft::WRL {
template<class T> class ComPtr {
 T* pointer{};
 public: ComPtr()=default;ComPtr(ComPtr&&)=default;ComPtr& operator=(ComPtr&&)=default;
 T* Get()const{return pointer;}T* operator->()const{return pointer;}
 explicit operator bool()const{return pointer!=nullptr;}
 T** GetAddressOf(){return &pointer;}T** ReleaseAndGetAddressOf(){Reset();return &pointer;}
 void Reset(){pointer=nullptr;}
};}
'''
COMPILER = r'''
#pragma once
#include "d3d11.h"
struct ID3DBlob {void* GetBufferPointer();std::size_t GetBufferSize();unsigned long Release();};
HRESULT D3DCompile(const void*,std::size_t,const char*,const void*,const void*,const char*,const char*,UINT,UINT,ID3DBlob**,ID3DBlob**);
'''
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--imgui',type=Path,required=True);p.add_argument('--compiler',default='g++');a=p.parse_args()
    assert (a.imgui/'imgui.h').is_file()
    source=Path(__file__).resolve().parents[1]/'native/GridInventory/src'
    with tempfile.TemporaryDirectory(prefix='ouroboros-morph-check-') as folder:
        d=Path(folder);(d/'wrl').mkdir();(d/'d3d11.h').write_text(D3D);(d/'wrl/client.h').write_text(COM);(d/'d3dcompiler.h').write_text(COMPILER)
        (d/'imgui_impl_dx11.h').write_text('struct ImDrawData;void ImGui_ImplDX11_RenderDrawData(ImDrawData*);\n')
        subprocess.run([a.compiler,'-std=c++23','-fsyntax-only','-fmax-errors=8','-I'+str(d),'-I'+str(a.imgui.resolve()),'-I'+str(source),str(source/'ui/OuroborosFogMorph.cpp')],check=True)
    print('PASS: actual fog-morph C++ translation unit, real ImGui, typed platform declarations; not a Windows/HLSL build.')
if __name__=='__main__':main()
