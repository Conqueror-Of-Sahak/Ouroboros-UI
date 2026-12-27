"""Compile shipping tooltip Prepare/Ground/Text/Paint with recorded draw commands.

This exercises production C++ and the approved gem-frame UV geometry.
It does not launch Skyrim, a browser, or a GPU renderer.
"""
from pathlib import Path
import hashlib
import json
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'native/GridInventory/src/ui/OuroborosItemTooltip.cpp'
REFERENCE = ROOT / 'native/GridInventory/src/ui/OuroborosGemTooltipFrames79.h'
source = SOURCE.read_text()


def function(signature):
    start = source.index(signature)
    end = source.index('{', start) + 1
    depth = 1
    while depth:
        depth += (source[end] == '{') - (source[end] == '}')
        end += 1
    return source[start:end]


signatures = ['ImU32 Ink(', 'struct Prepared', 'Prepared Prepare(',
              'float OrnamentScale(', 'void Ground(', 'void Text(', 'void Paint(']
production = '\n'.join(function(s) + (';' if s == 'struct Prepared' else '')
                       for s in signatures if s in source)

imgui = r'''
#pragma once
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <string>
#include <vector>
using ImU32=std::uint32_t;using ImTextureID=void*;
#define IM_COL32(R,G,B,A) ((ImU32(R))|(ImU32(G)<<8)|(ImU32(B)<<16)|(ImU32(A)<<24))
#define IM_COL32_WHITE 0xffffffffu
struct ImVec2{float x{},y{};};
struct ImVec4{float x{},y{},z{},w{};};
struct ImFont{
 ImVec2 CalcTextSizeA(float size,float,float,const char* text,const char* end=nullptr){
  if(!end)end=text+std::strlen(text);float width=0;
  for(const char* p=text;p<end;){const auto c=static_cast<unsigned char>(*p);width+=(c==' '?0.3f:0.53f)*size;
   const int n=c<0x80?1:(c&0xe0)==0xc0?2:(c&0xf0)==0xe0?3:(c&0xf8)==0xf0?4:1;p+=std::min(n,int(end-p));}
  return {width,size};
 }
};
struct ImDrawList{
 using Rect=FUI::OuroborosTooltipLayout::Rect;
 struct Image{ImTextureID texture;std::array<ImVec2,4>points,uv;ImU32 tint;};
 struct Quad{std::array<ImVec2,4>points;ImU32 colour;};
 struct Text{std::string value;float size;ImVec2 at;Rect clip;};
 std::vector<Image>images;std::vector<Quad>quads;std::vector<Rect>rects,clips;std::vector<Text>texts;
 void AddImageQuad(ImTextureID t,ImVec2 a,ImVec2 b,ImVec2 c,ImVec2 d,ImVec2 u,ImVec2 v,ImVec2 w,ImVec2 x,ImU32 tint=0xffffffffu){images.push_back({t,{a,b,c,d},{u,v,w,x},tint});}
 void AddImage(ImTextureID t,ImVec2 a,ImVec2 b,ImVec2 u,ImVec2 v,ImU32 tint=0xffffffffu){AddImageQuad(t,a,{b.x,a.y},b,{a.x,b.y},u,{v.x,u.y},v,{u.x,v.y},tint);}
 void AddQuadFilled(ImVec2 a,ImVec2 b,ImVec2 c,ImVec2 d,ImU32 colour){quads.push_back({{a,b,c,d},colour});}
 void AddRectFilled(ImVec2 a,ImVec2 b,ImU32,float=0,int=0){rects.push_back({a.x,a.y,b.x-a.x,b.y-a.y});}
 void AddLine(ImVec2,ImVec2,ImU32,float=1){}
 void PushClipRect(ImVec2 a,ImVec2 b,bool intersect){
  if(intersect&&!clips.empty()){const auto r=clips.back();a.x=std::max(a.x,r.x);a.y=std::max(a.y,r.y);b.x=std::min(b.x,r.Right());b.y=std::min(b.y,r.Bottom());}
  clips.push_back({a.x,a.y,std::max(0.f,b.x-a.x),std::max(0.f,b.y-a.y)});
 }
 void PopClipRect(){assert(!clips.empty());clips.pop_back();}
 void AddText(ImFont*,float size,ImVec2 at,ImU32,const char* value,const char* end=nullptr,float=0){
  assert(!clips.empty());if(!end)end=value+std::strlen(value);texts.push_back({std::string(value,end),size,at,clips.back()});
 }
};
'''

