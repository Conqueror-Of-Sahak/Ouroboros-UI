"""Compile the production material reader and palette with typed API doubles."""
from pathlib import Path
import json,subprocess,tempfile
ROOT=Path(__file__).resolve().parents[1]

def block(source,start):
    at=source.index(start);begin=source.index('{',at);depth=0
    for i in range(begin,len(source)):
        depth+=(source[i]=='{')-(source[i]=='}')
        if depth==0:return source[at:i+1]
    raise AssertionError(start)

def main():
    cpp=(ROOT/'native/GridInventory/src/ui/Theme.cpp').read_text()
    header=(ROOT/'native/GridInventory/src/ui/Theme.h').read_text()
    with tempfile.TemporaryDirectory(prefix='ouroboros-material-r12-') as folder:
        temp=Path(folder)
        (temp/'Windows.h').write_text('''#pragma once
#include <cstring>
extern const char* configured; extern int reads;
inline unsigned long GetPrivateProfileStringA(const char* section,const char* key,const char* fallback,char* out,unsigned long size,const char* path){
 ++reads; const char* value=*configured?configured:fallback;
 if(std::strcmp(section,"Material")||std::strcmp(key,"Theme")||std::strcmp(path,".\\\\Data\\\\SKSE\\\\Plugins\\\\OuroborosCrimsonMaterial.ini"))return 0;
 std::strncpy(out,value,size-1);out[size-1]=0;return std::strlen(out);
}
''')
        code='''#include <cassert>
#include <cstring>
#include <iostream>
#include "ui/OuroborosMaterialSettings.h"
const char* configured="";int reads=0;
using ImU32=unsigned int;
struct ImVec4{float x,y,z,w;constexpr ImVec4(float a=0,float b=0,float c=0,float d=0):x(a),y(b),z(c),w(d){}};
namespace FUI::Theme {
'''+block(header,'struct Skin')+';\n'+block(cpp,'constexpr ImVec4 Rgba')+'''
int g_skin=1;void EnsureSkin(){}
Skin base{};const Skin& SkinAt(int){return base;}
'''+block(cpp,'bool UltraSilverMaterial()')+'\n'+block(cpp,'ImU32 MaterialAccent(')+'\n'+block(cpp,'const Skin& S()')+'''
}
bool same(ImVec4 a,ImVec4 b){return a.x==b.x&&a.y==b.y&&a.z==b.z&&a.w==b.w;}
int main(int argc,char** argv){configured=argc>1?argv[1]:"";using namespace FUI::Theme;
 const bool ultra=std::strcmp(configured,"ultra-silver")==0;
 base.name="Ouroboros Verdigris";base.acc=ImVec4(.31,.32,.33,.34);base.hi=ImVec4(.41,.42,.43,.44);
 base.winBg=ImVec4(.1,.2,.3,.86);base.goldNum=ImVec4(.8,.7,.4,1);base.rounding=1;base.titleSpacing=1;base.titleSize=24;
 base.cellGroove.w=.96;base.btnFace.w=.96;base.bagOpen.w=.52;
 for(int i=0;i<32;++i)assert(UltraSilverMaterial()==ultra);
 assert(reads==1);assert(MaterialAccent(123,456)==(ultra?456u:123u));
 const auto& s=S();assert(same(s.goldNum,base.goldNum));assert(s.name==base.name);
 assert(s.rounding==base.rounding&&s.titleSpacing==base.titleSpacing&&s.titleSize==base.titleSize);
 assert(s.winBg.w==base.winBg.w&&s.cellGroove.w==base.cellGroove.w&&s.btnFace.w==base.btnFace.w&&s.bagOpen.w==base.bagOpen.w);
 assert(same(s.ink,ImVec4(1,1,1,1))&&same(s.inkDim,ImVec4(1,1,1,1)));
 if(ultra){assert(s.acc.z>s.acc.x);assert(s.hi.z>s.hi.x);assert(!same(s.acc,base.acc));}
 else {assert(same(s.acc,base.acc));assert(same(s.hi,base.hi));assert(same(s.winBg,base.winBg));}
 std::cout<<"PASS "<<configured<<"\\n";
}
'''
        source=temp/'test.cpp';source.write_text(code);binary=temp/'test'
        subprocess.run(['g++','-std=c++20','-Wall','-Wextra','-Werror','-I'+str(temp),'-I'+str(ROOT/'native/GridInventory/src'),str(source),'-o',str(binary)],check=True)
        for edition in ['crimson','crimson-silver','ultra-silver','','unknown']:
            subprocess.run([str(binary),edition],check=True)
    print('PASS: production cached INI reader, Ultra palette, unchanged standard colours/geometry, white labels and semantic gold.')

if __name__=='__main__':main()
