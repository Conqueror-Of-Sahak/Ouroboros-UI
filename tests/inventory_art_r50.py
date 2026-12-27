"""Verify installed art, production ImGui emission, settings, and movie scope.
The recording adapter represents external platform APIs. Paint, tiling, UVs,
lighting, editor and live settings all come from the shipping translation unit.
"""
import argparse,hashlib,json,subprocess,sys,tempfile,zipfile
from pathlib import Path
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'native/GridInventory/src'
INK=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink'
sys.path.insert(0,str(ROOT/'authoring'))
from build_ironbound_r50 import CLASSES
from build_portal_r49 import lookup,THEMES
from swf import Movie

def inspect_art():
    folder=ROOT/'authoring/material-source/r50'
    rows=json.loads((folder/'catalog.json').read_text());assert len({r['key'] for r in rows})==len(rows)==53
    assert len(json.loads((folder/'prompts.json').read_text()))==5
    files={f for r in rows for f in r['files'].values() if f}
    archived={'r50/'+p.name for p in (INK/'r50').glob('*.png')};assert {f for f in files if f.startswith('r50/')}<=archived
    files=archived
    for rel in files:
        p=INK/rel; images=[np.array(Image.open(a).convert('RGBA')) for a in [p,p.parent/'soft'/p.name,p.parent/'deep'/p.name]]
        base,soft,deep=images;assert base.shape==soft.shape==deep.shape
        empty=base[:,:,3]==0
        s=soft[:,:,3].astype('int16');d=deep[:,:,3].astype('int16')
        assert np.all(s>=base[:,:,3]) and np.all(d>=s),rel
        assert np.count_nonzero(s[empty])>10 and np.count_nonzero(d[empty]>s[empty])>10,rel
        assert np.count_nonzero((base[:,:,3]>90)&(soft[:,:,:3]!=base[:,:,:3]).any(axis=2))>0 or 'original-rule' in rel,rel
        if any(x in p.stem for x in ['rim','character','arch','socket']):
            cy,cx=np.array(empty.shape)//2
            assert all(a[cy,cx,3]==0 for a in images),rel
        if p.stem in ('original-rim','original-character'):
            for mode in ['soft','deep']:
                only=np.array(Image.open(p.parent/mode/(p.stem+'-shadow.png')))
                assert only[:,:,3].max()>0 and only[cy,cx,3]==0
    current=(INK.parent/'GridInventory_fonts/CAROLING.TTF').read_bytes()
    assert current==(ROOT/'authoring/fonts/Ouroboros-Ironbound-Regular.ttf').read_bytes()==(INK.parent/'GridInventory_fonts/OUROBOROS_READABLE.TTF').read_bytes()
    print(len(files),'clean PNGs and both depth passes: contact outside each silhouette, increasing strength, untouched open centers; identical Ironbound TTF',hashlib.sha256(current).hexdigest()[:16])