fixture = r'''
#include "ui/OuroborosItemTooltip.h"
#include "ui/OuroborosTooltipArt.h"
#include "ui/OuroborosTooltipContent79.h"
#include "ui/OuroborosTooltipStyle79.h"
#include "ui/OuroborosGemTooltipFrames79.h"
#include "ui/OuroborosLootFrames.h"
#include <cfloat>
#include <cctype>
#include <iomanip>
#include <iostream>
#include <string_view>
namespace FUI{
namespace Theme{
 bool missingFrame=false,invalidDimensions=false;
 std::string lastAsset;
 ImTextureID frame=reinterpret_cast<void*>(2);
 bool RasterAssetInfo(const char* path,ImTextureID& texture,int& width,int& height){
  lastAsset=path;
  const std::string_view asset(path);
  assert((asset=="r79/tooltips-gem/common.png"||asset=="r79/tooltips-gem/uncommon.png"||asset=="r79/tooltips-gem/rare.png"||asset=="r79/tooltips-gem/gold.png")&&"Only the approved gem-frame assets may paint active tooltip chrome");
  texture=frame;width=invalidDimensions?0:1448;height=invalidDimensions?0:1086;return !missingFrame;
 }
}
namespace OuroborosTooltipModel{bool missing=false;unsigned calls=0;
 bool Draw(ImDrawList*,unsigned slot,OuroborosTooltipLayout::Rect r){++calls;assert(slot<2&&r.w>0&&r.h>0);return !missing;}
 const char* Status(unsigned){return "Preview unavailable";}}
namespace OuroborosItemTooltip{namespace L=OuroborosTooltipLayout;bool details=false;
''' + production + r'''
}
}
using namespace FUI;
namespace T=FUI::OuroborosItemTooltip;
namespace L=FUI::OuroborosTooltipLayout;
static bool Near(float a,float b,float tolerance=.05f){return std::abs(a-b)<=tolerance;}
static bool Inside(L::Rect a,L::Rect b){return a.x>=b.x-.05f&&a.y>=b.y-.05f&&a.Right()<=b.Right()+.05f&&a.Bottom()<=b.Bottom()+.05f;}
static std::string Letters(std::string_view text){std::string out;for(unsigned char c:text)if(c!=' '&&c!='\n'&&c!='\r'&&c!='\t')out+=char(std::toupper(c));return out;}
static std::string Flatten(const L::TextBlock& block){std::string out;for(const auto& r:block.runs)out+=Letters(r.text);return out;}
static L::Row Row(std::string value,L::RowRole role=L::RowRole::Body,std::string number={}){return {{{std::move(value),0xffffffffu,0}},0,false,role,std::move(number)};}
static bool Contains(const std::array<ImVec2,4>& q,ImVec2 p){
 float area=0;for(unsigned i=0;i<4;++i){const auto a=q[i],b=q[(i+1)%4];area+=a.x*b.y-b.x*a.y;}if(std::abs(area)<1e-10f)return false;
 bool negative=false,positive=false;
 for(unsigned i=0;i<4;++i){const auto a=q[i],b=q[(i+1)%4];const float cross=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);negative|=cross<-.000000001f;positive|=cross>.000000001f;}
 return !(negative&&positive);
}
static void Check(T::Prepared p,const T::Document& doc,float scale,float scroll,bool full){
 L::Move(p.card,80*scale,50*scale);
 ImDrawList draw;ImFont font;OuroborosTooltipModel::calls=0;
 T::Paint(&draw,p,0,scroll,&font,15*scale,scale);
 assert(draw.clips.empty());const auto& card=p.card;
 const bool frame=!Theme::missingFrame&&!Theme::invalidDimensions;
 assert(frame?!draw.images.empty():draw.images.empty());
 for(const auto& image:draw.images){
  assert(image.texture==Theme::frame&&image.tint==0xffffffffu);
  for(unsigned i=0;i<4;++i){const auto p=image.points[i],uv=image.uv[i];assert(std::isfinite(p.x)&&std::isfinite(p.y)&&std::isfinite(uv.x)&&std::isfinite(uv.y));
   assert(p.x>=card.outer.x-.05f&&p.x<=card.outer.Right()+.05f&&p.y>=card.outer.y-.05f&&p.y<=card.outer.Bottom()+.05f);
   assert(uv.x>=-.001f&&uv.x<=1.001f&&uv.y>=-.001f&&uv.y<=1.001f);
  }

 }
 for(const auto& text:draw.texts){assert(text.size>=12.f&&Inside(text.clip,card.body));}
 assert(!draw.texts.empty()&&p.body.rules.size()==1);
 for(const auto& r:draw.rects)assert(Inside(r,card.outer));
 assert(OuroborosTooltipModel::calls==unsigned(full&&bool(doc.model)));
}
'''

