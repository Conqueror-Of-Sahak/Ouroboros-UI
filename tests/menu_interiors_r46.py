"""Check the shipping movie bitmaps and execute the new AVM1 route.
Use a real C++ compiler with a recording renderer for the new native helpers.
"""
from pathlib import Path
import hashlib,json,os,struct,subprocess,sys,tempfile,zlib
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'authoring'))
from build_menu_art_r46 import INK,THEMES,MOVIES,ATLAS,MASTER,IDS,magic_atlas,pause_master,focus_master,packed_image
from pause_selection_loader_r46 import actions,selector_program
from swf import Movie
def program(code):
    def run(asset,journal):
        ip=0;stack=[];scope={'journal':journal};regs={2:scope,5:asset,12:asset+'_r43'};called=0
        while ip<len(code):
            _,ip,op,p=next(actions(code,ip))
            if op==0x96:
                while p:
                    typ=p[0];p=p[1:]
                    if typ==0:value,p=p.split(b'\0',1);stack.append(value.decode())
                    elif typ==4:stack.append(regs[p[0]]);p=p[1:]
                    elif typ==7:stack.append(int.from_bytes(p[:4],'little'));p=p[4:]
                    else:raise AssertionError(typ)
            elif op==0x49:stack.append(stack.pop()==stack.pop())
            elif op==0x12:stack.append(not stack.pop())
            elif op==0x9d:
                if stack.pop():ip+=int.from_bytes(p,'little',signed=True)
            elif op==0x52:
                method=stack.pop();owner=stack.pop();assert stack.pop()==0 and owner is scope and method=='journal'
                called+=1;stack.append(owner[method])
            elif op==0x87:regs[p[0]]=stack[-1]
            elif op==0x17:stack.pop()
            else:raise AssertionError(op)
        assert ip==len(code) and not stack
        return regs[12],called
    return run