IMGUI=r"""
#pragma once
#include <cassert>
#include <cstdint>
#include <string>
#include <vector>
struct ImVec2 {float x=0,y=0;};
using ImTextureID=std::uint64_t;using ImU32=std::uint32_t;
#define IM_COL32(r,g,b,a) (ImU32(r)|(ImU32(g)<<8)|(ImU32(b)<<16)|(ImU32(a)<<24))
struct ImDrawList {
 struct Stroke {ImTextureID id;ImVec2 p,uv0,uv1;ImU32 tint;};
 std::vector<Stroke> quads,images;
 void AddImage(ImTextureID t,ImVec2 a,ImVec2,ImVec2 u={0,0},ImVec2 v={1,1}){images.push_back({t,a,u,v,0});}
 void AddImageQuad(ImTextureID t,ImVec2 p,ImVec2,ImVec2,ImVec2,ImVec2 u,ImVec2,ImVec2 v,ImVec2,ImU32 c){quads.push_back({t,p,u,v,c});}
 void AddRectFilled(ImVec2,ImVec2,ImU32){}
};
namespace ImGui{
 inline std::string click;inline int nextLight=-1;inline ImDrawList canvas;
 inline bool BeginCombo(const char*,const char*){return false;}inline void EndCombo(){}
 inline bool Selectable(const char*,bool){return false;}inline void Text(const char*,const char*){}
 inline void SameLine(float,float){}inline void PushID(int){}inline void BeginGroup(){}inline void Dummy(ImVec2){}
 inline ImVec2 GetCursorScreenPos(){return {};}inline ImDrawList* GetWindowDrawList(){return &canvas;}
 inline bool Button(const char* label,ImVec2={}){if(click==label){click.clear();return true;}return false;}
 inline void EndGroup(){}inline void PopID(){}inline void TextUnformatted(const char*){}
 inline bool Combo(const char*,int* selected,const char* const*,int){if(nextLight<0)return false;*selected=nextLight;nextLight=-1;return true;}
}
"""
WINDOWS=r"""
#pragma once
#include <map>
#include <string>
#include <cstring>
using DWORD=unsigned;
inline std::map<std::string,std::string> settings,legacy;inline std::string light="Soft";inline bool writable=true;
inline DWORD GetPrivateProfileSectionA(const char* sec,char* dst,DWORD size,const char*){
 DWORD n=0;for(auto& [key,value]:(std::string(sec)=="Artwork52"?settings:legacy)){auto line=key+"="+value;if(n+line.size()+2>size)break;
 std::memcpy(dst+n,line.c_str(),line.size()+1);n+=line.size()+1;}dst[n]=0;return n;
}
inline DWORD GetPrivateProfileStringA(const char*,const char*,const char*,char* dst,DWORD size,const char*){std::strncpy(dst,light.c_str(),size-1);return light.size();}
inline bool WritePrivateProfileSectionA(const char*,const char* rows,const char*){if(!writable)return false;settings.clear();for(const char* t=rows;*t;t+=strlen(t)+1){std::string s(t);auto p=s.find('=');settings[s.substr(0,p)]=s.substr(p+1);}return true;}
inline bool WritePrivateProfileStringA(const char* sec,const char* key,const char* val,const char*){if(!writable)return false;if(std::string(sec)=="Artwork52")settings[key]=val;else light=val;return true;}
"""
THEME=r"""
#pragma once
#include <imgui.h>
namespace FUI::Theme{
 inline std::vector<std::string> requests;inline std::string missing;
 inline bool RasterAssetInfo(const char* path,ImTextureID& t,int& w,int& h){
 requests.push_back(path);if(!missing.empty()&&requests.back().find(missing)!=std::string::npos)return false;t=7;w=h=256;return true;
 }
}
"""
MAIN=r"""
#include <cassert>
#include <cmath>
#include <Windows.h>
#include "ui/OuroborosInventoryArt.h"
#include "ui/Theme.h"
using namespace FUI;
int main(){
 using namespace OuroborosInventoryArt;using P=Place;
 Profile p;const auto defaults=p.pick;
 p.Apply("  HEALTH.ICON = Nordic  ");assert(p.pick[0]==Style::Nordic);p.Apply("health.frame=unknown");
 for(std::size_t i=1;i<p.pick.size();++i)assert(p.pick[i]==defaults[i]);
 assert(Equipment("necklace")==P::EquipNecklace&&Equipment("unknown")==P::Count);
 ImDrawList dl;ImVec2 a{3,9},b{55,65};assert(Lighting()==Light::Soft);
 assert(Paint(P::HealthIcon,&dl,a,b)&&Theme::requests.back()=="r52/soft/ref-health-icon.png");
 ImGui::click="Nordic";Editor(1);assert(settings.at("health.icon")=="Nordic");
 assert(Paint(P::HealthIcon,&dl,a,b)&&Theme::requests.back()=="r50/soft/nordic-health.png");
 assert(Paint(P::HealthFrame,&dl,a,b)&&Theme::requests.back()=="r52/soft/ref-health-frame.png");
 writable=false;ImGui::click="Original";Editor(1);assert(settings.at("health.icon")=="Nordic");writable=true;
 ImGui::nextLight=2;Editor(1);assert(Lighting()==Light::Deep&&light=="Deep");
 assert(Paint(P::HealthIcon,&dl,a,b)&&Theme::requests.back()=="r50/deep/nordic-health.png");
 Theme::missing="/deep/";assert(Paint(P::HealthIcon,&dl,a,b)&&Theme::requests.back()=="r50/nordic-health.png");Theme::missing.clear();
 const ImVec2 quad[]={{8,1},{16,9},{7,18},{-1,10}};
 ContactQuad(&dl,8,quad,2,{.25f,.5f},{.5f,.75f});
 assert(dl.quads.size()==4&&std::abs(dl.quads[0].p.y-2.3f)<.001f&&dl.quads[0].uv0.x==.25f&&dl.quads[0].uv1.y==.75f);
 assert((dl.quads.back().tint>>24)==82);auto n=dl.images.size();
 assert(!Paint(P::CharacterFrame,&dl,a,b)&&Theme::requests.back()=="r50/deep/original-character-shadow.png");assert(dl.images.size()==n+1);
 n=dl.images.size();assert(Paint(P::GridFrame,&dl,a,b)&&dl.images.size()>n+8);
 light="Off";settings["health.icon"]="orIGinal";ImGui::click="Reload saved choices";Editor(1);
 assert(Lighting()==Light::Off&&UsingOriginal(P::HealthIcon));const auto sz=dl.quads.size();
 ContactRect(&dl,8,a,b,1);assert(dl.quads.size()==sz);n=dl.images.size();
 assert(!Paint(P::CharacterFrame,&dl,a,b)&&dl.images.size()==n);assert(Paint(P::HealthIcon,&dl,a,b)&&Theme::requests.back()=="r50/original-health.png");
 ImGui::click="Reference stats";Editor(1);assert(UsingReference(P::HealthIcon)&&UsingOriginal(P::CharacterFrame));
 light="soft";ImGui::click="Reload saved choices";Editor(1);ContactRect(&dl,8,a,b,1);
 assert(dl.quads.size()==sz+4&&(dl.quads.back().tint>>24)==55);
}
"""
def native():
    with tempfile.TemporaryDirectory() as temp:
        d=Path(temp);(d/'ui').mkdir()
        for name,data in [('imgui.h',IMGUI),('Windows.h',WINDOWS),('ui/Theme.h',THEME),('test.cpp',MAIN)]:
            (d/name).write_text(data)
        exe=d/'test';subprocess.run(['c++','-std=c++20','-I',str(d),'-I',str(SRC),str(d/'test.cpp'),str(SRC/'ui/OuroborosInventoryArt.cpp'),'-o',str(exe)],check=True)
        subprocess.run([str(exe)],check=True)
    print('Production renderer, editor, INI reload, failed writes, clean fallback, atlas UVs, original surround, nine-slicing and all three lighting modes passed.')