main = r'''
int main(){
 ImFont font;unsigned cases=0;
 const std::string title="Engraved Sword of the Northern Mountain Guardian";
 std::string lore;for(unsigned i=0;i<80;++i)lore+="Restores stamina and preserves the complete enchanted item description. ";
 for(float scale:{.6f,1.f,1.5f})for(unsigned tier=0;tier<5;++tier)for(bool full:{false,true})for(bool lengthy:{false,true}){
  T::details=full;std::vector<L::Row>rows{Row(lengthy?title:"Steel Sword",L::RowRole::Title),Row(tier?"Rare":"Common",L::RowRole::Rarity),Row("Body Armor",L::RowRole::Category),Row("Damage 74",L::RowRole::Body,"74"),Row("Weight 10",L::RowRole::Weight,"10"),Row("Valeur 12345",L::RowRole::Value,"12345"),Row("Equipped by Aela",L::RowRole::Context)};
  if(lengthy){rows.push_back({{},0,true});rows.push_back(Row(lore,L::RowRole::Effect));rows.push_back({{},0,true});rows.push_back(Row("Last visible sentence.",L::RowRole::Effect));}
  rows.push_back(Row("Slots 6",L::RowRole::Metadata));
  T::Document doc;doc.rows=&rows;doc.tier=tier;doc.model.form=0x1234;doc.enchantmentPoints=3;
  auto p=T::Prepare(doc,310*scale,540*scale,scale,&font,17*scale,21*scale);
  assert(p.card.outer.w<=310*scale+.01f&&p.card.outer.h<540*scale&&p.bodySize>=12&&p.titleSize>=14.4f);
  assert(p.context=="Equipped by Aela"&&p.body.rules.size()==1);
  const auto words=Flatten(p.body);
  assert((words.find("BODYARMOR")!=std::string::npos)==full);assert(words.find("EQUIPPEDBYAELA")==std::string::npos);
  assert(words.find("VALEUR12,345")!=std::string::npos);
  assert((words.find("SLOTS6")!=std::string::npos)==full);
  assert(words.find(Letters(lengthy?title:"Steel Sword"))!=std::string::npos);
  if(!tier)assert((words.find("COMMON")!=std::string::npos)==full);
  if(lengthy){assert(p.card.maxScroll>500*scale&&words.find(Letters(lore))!=std::string::npos);}
  else assert(p.card.maxScroll<.001f);
  assert((p.card.model.h>0)==full);
  for(const auto& r:p.body.runs)assert(r.x>=0&&r.x+r.w<=p.card.body.w+.05f&&r.fontSize>=12);
  float titleBottom=0,identityBottom=0;for(const auto& r:p.body.runs){
   if(Near(r.fontSize,p.titleSize))titleBottom=std::max(titleBottom,r.y+r.fontSize);
   if(r.text=="Rare"||r.text=="Common"||r.text=="Body"||r.text=="Armor"){assert(r.y>p.body.rules[0]);identityBottom=std::max(identityBottom,r.y+r.fontSize);}
  }
  assert(p.body.rules[0]>titleBottom);
  if(full){const float modelTop=p.card.model.y-p.card.body.y,modelBottom=modelTop+p.card.model.h;assert(modelTop>=std::max(titleBottom,identityBottom));for(const auto& r:p.body.runs)if(r.text=="Weight"||r.text=="Damage"||r.text=="Valeur")assert(r.y>=modelBottom);}
  for(unsigned missing=0;missing<3;++missing){
   Theme::missingFrame=missing==1;Theme::invalidDimensions=missing==2;OuroborosTooltipModel::missing=missing%2;
   Check(p,doc,scale,0,full);++cases;
   if(p.card.maxScroll>.5f){Check(p,doc,scale,p.card.maxScroll,full);++cases;}
  }
 }
 // Reference example: centered uppercase title and a stable numeric column.
 T::details=false;std::vector<L::Row>rows{Row("Steel Sword",L::RowRole::Title),Row("Common",L::RowRole::Rarity),Row("Weapon",L::RowRole::Category),Row("Damage 74",L::RowRole::Body,"74"),Row("Weight 10",L::RowRole::Weight,"10"),Row("Value 125",L::RowRole::Value,"125")};
 T::Document doc;doc.rows=&rows;auto p=T::Prepare(doc,310,540,1,&font,15,18);
 std::vector<L::PlacedRun> values;float minX=1e9f,maxX=-1,y=-1;
 for(const auto& r:p.body.runs){
  if(r.text=="STEEL"||r.text=="SWORD"){minX=std::min(minX,r.x);maxX=std::max(maxX,r.x+r.w);if(y<0)y=r.y;else assert(Near(y,r.y));}
  if(r.text=="74"||r.text=="10"||r.text=="125")values.push_back(r);
  assert(r.text!="Steel"&&r.text!="Sword"&&r.text!="Common"&&r.text!="Weapon");
 }
 assert(maxX>minX&&Near((minX+maxX)*.5f,p.card.body.w*.5f,.5f));assert(values.size()==3);
 for(const auto& r:values)assert(Near(r.x+r.w,p.card.body.w,.5f));
 // Short content shrinks; empty and valueless fields do not make new rows.
 std::vector<L::Row>brief{Row("Ruby",L::RowRole::Title)};T::Document shortDoc;shortDoc.rows=&brief;auto small=T::Prepare(shortDoc,310,540,1,&font,15,18);
 auto noisy=brief;for(auto row:{Row("",L::RowRole::Rarity),Row(" ",L::RowRole::Category),Row("Weight",L::RowRole::Weight),Row("Weight —",L::RowRole::Weight),Row("Value N/A",L::RowRole::Value),Row(" ",L::RowRole::Effect)})noisy.push_back(row);shortDoc.rows=&noisy;auto empty=T::Prepare(shortDoc,310,540,1,&font,15,18);
 assert(Near(small.card.outer.w,empty.card.outer.w)&&Near(small.card.outer.h,empty.card.outer.h)&&small.body.runs.size()==empty.body.runs.size());
 std::vector<L::Row>longRows{Row(title,L::RowRole::Title),Row(lore,L::RowRole::Effect)};shortDoc.rows=&longRows;auto large=T::Prepare(shortDoc,310,540,1,&font,15,18);assert(small.card.outer.w<large.card.outer.w&&small.card.outer.h<large.card.outer.h);assert(small.titleSize==large.titleSize&&small.bodySize==large.bodySize&&large.card.maxScroll>0);
 std::vector<L::Row>noTitle{Row(" ",L::RowRole::Title),Row("Rare",L::RowRole::Rarity),Row("Weight 0",L::RowRole::Weight,"0")};shortDoc.rows=&noTitle;shortDoc.tier=2;auto untitled=T::Prepare(shortDoc,310,540,1,&font,15,18);assert(untitled.body.rules.empty()&&Flatten(untitled.body).find("WEIGHT0")!=std::string::npos);
 std::cout<<cases<<" actual tooltip Prepare/Ground/Text/Paint cases: approved gem frames, bounded UVs, centered title with one divider before identity, aligned values, conditional metadata, shrinking short cards, empty/valueless-field suppression, fixed-size wrapped scroll text, details model ordering and missing-texture handling passed.\n";
}
'''


