#include "ui/OuroborosDragonScript.h"
#include "ui/OuroborosDragonFont.h"
#include "ui/Theme.h"
#include <d3d11.h>
#include <wincodec.h>
#include <wrl/client.h>
#include <zlib.h>
#include <atomic>
#include <cctype>
#include <mutex>
#include <thread>

namespace FUI::OuroborosDragonScript {
namespace {
using Microsoft::WRL::ComPtr;
std::once_flag started;
std::atomic<bool> ready{};
OuroborosDragonFont::Atlas atlas;
std::vector<std::uint8_t> rgba;
ComPtr<ID3D11ShaderResourceView> texture;
std::vector<std::uint8_t> Metal(unsigned& w,unsigned& h) {
    ComPtr<IWICImagingFactory> factory;ComPtr<IWICBitmapDecoder> decoder;
    ComPtr<IWICBitmapFrameDecode> frame;ComPtr<IWICFormatConverter> converter;
    if(FAILED(CoCreateInstance(CLSID_WICImagingFactory,nullptr,CLSCTX_INPROC_SERVER,IID_PPV_ARGS(&factory)))||
       FAILED(factory->CreateDecoderFromFilename(L"Data\\SKSE\\Plugins\\GridInventory_ink\\ouroboros_quest_metal_v035.png",nullptr,GENERIC_READ,WICDecodeMetadataCacheOnLoad,&decoder))||
       FAILED(decoder->GetFrame(0,&frame))||FAILED(frame->GetSize(&w,&h))||!w||!h||w>4096||h>4096||
       FAILED(factory->CreateFormatConverter(&converter))||FAILED(converter->Initialize(frame.Get(),GUID_WICPixelFormat32bppRGBA,WICBitmapDitherTypeNone,nullptr,0,WICBitmapPaletteTypeCustom)))return {};
    std::vector<std::uint8_t> pixels(w*h*4);
    if(FAILED(converter->CopyPixels(nullptr,w*4,UINT(pixels.size()),pixels.data())))return {};
    return pixels;
}
void Decode(std::vector<std::uint8_t> bytes) {
    const HRESULT com=CoInitializeEx(nullptr,COINIT_MULTITHREADED);
    try {
        if(bytes.size()<8)throw std::runtime_error("Font unavailable");
        const std::uint32_t size=bytes[4]|(std::uint32_t(bytes[5])<<8)|(std::uint32_t(bytes[6])<<16)|(std::uint32_t(bytes[7])<<24);
        if(size<8||size>32*1024*1024)throw std::runtime_error("Font size limit");
        if(bytes[0]=='C') {
            std::vector<std::uint8_t> expanded(size);std::copy_n(bytes.begin(),8,expanded.begin());expanded[0]='F';
            uLongf output=size-8;
            if(uncompress(expanded.data()+8,&output,bytes.data()+8,uLong(bytes.size()-8))!=Z_OK||output!=size-8)throw std::runtime_error("Font decompression failed");
            bytes=std::move(expanded);
        }
        atlas=OuroborosDragonFont::Rasterize(OuroborosDragonFont::Parse(bytes));
        unsigned w{},h{};auto metal=Metal(w,h);if(metal.empty())throw std::runtime_error("Quest emblem material missing");
        constexpr int side=OuroborosDragonFont::Atlas::Size;
        rgba.resize(atlas.alpha.size()*4);
        for(int y=0;y<side;++y)for(int x=0;x<side;++x) {
            const auto i=y*side+x;const auto alpha=atlas.alpha[i];const auto source=((y%h)*w+x%w)*4;
            // Lighting stays inside the exact font alpha, preserving every
            // original stroke and counter just like the quest-emblem reskin.
            const int above=y?atlas.alpha[i-side]:0,below=y+1<side?atlas.alpha[i+side]:0;
            const float bevel=1.f+(below-above)/255.f*.48f;
            for(int c=0;c<3;++c)rgba[i*4+c]=std::uint8_t(std::clamp(metal[source+c]*bevel,0.f,255.f));
            rgba[i*4+3]=alpha;
        }
        atlas.alpha.clear();atlas.alpha.shrink_to_fit();
        ready.store(true,std::memory_order_release);
        SKSE::log::info("[Ouroboros] Original Dragon_script loaded: {} glyphs; quest metal applied",atlas.tiles.size());
    } catch(const std::exception& error) {SKSE::log::warn("[Ouroboros] Original dragon script unavailable: {}",error.what());}
    if(SUCCEEDED(com))CoUninitialize();
}
}
void Preload() {
    std::call_once(started,[] {
        // RUN-ME extracts this unchanged font tag from Skyrim - Interface.bsa.
        // A loose UI font replacement cannot silently replace the dragon glyphs.
        RE::BSResourceNiBinaryStream source("Interface\\Ouroboros\\dragon_script.swf");
        if(!source.good()){SKSE::log::warn("[Ouroboros] Original dragon_script.swf unavailable; run font preparation");return;}
        std::vector<std::uint8_t> bytes;bytes.reserve(2*1024*1024);std::uint8_t byte{};
        while(bytes.size()<32*1024*1024&&source.get(byte))bytes.push_back(byte);
        std::thread([data=std::move(bytes)]()mutable{Decode(std::move(data));}).detach();
    });
}
bool Draw(ImDrawList* draw,OuroborosLayout::Rect r,const char* originalWord,bool unlocked) {
    if(!draw||!originalWord||!ready.load(std::memory_order_acquire))return false;
    if(!texture) {
        auto* data=RE::BSGraphics::Renderer::GetRendererDataSingleton();if(!data)return false;
        auto* device=reinterpret_cast<ID3D11Device*>(data->forwarder);if(!device)return false;
        D3D11_TEXTURE2D_DESC description{};description.Width=description.Height=OuroborosDragonFont::Atlas::Size;
        description.MipLevels=description.ArraySize=description.SampleDesc.Count=1;
        description.Format=DXGI_FORMAT_R8G8B8A8_UNORM;description.Usage=D3D11_USAGE_IMMUTABLE;description.BindFlags=D3D11_BIND_SHADER_RESOURCE;
        D3D11_SUBRESOURCE_DATA initial{rgba.data(),description.Width*4,0};ComPtr<ID3D11Texture2D> image;
        if(FAILED(device->CreateTexture2D(&description,&initial,&image))||FAILED(device->CreateShaderResourceView(image.Get(),nullptr,&texture)))return false;
        rgba.clear();rgba.shrink_to_fit();
    }
    std::string word(originalWord);float width=8;
    for(auto& letter:word){letter=char(std::toupper(static_cast<unsigned char>(letter)));const auto it=atlas.tiles.find(static_cast<unsigned char>(letter));if(it==atlas.tiles.end())return false;width+=it->second.advance;}
    const float scale=(std::min)(r.w/(std::max)(1.f,width),r.h/128.f);float x=r.x+(r.w-width*scale)*.5f+4*scale;
    const auto tint=unlocked?IM_COL32_WHITE:IM_COL32(150,150,150,140);
    for(const auto letter:word) {
        const auto& tile=atlas.tiles.at(static_cast<unsigned char>(letter));
        const float left=x+tile.left*scale;
        draw->AddImage(reinterpret_cast<ImTextureID>(texture.Get()),{left,r.y},{left+128*scale,r.y+128*scale},
            {tile.x0/2048.f,tile.y0/2048.f},{tile.x1/2048.f,tile.y1/2048.f},tint);x+=tile.advance*scale;
    }
    return true;
}
}