def movies():
    atlas=Image.open(INK/ATLAS).convert('RGBA')
    assert atlas.size==(768,768) and atlas.tobytes()==magic_atlas().tobytes()
    for i in range(9):
        u,v=(i%3)*256,(i//3)*256;raw=atlas.crop((u,v,u+256,v+256))
        for size in (26,49):
            a=np.array(raw.resize((size,size),Image.Resampling.LANCZOS))[:,:,3];assert (a>120).sum()>=size*size*.07
    masters=[pause_master(),focus_master()]
    for im,name in zip(masters,[MASTER,'ouroboros_pause_focus_r46.png']):
        assert im.tobytes()==Image.open(INK/name).convert('RGBA').tobytes()
    expected=[zlib.decompress(packed_image(im)) for im in masters];block=selector_program()
    for theme in THEMES:
        folder=theme/'Interface/Ouroboros'
        for name in (*MOVIES,'pause_selection_r46.swf'):
            movie=Movie.read(folder/name);bitmaps=[d for c,d in movie.tags if c==36]
            assert len(bitmaps)==1 and zlib.decompress(bitmaps[0][7:])==expected[int(name=='pause_selection_r46.swf')]
            assert sum(c==59 for c,_ in movie.tags)>0
        choice=Movie.read(folder/'pause_selection_r46.swf');generic=Movie.read(folder/'selection_plate_r43.swf')
        assert [(c,d) for c,d in choice.tags if c!=36]==[(c,d) for c,d in generic.tags if c!=36]
        movie=Movie.read(folder/'ouroboros_theme.swf');classes=[d[2:] for c,d in movie.tags if c==59 and block in d]
        assert len(classes)==1 and classes[0].count(block)==1
        outer=list(actions(classes[0]));split=classes[0].index(block);func=next((a,b,p) for a,b,o,p in outer if o==0x8e and a<split<b)
        start=func[1]-int.from_bytes(func[2][-2:],'little');inner=list(actions(classes[0],start,func[1]))
        for stream in (outer,inner):
            boundaries={a for a,b,o,p in stream}|{stream[-1][1]}
            for _,end,o,p in stream:
                if o in (0x99,0x9d):assert end+int.from_bytes(p,'little',signed=True) in boundaries
        run=program(classes[0][split:split+len(block)])
        assert run('selection_plate',True)==('pause_selection_r46',1)
        assert run('selection_plate',False)==('selection_plate_r43',1)
        for asset in ['journal_frame','scroll_track','dialogue_selection','engraved_inventory']:
            assert run(asset,True)==(asset+'_r43',0)
    print('9 school/utility cells at 26 and 49px; lossless artwork in 12 SWFs; three compiled AVM1 routes, branch boundaries and selection owners passed.')
def compile_native():
    ui=ROOT/'native/GridInventory/src/ui';source=(ui/'OuroborosPages.cpp').read_text()
    render=source[source.index('        void MagicIcon('):source.index('        void InnerTabs(')]
    facts=source[source.index('            const char* titles[]={"SCHOOL"'):source.index('            const Rect facts{detail.x+16*s')]
    # Run the shipped helper and detail-building code against a recording interface.
    harness=r'''
#include "OuroborosMagicCategories.h"
#include <algorithm>
#include <cassert>
#include <cmath>
#include <cfloat>
#include <cstdio>
#include <cstring>
#include <string>
#include <vector>
namespace OuroborosMagicCategories=FUI::OuroborosMagicCategories;
struct ImVec2{float x,y;};struct Rect{float x,y,w,h; float Right(){return x+w;} float Bottom(){return y+h;}};
using ImTextureID=unsigned long long;constexpr unsigned kSilver=1;bool texture=true;bool hovered=true;int fallback=0;
struct Font{ImVec2 CalcTextSizeA(float px,float max,float,const char* s,const char* end=nullptr,const char** remaining=nullptr){
 const char* p=s;float w=0;while(*p&&(!end||p<end)&&w+px*.5f<=max){++p;while((*p&0xc0)==0x80)++p;w+=px*.5f;}if(remaining)*remaining=p;return {w,px};}};
struct UIRoot{static Font* ReferenceFont(){static Font f;return &f;}};
struct Theme{static float Scale(){return 1.f;}static float SnapAbs(float x){return std::round(x);}static bool RasterAssetInfo(const char*,ImTextureID&i,int&w,int&h){i=1;w=h=768;return texture;}};
namespace ImGui{bool IsMouseHoveringRect(ImVec2,ImVec2){return hovered;}std::string tooltip;void SetTooltip(const char*,const char*s){tooltip=s;}}
struct ImDrawList{ImVec2 uv0{},uv1{};std::string label;void AddImage(ImTextureID,ImVec2,ImVec2,ImVec2 a,ImVec2 b){uv0=a;uv1=b;}void PushClipRect(ImVec2,ImVec2,bool){}void PopClipRect(){}void AddText(Font*,float,ImVec2,unsigned,const char*s){label=s;}};
namespace OuroborosInventoryArt{void ContactRect(ImDrawList*,ImTextureID,ImVec2,ImVec2,float,ImVec2,ImVec2){}}
enum class SpellGroup{all,alteration};int SpellGlyphIndex(SpellGroup){return 0;}void DrawGlyph(ImDrawList*,int,ImVec2,ImVec2,unsigned){++fallback;}
namespace RE{struct MagicSystem{enum class SpellType{kSpell,kPower,kLesserPower};enum class CastingType{kCast,kConcentration};};
enum class ActorValue{kShoutRecoveryMult};struct PlayerCharacter{static PlayerCharacter* GetSingleton(){static PlayerCharacter p;return &p;}float GetActorValue(ActorValue){return .5f;}};
struct TESForm{struct RecordFlags{static constexpr int kUnlocked=4;};};}
struct Word{int flag;int GetFormFlags(){return flag;}};struct Variation{Word* word;float recoveryTime;};struct Shout{Variation variations[3];};
struct Spell{RE::MagicSystem::SpellType type;RE::MagicSystem::CastingType casting;auto GetSpellType(){return type;}auto GetCastingType(){return casting;}float CalculateMagickaCost(RE::PlayerCharacter*){return 37;}};
struct Entry{Spell*spell;Shout*shout;SpellGroup group;};const char* SpellGroupName(SpellGroup){return "ALTERATION";}bool UsesVoiceSlot(Spell*s){return s->type!=RE::MagicSystem::SpellType::kSpell;}const char* RankName(Spell*){return "Adept";}
''' + render + '\nstd::vector<std::string> facts(Entry e){char text[128];\n'+facts+'\nreturn {titles[0],values[0],titles[1],values[1],titles[2],values[2]};}\n' + r'''
int main(){ImDrawList draw;
 for(int i=0;i<9;++i){MagicIcon(&draw,i,{50,50},26);assert(std::abs(draw.uv0.x-(i%3)/3.f)<.0001f&&std::abs(draw.uv0.y-(i/3)/3.f)<.0001f);}
 texture=false;MagicIcon(&draw,7,{50,50},49);assert(fallback==1);
 assert(OuroborosMagicCategories::ArtForSchool(3)==0&&OuroborosMagicCategories::ArtForSchool(1)==1&&OuroborosMagicCategories::ArtForSchool(0)==8);
 MagicTitle(&draw,{0,0,490,50},"Telekinesis",1);assert(draw.label=="Telekinesis"&&ImGui::tooltip.empty());
 std::string longname="Luminous Éclat of the Midnight Firmament";MagicTitle(&draw,{0,0,95,45},longname,1);assert(draw.label.ends_with("…")&&ImGui::tooltip==longname);
 using S=RE::MagicSystem::SpellType;using C=RE::MagicSystem::CastingType;
 Spell spell{S::kSpell,C::kConcentration};Entry e{&spell,nullptr,SpellGroup::alteration};auto a=facts(e);assert(a[3]=="Adept"&&a[5]=="37 / s");
 spell.type=S::kLesserPower;spell.casting=C::kCast;a=facts(e);assert(a[1]=="Lesser Power"&&a[3]=="Voice"&&a[5]=="37");
 Word w{4},v{0};Shout shout{{{&w,20},{&v,30},{nullptr,40}}};e={nullptr,&shout,SpellGroup::all};a=facts(e);assert(a[1]=="Shout"&&a[3]=="1 / 2"&&a[5]=="10 / 15 s");
 shout=Shout{};a=facts(e);assert(a[3]=="0 / 0"&&a[5]=="—");
}'''
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'r46.cpp';path.write_text(harness)
        exe=Path(tmp)/'r46';subprocess.run([os.environ.get('CXX','c++'),'-std=c++20','-I',str(ui),str(path),'-o',str(exe)],check=True)
        subprocess.run([str(exe)],check=True)
    print('C++ production UVs, texture fallback, UTF-8 titles, concentration cost, lesser powers and partial/empty shout records passed.')
if __name__=='__main__':movies();compile_native()
