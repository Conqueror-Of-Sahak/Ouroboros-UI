"""Compile the production perk-vitals loader and renderer with a draw recorder."""
from pathlib import Path
import hashlib
import json
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
path=ROOT/'native/GridInventory/src/ui/OuroborosPerkViewR66.inl'
source=path.read_text()


def block(text,needle):
    start=text.index(needle);end=text.index('{',start)+1;depth=1
    while depth:
        depth+=(text[end]=='{')-(text[end]=='}');end+=1
    return text[start:end]


world=(ROOT/'native/GridInventory/src/ui/OuroborosConceptWorld62.h').read_text()
mapping='\n'.join([next(line for line in world.splitlines() if line.startswith('inline constexpr float K=')),
                    block(world,'inline constexpr Rect Reference('),block(world,'inline Rect Screen(')])
helpers='\n'.join(block(source,name) for name in ('const IconCache::Icon* R66HudFrame(', 'void R66Vitals('))
fixture=r'''
#include "ui/OuroborosLayout.h"
#include "ui/OuroborosTextureMetrics.h"
#include <cassert>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <iostream>
#include <string>
#include <vector>
using ImU32=std::uint32_t;using ImTextureID=void*;
#define IM_COL32(R,G,B,A) (ImU32(R)|(ImU32(G)<<8)|(ImU32(B)<<16)|(ImU32(A)<<24))
struct ImVec2{float x,y;};
struct Image{ImTextureID texture;ImVec2 lo,hi,uv0,uv1;};
struct Box{ImVec2 lo,hi;};
struct ImDrawList {
    std::vector<Image> images;std::vector<Box> fills,borders;std::vector<std::string> labels;
    void AddImage(ImTextureID texture,ImVec2 lo,ImVec2 hi,ImVec2 uv0,ImVec2 uv1){images.push_back({texture,lo,hi,uv0,uv1});}
    void AddRectFilled(ImVec2 lo,ImVec2 hi,ImU32,float){fills.push_back({lo,hi});}
    void AddRect(ImVec2 lo,ImVec2 hi,ImU32,float,int,float){borders.push_back({lo,hi});}
};
namespace ImGui {struct IO{ImVec2 DisplaySize{1920,1080};}io;IO& GetIO(){return io;}}
namespace RE {
enum class ActorValue{kHealth,kMagicka,kStamina};
struct PlayerCharacter {
    std::array<float,3> current{50,20,100},maximum{100,100,100};
    float GetActorValue(ActorValue key){return current[static_cast<int>(key)];}
    float GetBaseActorValue(ActorValue key){return maximum[static_cast<int>(key)];}
};
}
namespace FUI::IconCache {
struct Icon{void* srv{};int w{},h{};};
int width=1695,height=928,loads=0,token;bool available=true;
void LoadPngTexture(const char* path,Icon& image,bool option,void* other,int limit) {
    assert(std::string(path)=="Data\\SKSE\\Plugins\\GridInventory_ink\\r79\\perk-vitals-frame.png");
    assert(!option && other==nullptr && limit==0);++loads;
    image={available?&token:nullptr,width,height};
}
}
namespace FUI::OuroborosConceptWorld62 {
using Rect=OuroborosLayout::Rect;using Layout=OuroborosLayout::Layout;
'''+mapping+r'''
}
namespace FUI::VitalsFixture {
using Rect=OuroborosLayout::Rect;
constexpr ImU32 kSilver=IM_COL32(220,220,220,255);
void FitLabel(ImDrawList* draw,Rect,const char* value,float,ImU32){draw->labels.emplace_back(value);}
'''+helpers+r'''
}
bool near(float a,float b){return std::abs(a-b)<.002f;}
int main(int argc,char** argv){
    using namespace FUI;
    assert(argc==4);IconCache::width=std::atoi(argv[1]);IconCache::height=std::atoi(argv[2]);IconCache::available=std::atoi(argv[3]);
    const bool has=IconCache::available&&IconCache::width>0&&IconCache::height>0;
    constexpr std::array<std::array<float,2>,7> viewports{{
        {1280,720},{1920,1080},{2560,1440},{3840,2160},{3440,1440},{1600,1200},{1024,768}}};
    constexpr const char* names[]={"HEALTH","MAGICKA","STAMINA"};
    constexpr float sourceY[]={182,352,502};
    int cases=0;
    for(const auto& viewport:viewports)for(float current:{-10.f,0.f,50.f,100.f,150.f}) {
        ImGui::io.DisplaySize={viewport[0],viewport[1]};
        const auto layout=OuroborosLayout::FitInventory(viewport[0],viewport[1],17);
        const float scale=OuroborosLayout::kConceptToReference*layout.scale;
        RE::PlayerCharacter player;player.current[0]=current;
        ImDrawList draw;VitalsFixture::R66Vitals(&draw,&player,layout,scale);
        assert(draw.fills.size()==3 && draw.labels.size()==6);
        assert(draw.images.size()==(has?3u:0u) && draw.borders.size()==(has?0u:3u));
        for(int i=0;i<3;++i) {
            assert(draw.labels[2*i]==names[i]);
            char number[48];std::snprintf(number,sizeof(number),"%.0f / %.0f",std::max(0.f,player.current[i]),player.maximum[i]);
            assert(draw.labels[2*i+1]==number);
            const auto slot=OuroborosConceptWorld62::Screen(layout,{293.f+i*363.f,792.f,346.f,87.f});
            const OuroborosLayout::Rect bar{slot.x+12*scale,slot.y+31*scale,slot.w-24*scale,25*scale};
            const float fraction=std::clamp(player.current[i]/player.maximum[i],0.f,1.f);
            const auto& fill=draw.fills[i];
            assert(near(fill.hi.x-fill.lo.x,(bar.w-4*scale)*fraction));
            assert(fill.lo.x>=bar.x && fill.hi.x<=bar.Right() && fill.lo.y>=bar.y && fill.hi.y<=bar.Bottom());
            if(has){
                const auto& image=draw.images[i];assert(image.texture==&IconCache::token);
                assert(near(image.lo.x,bar.x)&&near(image.lo.y,bar.y)&&near(image.hi.x,bar.Right())&&near(image.hi.y,bar.Bottom()));
                assert(near(image.uv0.x,470.f/2048.f)&&near(image.uv1.x,1630.f/2048.f));
                assert(near(image.uv0.y,sourceY[i]/1122.f)&&near(image.uv1.y,(sourceY[i]+123)/1122.f));
                assert(image.lo.x>=0&&image.lo.y>=0&&image.hi.x<=viewport[0]&&image.hi.y<=viewport[1]);
            }
        }
        ++cases;
    }
    assert(cases==35 && IconCache::loads==1);
    std::cout<<"Perk vitals passed: "<<IconCache::width<<'x'<<IconCache::height
             <<", available="<<IconCache::available<<", 35 viewport/value cases, 3 live fills and 6 labels per case.\n";
}
'''
cases=[(1695,928,1),(847,464,1),(0,928,1),(1695,928,0)]
outputs=[]
with tempfile.TemporaryDirectory(prefix='ouroboros-vitals-r79-') as temporary:
    temporary=Path(temporary);cpp=temporary/'vitals.cpp';binary=temporary/'vitals'
    cpp.write_text(fixture)
    subprocess.run(['g++','-std=c++23','-O2','-UNDEBUG','-I'+str(ROOT/'native/GridInventory/src'),str(cpp),'-o',str(binary)],check=True)
    for dimensions in cases:
        result=subprocess.run([str(binary),*map(str,dimensions)],capture_output=True,text=True,check=True)
        outputs.append(result.stdout.strip());print(result.stdout,end='')
report={'revision':'R79','passed':True,'cases':140,'textureCases':cases,
        'helpersCompiled':['R66HudFrame','R66Vitals'],'source':path.relative_to(ROOT).as_posix(),
        'sourceSha256':hashlib.sha256(source.encode()).hexdigest(),
        'liveFillsAndLabelsPreserved':True,'normalizedUVsPreserved':True,'fallbackPreserved':True,
        'gpuRendered':False,'windowsPluginsCompiled':False,'skyrimTested':False,'outputs':outputs}
(ROOT/'docs/qa-r79/perk-vitals-check.json').write_text(json.dumps(report,indent=2)+'\n')
