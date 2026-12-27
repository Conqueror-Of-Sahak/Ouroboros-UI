"""Exercise the shipping saved-placement and texture-drawing functions without a Skyrim process.
The fixture supplies the game state and texture metadata. Packing, UVs, scale and hit testing
come from the production source. Requires a C++20 compiler and Pillow.
"""
from pathlib import Path
import argparse,subprocess,tempfile,json,hashlib,math
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'native/GridInventory/src'
REGIONS=json.loads((ROOT/'authoring/material-source/r45/regions.json').read_text())
INK=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
def check_art():
    for name,info in REGIONS.items():
        p=INK/info['file'];im=Image.open(p)
        assert im.mode=='RGBA' and list(im.size)==info['size'] and hashlib.sha256(p.read_bytes()).hexdigest()==info['sha256'],name
        alpha=im.getchannel('A');lo,hi=alpha.getextrema();assert lo==0 and hi>=230,name
        if name.startswith('menu_'):
            ink=alpha.point(lambda x:255 if x>=32 else 0).getbbox();assert ink
            assert sum(v for v in alpha.histogram()[32:])/(im.width*im.height)>.2,name
            small=im.copy();small.thumbnail((32,32),Image.Resampling.LANCZOS)
            assert sum(v for v in small.getchannel('A').histogram()[75:])>215,name
        if name in ('hero_top','hero_bottom'):
            assert alpha.getpixel((im.width//2,im.height//2))==0
    return len(REGIONS)
def extract(p,start,end):
    s=p.read_text();a=s.index(start);return s[a:s.index(end,a)]
def main(cxx):
    grid=extract(SRC/'ui/Grid.cpp','        int PlaceItems(','        // ---- shared grid renderer')
    art=extract(SRC/'ui/OuroborosRaster.cpp','namespace {\nstruct DesignTexture45','bool RasterWireIcon44(')
    meta=''.join('{"'+e['file']+'",{'+str(e['size'][0])+','+str(e['size'][1])+'}},' for e in REGIONS.values())
    fixture=r'''
#include "ui/OuroborosProfile.h"
#include "ui/OuroborosLayout.h"
#include "game/OuroborosAccessoryRules.h"
#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <map>
#include <set>
#include <string>
#include <vector>
#include <iostream>
using namespace FUI;
struct Mask{int w,h;std::vector<std::vector<bool>> rows;};
struct Item{int key,col,row;Mask mask,def;int rot=0;bool fixed=false,overflow=false;};
Mask Box(int w,int h){return {w,h,std::vector<std::vector<bool>>(h,std::vector<bool>(w,true))};}
Mask MaskOf(Mask m,int turn=0){return turn?Box(m.h,m.w):m;}
bool CanRotate(const Mask& m){return m.w!=m.h;}
namespace Theme{bool IsOuroborosLayout(){return true;}}
int g_cwBonusCells=0;std::set<int> g_prevKeys;
''' +grid+r'''
struct ImVec2 {float x,y;ImVec2(float a=0,float b=0):x(a),y(b){}};
using ImU32=unsigned;using ImTextureID=int;
constexpr ImU32 IM_COL32_WHITE=0xffffffff;
const std::map<std::string,std::pair<int,int>> sizes={META};
std::vector<std::pair<int,int>> textures{{0,0}};
bool RasterAssetInfo(const char* file,ImTextureID& id,int& w,int& h){
    const auto it=sizes.find(file);if(it==sizes.end())return false;
    auto [a,b]=it->second;w=a;h=b;id=int(textures.size());textures.push_back({a,b});return true;
}
struct ImDrawList{
    struct Quad{ImVec2 lo,hi;};std::vector<Quad> draws;
    void AddImage(ImTextureID tex,ImVec2 lo,ImVec2 hi,ImVec2 uv0,ImVec2 uv1,ImU32){
        auto [w,h]=textures.at(tex);
        assert(uv0.x==0 && uv0.y==0 && uv1.x==1 && uv1.y>0 && uv1.y<=1.001);
        assert(hi.x>lo.x && hi.y>lo.y);
        assert(std::abs((hi.x-lo.x)/w-(hi.y-lo.y)/(h*uv1.y))<.001f);
        draws.push_back({lo,hi});
    }
};
namespace OuroborosInventoryArt { void ContactRect(ImDrawList*,ImTextureID,ImVec2,ImVec2,float){} }
float Scale(){return 1.f;}
'''.replace('META',meta)+art+r'''
int main(){
 using namespace OuroborosProfile;
 std::vector<Item> items;
 for(int n=0;n<48;n++){auto m=Box(1,1);items.push_back({n,n%15,n/15,m,m});}
 auto m=Box(2,3);items.push_back({77,14,1,m,m});items.push_back({78,0,0,m,m});
 m=Box(1,1);items.push_back({79,11,0,m,m});items.push_back({80,8,17,m,m});
 std::vector<Item*> all;for(auto& i:items)all.push_back(&i);g_prevKeys={0,5,10};
 assert(PlaceItems(all,Columns,VisibleRows,64,0,VisibleRows,true)==VisibleRows);
 std::set<int> occupied;
 for(const auto& i:items){
    assert(!i.overflow && i.col>=0 && i.row>=0 && i.col+i.mask.w<=Columns);
    for(int y=0;y<i.mask.h;++y)for(int x=0;x<i.mask.w;++x){
        assert(Owned(i.col+x,i.row+y,0));assert(occupied.insert((i.row+y)*Columns+i.col+x).second);
    }
 }
 assert(items[5].col==5&&items[5].row==0);
 auto first=items;g_prevKeys.clear();for(const auto& i:items)g_prevKeys.insert(i.key);
 PlaceItems(all,Columns,VisibleRows,64,0,VisibleRows,true);
 for(size_t i=0;i<items.size();++i)assert(items[i].col==first[i].col&&items[i].row==first[i].row);
 items.clear();all.clear();g_prevKeys.clear();m=Box(1,1);
 for(int i=0;i<TotalCells+1;i++)items.push_back({i,-1,-1,m,m});
 for(auto& i:items)all.push_back(&i);g_cwBonusCells=LockedCells;
 assert(PlaceItems(all,Columns,VisibleRows,64,0,VisibleRows,true)==VisibleRows+1);
 assert(items[TotalCells-1].row==21 && items[TotalCells-1].col==11 && items.back().row==22);
 assert(!items.back().overflow);
 using namespace OuroborosAccessoryRules;
 assert(Classify("Armoured Shoulder Mantle",nullptr,1u<<16)==Kind::Shoulder);
 assert(Classify("Capuche","TravelCloakDark",0)==Kind::Cape);
 assert(Classify("Other",nullptr,1u<<16)==Kind::Cape);
 assert(Classify(nullptr,nullptr,0)==Kind::Misc);
 for(auto display:{OuroborosLayout::Point{1280,720},{1920,1080},{2560,1440},{3440,1440},{3840,2160},{1280,1024}}){
    const auto l=OuroborosLayout::Fit(display.x,display.y,12);const auto r=l.character;
    ImDrawList dl;RasterCharacterArch45(&dl,{r.x,r.y},{r.Right(),r.Bottom()});assert(dl.draws.size()>=6);
    for(auto q:dl.draws){assert(q.lo.x>=r.x-.01 && q.lo.y>=r.y-.01 && q.hi.x<=r.Right()+.01 && q.hi.y<=r.Bottom()+.01);}
    assert(std::abs(dl.draws.front().lo.y-r.y)<.01 && std::abs(dl.draws[1].hi.y-r.Bottom())<.01);
    for(int h:{70,84,94,110}){
        ImDrawList column;RasterColumn45(&column,{105*l.scale,3*l.scale},{113*l.scale,(3+h)*l.scale});
        assert(column.draws.size()>=4);
    }
    for(const auto& f:sizes)if(f.first.find("menu_")!=std::string::npos){
        const auto tab=l.navEmblem;ImDrawList dl2;
        assert(RasterDesignIcon45(&dl2,f.first.c_str(),{tab.x,tab.y},{tab.Right(),tab.Bottom()},IM_COL32_WHITE));
        assert(dl2.draws.size()==1);auto q=dl2.draws.front();assert(q.lo.x>=tab.x-.01 && q.hi.x<=tab.Right()+.01);
    }
 }
 std::cout<<"Saved placements, collisions, stable reopen, full-board overflow, accessory matching and aspect-correct draw commands passed.\n";
}
'''
    with tempfile.TemporaryDirectory() as d:
        p=Path(d)/'production-fixture.cpp';p.write_text(fixture);out=Path(d)/'verify'
        subprocess.run([cxx,'-std=c++20','-O1','-I'+str(SRC),str(p),'-o',str(out)],check=True)
        subprocess.run([str(out)],check=True)
    print(f'{check_art()} production RGBA textures and seven small-scale silhouettes passed.')
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--cxx',default='c++');main(parser.parse_args().cxx)
