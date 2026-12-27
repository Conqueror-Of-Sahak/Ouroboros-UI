#include "ui/OuroborosFogMorphShader.h"
#include <d3dcompiler.h>
#include <wrl/client.h>
#include <cstdio>
#include <cstring>
#include <initializer_list>

int main() {
    using Microsoft::WRL::ComPtr;
    const auto shader=FUI::OuroborosFogMorph::ShaderSource;
    for(const bool vertex : {true,false}) {
        ComPtr<ID3DBlob> bytes,errors;
        const auto result=D3DCompile(shader,std::strlen(shader),"OuroborosJournalFog",nullptr,nullptr,
            vertex?"VSMain":"PSMain",vertex?"vs_5_0":"ps_5_0",D3DCOMPILE_ENABLE_STRICTNESS,0,&bytes,&errors);
        if(errors)std::fwrite(errors->GetBufferPointer(),1,errors->GetBufferSize(),stderr);
        if(FAILED(result))return 1;
    }
    std::puts("Journal fog vertex and pixel programs compiled.");
}
