"""Exercise the actual native texture region sampler independently of Skyrim."""
from pathlib import Path
import tempfile,subprocess

ROOT=Path(__file__).resolve().parents[1]
THEME=r"""
#pragma once
using ImTextureID=unsigned long long;
struct ImVec2{float x,y;};
struct ImDrawList{void AddImage(ImTextureID,ImVec2,ImVec2,ImVec2,ImVec2);};
namespace FUI::Theme{bool RasterAssetInfo(const char*,ImTextureID&,int&,int&);}
"""
MAIN=r"""
#include <cassert>
#include <cmath>
#include <string_view>
#include "ui/OuroborosBookCover.h"
#include "ui/OuroborosTextureMetrics.h"
using namespace FUI;
bool loaded=true;ImVec2 uv0,uv1;int draws;
bool Theme::RasterAssetInfo(const char* file,ImTextureID& t,int& w,int& h){
    assert(std::string_view(file)==OuroborosBookCover::Asset);t=11;w=3840;h=2160;return loaded;
}
void ImDrawList::AddImage(ImTextureID t,ImVec2,ImVec2,ImVec2 a,ImVec2 b){
    assert(t==11);++draws;uv0=a;uv1=b;
}
int main(){
    ImDrawList draw;
    for(auto d:{OuroborosLayout::Point{1280,720},{1920,1080},{2560,1440},{3440,1440},{1280,1024},{3840,2160}}){
        const auto l=OuroborosLayout::Fit(d.x,d.y,12);const auto s=l.shell;
        assert(OuroborosBookCover::Paint(&draw,s,s));const auto origin=uv0,far=uv1;
        assert(std::abs((far.x-origin.x)*3840/(s.w)-((far.y-origin.y)*2160/(s.h)))<.0001);
        const auto h=l.character.y-s.y;
        assert(OuroborosBookCover::Paint(&draw,s,{s.x,s.y,s.w,h}));
        assert(uv0.x==origin.x&&uv0.y==origin.y&&uv1.x==far.x);
        assert(std::abs(uv1.y-(origin.y+(far.y-origin.y)*h/s.h))<.0001);
    }
    assert(draws==12);loaded=false;assert(!OuroborosBookCover::Paint(&draw,{0,0,4,4},{0,0,2,2})&&draws==12);
    assert(OuroborosTextureMetrics::UploadLimit(OuroborosBookCover::Asset,3840)==3840);
}
"""
with tempfile.TemporaryDirectory() as tmp:
    base=Path(tmp);(base/'ui').mkdir();(base/'ui/Theme.h').write_text(THEME)
    (base/'test.cpp').write_text(MAIN);p=base/'test'
    subprocess.run(['c++','-std=c++20','-I'+tmp,'-I'+str(ROOT/'native/GridInventory/src'),str(base/'test.cpp'),'-o',str(p)],check=True)
    subprocess.run([p],check=True)
print('Native cover placement and map/header continuity passed at six display sizes; UHD upload preserved.')