def scope(archive):
    with zipfile.ZipFile(archive) as z,tempfile.TemporaryDirectory() as temp:
        for folder in THEMES:
            p=folder/'Interface/Ouroboros/ouroboros_theme.swf';before=Path(temp)/'old.swf'
            before.write_bytes(z.read(ROOT.name+'/'+p.relative_to(ROOT).as_posix()))
            old=Movie.read(before);new=Movie.read(p);assert len(old.tags)==len(new.tags)
            mapping=lookup(old);changed=set()
            for (tag,data),(newtag,after) in zip(old.tags,new.tags):
                assert tag==newtag
                if data!=after:assert tag==59 and data[:2]==after[:2];changed.add(mapping[int.from_bytes(data[:2],'little')])
            assert changed==CLASSES,(folder,changed)
            for f in ['water_caustics_r37.swf','light_loading_r39.swf','journal_panel.swf']+(['portal_intro_r49.swf','portal_title_r49.swf'] if folder==THEMES[0] else []):
                file=p.parent/f;assert file.read_bytes()==z.read(ROOT.name+'/'+file.relative_to(ROOT).as_posix())
        for f in ['ouroboros_norse_book_cover_r49.png','ouroboros_tab_inventory_v061.png','ouroboros_player_ouroboros_r47.png']:
            p=INK/f;assert p.read_bytes()==z.read(ROOT.name+'/'+p.relative_to(ROOT).as_posix())
    print('Three shipped movies: only the three targeted AS2 classes changed; intro, cover, original sword, ouroboros and caustic movies match R49 byte-for-byte.')

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--r49',type=Path);args=parser.parse_args()
    inspect_art();native()
    if args.r49:scope(args.r49)
