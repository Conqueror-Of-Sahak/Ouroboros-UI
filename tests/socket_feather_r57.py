"""Compile and exercise the native ImGui vertex path shared by paper panels and sockets."""
from pathlib import Path
import subprocess
import tempfile

root=Path(__file__).resolve().parents[1]
src=root/'native/GridInventory/src/ui'
source=(src/'Theme.cpp').read_text()
start=source.index('    void FeatheredImage(')
function=source[start:source.index('    bool MaterialPanel(',start)]
stub=r'''
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <vector>
using ImTextureID=unsigned;using ImU32=unsigned;using ImDrawIdx=unsigned short;
constexpr int IM_COL32_A_SHIFT=24;
struct ImVec2{float x,y;ImVec2(float x,float y):x(x),y(y){}};
struct ImDrawList{struct V{ImVec2 xy,uv;ImU32 c;};std::vector<V> vertices;std::vector<ImDrawIdx> indices;unsigned _VtxCurrentIdx=10;int texture=0;
 void PushTexture(ImTextureID n){texture=int(n);}void PopTexture(){texture=0;}
 void PrimReserve(int idx,int v){assert(idx==54&&v==16);}
 void PrimWriteIdx(ImDrawIdx i){indices.push_back(i);}
 void PrimWriteVtx(ImVec2 xy,ImVec2 uv,ImU32 c){vertices.push_back({xy,uv,c});++_VtxCurrentIdx;}
};
'''
test=r'''
int main(){
 for(float scale:{.625f,1.f,1.66667f,2.5f}){
  ImDrawList dl;float w=72*scale,h=94*scale,fade=7*scale;ImVec2 lo(14*scale,100*scale),hi(lo.x+w,lo.y+h);
  for(auto colour:{0xFFFFFFu,0xAD9C88u}){
   dl=ImDrawList{};FeatheredImage(&dl,7,lo,hi,{.1f,.05f},{.9f,.95f},fade,colour);
   assert(dl.indices.size()==54&&dl.vertices.size()==16&&dl.texture==0);
   for(auto i:dl.indices)assert(i>=10&&i<26);
   for(int y=0;y<4;y++)for(int x=0;x<4;x++){
    auto v=dl.vertices[y*4+x];bool inside=x>0&&x<3&&y>0&&y<3;
    assert((v.c>>24)==(inside?255:0));assert((v.c&0xFFFFFF)==colour);
    assert(std::abs(v.uv.x-(.1f+.8f*(v.xy.x-lo.x)/w))<.0001f);
    assert(std::abs(v.uv.y-(.05f+.9f*(v.xy.y-lo.y)/h))<.0001f);
   }
  }
 }
}
'''
with tempfile.TemporaryDirectory() as temp:
    out=Path(temp);(out/'test.cpp').write_text(stub+function+test)
    subprocess.run(['c++','-std=c++20',str(out/'test.cpp'),'-o',str(out/'test')],check=True)
    subprocess.run([str(out/'test')],check=True)
print('Production feather mesh passed UV, topology, opacity, tint and bounds checks at four UI scales.')