def check():
    if not REFERENCE.exists():
        raise SystemExit('OuroborosGemTooltipFrames79.h is pending; no native tooltip check was run.')
    with tempfile.TemporaryDirectory(prefix='ouroboros-tooltip-native-') as temporary:
        directory = Path(temporary)
        cpp, binary = directory / 'fixture.cpp', directory / 'check'
        (directory / 'imgui.h').write_text(imgui)
        cpp.write_text(fixture + main)
        subprocess.run(['g++', '-std=c++23', '-O2', '-UNDEBUG', '-Werror=return-type', '-I'+str(directory),
                        '-I'+str(ROOT/'native/GridInventory/src'), str(cpp), '-o', str(binary)], check=True)
        checked = subprocess.run([str(binary)], capture_output=True, text=True)
        if checked.returncode:
            print(checked.stderr, end='')
            checked.check_returncode()
        print(checked.stdout, end='')
    paths = [SOURCE, REFERENCE, ROOT/'native/GridInventory/src/ui/OuroborosTooltipContent79.h',
             ROOT/'native/GridInventory/src/ui/OuroborosTooltipLayout.h', ROOT/'native/GridInventory/src/ui/OuroborosTooltipStyle79.h']
    report = {'passed': True,
              'scope': 'Compiled actual Prepare, Ground, Text and Paint against production gem-frame geometry and live content headers with draw recorders',
              'sources': {str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest() for p in paths},
              'output': checked.stdout.strip(), 'gameTested': False, 'gpuRendered': False}
    destination = ROOT/'docs/qa-r79-gem-tooltip'
    destination.mkdir(parents=True, exist_ok=True)
    (destination/'tooltip-native-contract.json').write_text(json.dumps(report, indent=2)+'\n')


if __name__ == '__main__':
    check()
