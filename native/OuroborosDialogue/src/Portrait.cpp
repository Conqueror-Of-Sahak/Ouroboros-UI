#include <RE/Skyrim.h>
#include <SKSE/SKSE.h>
#include <Windows.h>
#include <d3d11.h>
#include <dxgi.h>
#include <wincodec.h>
#include <wrl/client.h>
#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstring>
#include <mutex>
#include <string>
#include <vector>
#include "Portrait.h"
namespace OuroborosPortrait {
namespace {
using Microsoft::WRL::ComPtr;
std::mutex mutex;
Request request;
std::uint64_t completed=0, stagedToken=0;
std::string result;
ComPtr<ID3D11Texture2D> staged;
unsigned frames=0,attempts=0;
DXGI_FORMAT format=DXGI_FORMAT_UNKNOWN;
unsigned width=0,height=0;
using PresentFn=HRESULT(STDMETHODCALLTYPE*)(IDXGISwapChain*,UINT,UINT);
std::atomic<PresentFn> previous{nullptr};
std::atomic<IDXGISwapChain*> target{nullptr};
std::string Base64(const unsigned char* bytes,std::size_t n) {
 constexpr char alphabet[]="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
 std::string s;s.reserve((n+2)/3*4);
 for(std::size_t i=0;i<n;i+=3) {
  unsigned v=static_cast<unsigned>(bytes[i])<<16;
  if(i+1<n)v|=static_cast<unsigned>(bytes[i+1])<<8;
  if(i+2<n)v|=bytes[i+2];
  s+=alphabet[v>>18];s+=alphabet[(v>>12)&63];s+=i+1<n?alphabet[(v>>6)&63]:'=';s+=i+2<n?alphabet[v&63]:'=';
 }
 return s;
}
std::string Encode(const std::vector<unsigned char>& bgra,UINT w,UINT h) {
 const HRESULT co=CoInitializeEx(nullptr,COINIT_MULTITHREADED);
 struct Uninit {bool call;~Uninit(){if(call)CoUninitialize();}} uninit{SUCCEEDED(co)};
 if(FAILED(co) && co!=RPC_E_CHANGED_MODE)return {};
 ComPtr<IWICImagingFactory> factory;
 if(FAILED(CoCreateInstance(CLSID_WICImagingFactory,nullptr,CLSCTX_INPROC_SERVER,IID_PPV_ARGS(&factory))))return {};
 ComPtr<IStream> stream;if(FAILED(CreateStreamOnHGlobal(nullptr,TRUE,&stream)))return {};
 ComPtr<IWICBitmapEncoder> encoder;ComPtr<IWICBitmapFrameEncode> frame;ComPtr<IPropertyBag2> props;
 if(FAILED(factory->CreateEncoder(GUID_ContainerFormatPng,nullptr,&encoder)) || FAILED(encoder->Initialize(stream.Get(),WICBitmapEncoderNoCache)) || FAILED(encoder->CreateNewFrame(&frame,&props)) || FAILED(frame->Initialize(props.Get())) || FAILED(frame->SetSize(w,h)))return {};
 WICPixelFormatGUID pixel=GUID_WICPixelFormat32bppBGRA;
 if(FAILED(frame->SetPixelFormat(&pixel)) || !IsEqualGUID(pixel,GUID_WICPixelFormat32bppBGRA))return {};
 if(FAILED(frame->WritePixels(h,w*4,static_cast<UINT>(bgra.size()),const_cast<BYTE*>(bgra.data()))) || FAILED(frame->Commit()) || FAILED(encoder->Commit()))return {};
 STATSTG stat{};if(FAILED(stream->Stat(&stat,STATFLAG_NONAME)) || stat.cbSize.HighPart || stat.cbSize.LowPart>4*1024*1024)return {};
 HGLOBAL memory{};if(FAILED(GetHGlobalFromStream(stream.Get(),&memory)))return {};
 auto bytes=static_cast<unsigned char*>(GlobalLock(memory));if(!bytes)return {};
 std::string png="data:image/png;base64,"+Base64(bytes,stat.cbSize.LowPart);GlobalUnlock(memory);return png;
}
bool Supported(DXGI_FORMAT f) {
 return f==DXGI_FORMAT_R8G8B8A8_UNORM || f==DXGI_FORMAT_R8G8B8A8_UNORM_SRGB || f==DXGI_FORMAT_B8G8R8A8_UNORM || f==DXGI_FORMAT_B8G8R8A8_UNORM_SRGB || f==DXGI_FORMAT_R10G10B10A2_UNORM;
}
void Capture(IDXGISwapChain* chain) {
 Request r;{std::lock_guard guard(mutex);r=request;if(!r.token || completed==r.token){staged.Reset();stagedToken=0;return;}}
 if(r.token!=stagedToken){staged.Reset();stagedToken=r.token;frames=0;attempts=0;}
 if(++attempts>16){std::lock_guard guard(mutex);if(request.token==r.token)completed=r.token;staged.Reset();return;}
 ComPtr<ID3D11Device> device;if(FAILED(chain->GetDevice(IID_PPV_ARGS(&device))))return;
 ComPtr<ID3D11DeviceContext> context;device->GetImmediateContext(&context);
 if(!context)return;
 if(!staged) {
  ComPtr<ID3D11Texture2D> buffer;if(FAILED(chain->GetBuffer(0,IID_PPV_ARGS(&buffer))))return;
  D3D11_TEXTURE2D_DESC desc{};buffer->GetDesc(&desc);
  if(!Supported(desc.Format) || desc.SampleDesc.Count!=1 || desc.Width<32 || desc.Height<32) {
   std::lock_guard guard(mutex);if(request.token==r.token)completed=r.token;return;
  }
  height=std::clamp(static_cast<UINT>(r.height*desc.Height),32u,std::min(720u,desc.Height));
  width=std::min(static_cast<UINT>(height*.78f),desc.Width);width=std::max(16u,width);
  const UINT x=static_cast<UINT>(std::clamp(r.x*desc.Width-width*.5f,0.f,static_cast<float>(desc.Width-width)));
  const UINT y=static_cast<UINT>(std::clamp(r.y*desc.Height-height*.38f,0.f,static_cast<float>(desc.Height-height)));
  format=desc.Format;desc.Width=width;desc.Height=height;desc.MipLevels=1;desc.ArraySize=1;desc.BindFlags=0;desc.MiscFlags=0;desc.Usage=D3D11_USAGE_STAGING;desc.CPUAccessFlags=D3D11_CPU_ACCESS_READ;
  if(FAILED(device->CreateTexture2D(&desc,nullptr,&staged)))return;
  D3D11_BOX box{x,y,0,x+width,y+height,1};context->CopySubresourceRegion(staged.Get(),0,0,0,0,buffer.Get(),0,&box);return;
 }
 // Never block on the GPU. Retry on at most eight subsequent Present calls.
 D3D11_MAPPED_SUBRESOURCE map{};const auto hr=context->Map(staged.Get(),0,D3D11_MAP_READ,D3D11_MAP_FLAG_DO_NOT_WAIT,&map);
 if(hr==DXGI_ERROR_WAS_STILL_DRAWING && ++frames<8)return;
 if(FAILED(hr)){std::lock_guard guard(mutex);if(request.token==r.token)completed=r.token;staged.Reset();return;}
 // A bounded portrait only. No whole-screen files, actor clones, or camera mutation.
 const UINT outH=std::min(height,384u),outW=std::max(1u,width*outH/height);
 std::vector<unsigned char> pixels(outW*outH*4);
 for(UINT y=0;y<outH;++y)for(UINT x=0;x<outW;++x) {
  auto src=static_cast<const unsigned char*>(map.pData)+(y*height/outH)*map.RowPitch+(x*width/outW)*4;
  auto dst=pixels.data()+(y*outW+x)*4;
  if(format==DXGI_FORMAT_R10G10B10A2_UNORM) {
   std::uint32_t v;std::memcpy(&v,src,4);dst[2]=static_cast<unsigned char>((v&1023)*255/1023);dst[1]=static_cast<unsigned char>(((v>>10)&1023)*255/1023);dst[0]=static_cast<unsigned char>(((v>>20)&1023)*255/1023);
  } else if(format==DXGI_FORMAT_R8G8B8A8_UNORM || format==DXGI_FORMAT_R8G8B8A8_UNORM_SRGB) {dst[0]=src[2];dst[1]=src[1];dst[2]=src[0];}
  else {dst[0]=src[0];dst[1]=src[1];dst[2]=src[2];}
  dst[3]=255;
 }
 context->Unmap(staged.Get(),0);staged.Reset();auto encoded=Encode(pixels,outW,outH);
 std::lock_guard guard(mutex);if(request.token==r.token){result=std::move(encoded);completed=r.token;}
}
HRESULT STDMETHODCALLTYPE Present(IDXGISwapChain* chain,UINT interval,UINT flags) {
 if(chain==target.load()) {try{Capture(chain);}catch(...){Cancel();}}
 const auto original=previous.load();return original?original(chain,interval,flags):E_FAIL;
}
template<class T> auto RendererData() {
 if constexpr(requires{T::GetRendererDataSingleton();})return T::GetRendererDataSingleton();
 else if constexpr(requires{T::GetRendererData();})return T::GetRendererData();
 else return &T::GetSingleton()->data;
}
}
bool Install() {
 if(previous.load())return true;
 auto* renderer=RE::BSGraphics::Renderer::GetSingleton();if(!renderer)return false;
 auto* data=RendererData<RE::BSGraphics::Renderer>();if(!data || !data->renderWindows[0].swapChain)return false;
 auto* chain=reinterpret_cast<IDXGISwapChain*>(data->renderWindows[0].swapChain);
 auto table=*reinterpret_cast<void***>(chain);
 DWORD old{};if(!VirtualProtect(&table[8],sizeof(void*),PAGE_EXECUTE_READWRITE,&old))return false;
 target=chain;previous=reinterpret_cast<PresentFn>(table[8]);
 InterlockedExchangePointer(reinterpret_cast<PVOID volatile*>(&table[8]),reinterpret_cast<void*>(&Present));
 DWORD ignored{};VirtualProtect(&table[8],sizeof(void*),old,&ignored);
 SKSE::log::info("Portrait snapshot attached to existing Present chain");return true;
}
void Queue(Request r) {
 if(!std::isfinite(r.x)||!std::isfinite(r.y)||!std::isfinite(r.height))return;
 std::lock_guard guard(mutex);request=r;completed=0;result.clear();
}
void Cancel(){std::lock_guard guard(mutex);request={};result.clear();completed=0;}
std::string Read(std::uint64_t token){std::lock_guard guard(mutex);return completed==token?result:std::string{};}
}
