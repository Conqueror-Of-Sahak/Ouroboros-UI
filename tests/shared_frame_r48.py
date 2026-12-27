"""Exercise both game render owners and the actual C++ draw path without Skyrim."""
from pathlib import Path
from PIL import Image
import filecmp
import math
import struct
import sys
import zlib
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'native/GridInventory/src'
THEME = r"""
#pragma once
using ImTextureID = void*;
struct ImVec2 {float x,y;};
struct ImDrawList {
    struct {int Size;} IdxBuffer;
    void AddImage(ImTextureID, ImVec2, ImVec2);
};
namespace ImGui {ImDrawList* GetWindowDrawList();}
namespace FUI::Theme {
bool RasterAssetInfo(const char*, ImTextureID&, int&, int&);
void RasterWireFrame44(ImDrawList*,ImVec2,ImVec2,float);
}
"""
MAIN = r"""
#include "ui/OuroborosMenuWindow.h"
#include "ui/OuroborosTextureMetrics.h"
#include <cassert>
#include <cmath>
#include <string_view>
using namespace FUI;
enum class Art {Wide, Original, Missing};
namespace {
ImDrawList list; Art available; ImVec2 top,bottom; int draws,queries; bool kept;
bool near(float a,float b){return std::abs(a-b)<.002f;}
}
ImDrawList* ImGui::GetWindowDrawList(){return &list;}
bool Theme::RasterAssetInfo(const char* name,ImTextureID& tex,int& w,int& h){
    bool wide=std::string_view(name)=="r60/window-wide.png";
    assert(wide || std::string_view(name)=="r60/window.png");
    assert(++queries==(wide?1:2));
    if(available==Art::Missing || (available==Art::Wide)!=wide)return false;
    w=wide?3487:3032;h=1600;tex=&list;return true;
}
void ImDrawList::AddImage(ImTextureID texture,ImVec2 a,ImVec2 b){
    assert(this==&list && texture==&list && !kept);
    top=a;bottom=b;++draws;IdxBuffer.Size+=6;
}
void Theme::RasterWireFrame44(ImDrawList* d,ImVec2 a,ImVec2 b,float weight){
    assert(d==&list && available==Art::Missing && !kept && weight>0);
    top=a;bottom=b;++draws;d->IdxBuffer.Size+=24;
}
void OuroborosFogMorph::KeepSharedArtwork(ImDrawList* d,unsigned first){
    assert(d==&list && first==72 && draws==1 && !kept);
    assert(d->IdxBuffer.Size==(available==Art::Missing?96:78));kept=true;
}
int main(){
    for(auto screen:{OuroborosLayout::Point{1280,720},{1536,864},{1920,1080},{1280,1024},{3440,1440},{3840,2160}}){
        const auto l=OuroborosLayout::Fit(screen.x,screen.y,12);
        assert(near(l.outerFrame.w,l.shell.w*1.15f) && near(l.outerFrame.h,l.shell.h));
        assert(near(l.outerFrame.x+l.outerFrame.Right(),screen.x) && near(l.outerFrame.y,l.shell.y));
        assert(l.outerFrame.x>=0 && l.outerFrame.Right()<=screen.x && l.outerFrame.Bottom()<l.prompts.y);
        assert(l.outerFrame.x+68*l.scale<l.inventoryPanel.x && l.outerFrame.Right()-68*l.scale>l.stats.Right());
        assert(OuroborosTextureMetrics::UploadLimit("r60/window-wide.png",screen.x)>=l.outerFrame.w);
        for(auto source:{Art::Wide,Art::Original,Art::Missing}){
            available=source;list.IdxBuffer.Size=72;queries=draws=0;kept=false;
            OuroborosMenuWindow::DrawFrame(l);
            auto expected=source==Art::Original?l.shell:l.outerFrame;
            assert(kept && near(top.x,expected.x) && near(bottom.x,expected.Right()));
            assert(near(top.y,expected.y) && near(bottom.y,expected.Bottom()));
        }
    }
}
"""
def check_published_art():
    sys.path.insert(0,str(ROOT/'authoring'))
    from swf import Movie, read_matrix, read_rect
    ink = Path('SKSE/Plugins/GridInventory_ink/r60/window-wide.png')
    movie = Path('Interface/Ouroboros/journal_frame_r43.swf')
    base = ROOT/'runtime/10-Ouroboros-Inventory'
    theme = ROOT/'runtime/15-Ouroboros-Menu-Theme'
    crimson = ROOT/'installer/options/material-crimson'
    assert filecmp.cmp(theme/movie,ROOT/'installer/options/material-ultra-silver'/movie,shallow=False)
    assert not filecmp.cmp(theme/movie,crimson/movie,shallow=False)
    for png_root, swf_root in ((base,theme),(crimson,crimson)):
        with Image.open(png_root/ink) as image:
            assert image.mode=='RGBA' and image.size==(3487,1600)
            for x in (90,3380):assert image.getpixel((x,800))[3]==255
            assert image.getchannel('A').crop((300,180,3187,1410)).getbbox() is None
        swf=Movie.read(swf_root/movie)
        bounds=[-1848,26488,0,13280]
        assert read_rect(swf.header)[0]==bounds
        art=next(d for c,d in swf.tags if c==36)
        _,fmt,w,h=struct.unpack_from('<HBHH',art)
        assert (fmt,w,h)==(5,3477,1600)
        rgba=zlib.decompress(art[7:]) # Flash DefineBitsLossless2 stores premultiplied ARGB.
        assert len(rgba)==w*h*4 and rgba[(w*800+90)*4]==255 and rgba[(w*800+1700)*4]==0
        shape=next(d for c,d in swf.tags if c==32)
        shape_bounds,offset=read_rect(shape[2:])
        assert shape_bounds==bounds and shape[2+offset:6+offset]==bytes((1,0x41,1,0))
        (sx,r0,r1,sy,tx,ty),_=read_matrix(shape[6+offset:])
        assert (r0,r1,tx,ty)==(0,0,bounds[0],0)
        assert math.isclose(sx,sy*652/664,rel_tol=.0003)


if __name__ == '__main__':
    check_published_art()
    for owner in ('UIRoot.cpp', 'OuroborosMenuController.cpp'):
        src = (SRC / 'ui' / owner).read_text()
        assert src.count('ImGui::Begin(OuroborosMenuWindow::Name') == 1
        assert src.count('OuroborosMenuWindow::DrawFrame(') == 1
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        (folder / 'ui').mkdir()
        (folder / 'ui/Theme.h').write_text(THEME)
        (folder / 'frame.cpp').write_text(MAIN)
        binary = folder / 'frame'
        subprocess.run(['c++','-std=c++20','-I'+str(folder),'-I'+str(SRC),str(folder/'frame.cpp'),'-o',str(binary)],check=True)
        subprocess.run([str(binary)],check=True)
    print('Shared frame width, height, corner clearance, fallbacks and fog exclusions passed at six display sizes.')
