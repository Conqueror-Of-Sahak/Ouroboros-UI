#include "game/OuroborosGenericGear.h"
#include "ui/OuroborosLootFrames.h"
#include <cassert>
#include <cmath>
#include <iostream>
#include <sstream>
#include <set>
#include <tuple>

using namespace FUI::OuroborosLootFrames;
using namespace FUI::OuroborosGenericGear;
namespace {
std::string le(unsigned n,int bytes=4){
    std::string s;while(bytes--){s.push_back(static_cast<char>(n&255));n>>=8;}return s;
}
std::string field(std::string name,std::string data){return name+le(data.size(),2)+data;}
std::string rec(std::string kind,std::string data,unsigned id=0,unsigned flags=0){
    return kind+le(data.size())+le(flags)+le(id)+std::string(8,0)+data;
}
std::string group(std::string type,std::string children){
    return "GRUP"+le(children.size()+24)+type+std::string(12,0)+children;
}
void Records(){
    const auto header=rec("TES4",field("MAST","Skyrim.esm"));
    auto groupContents=rec("WEAP",field("EDID","SteelSword"),0x01000070);
    groupContents+=rec("WEAP",field("EDID","EnchSteelSwordAbsorbM02")+field("EITM",le(7)),0x01000080);
    groupContents+=rec("WEAP",field("EDID","DLC2EnchSwordFrost03")+field("CNAM",le(0x65))+field("EITM",le(9)),0x01000090);
    groupContents+=rec("WEAP",field("EDID","EnchStorySword02")+field("VMAD","script")+field("EITM",le(1)),0x01000091);
    groupContents+=rec("WEAP",field("EDID","NamedQuestBlade")+field("EITM",le(4)),0x01000092);
    groupContents+=rec("WEAP",field("EDID","IgnoredMasterOverride"),0x80);
    groupContents+=rec("WEAP",field("EDID","Deleted"),0x01000088,0x20);
    const auto bytes=header+group("NPC_",std::string(20,'X'))+group("WEAP",groupContents);
    auto plain=[](auto const& input){return input;};
    std::istringstream stream(bytes);auto records=Read(stream,"Dragonborn.esm",plain);
    assert(records.size()==5);MaterialIndex index(records);
    const auto first=index.Counterpart(records[1],std::string(GenericStem(records[1])));
    assert(first.master=="Dragonborn.esm" && first.local==0x70);
    const auto second=index.Counterpart(records[2],std::string(GenericStem(records[2])));
    assert(second.master=="Skyrim.esm" && second.local==0x65);
    assert(GenericStem(records[0]).empty()&&GenericStem(records[3]).empty()&&GenericStem(records[4]).empty());
    bool rejected=false;try{std::istringstream cut(bytes.substr(0,bytes.size()-1));Read(cut,"X",plain);}catch(const std::runtime_error&){rejected=true;}assert(rejected);
}
void Frames(){
    assert(Band(0)==0 && Band(4)==4 && Band(5)==4 && Band(7)==4);
    std::set<unsigned> inks,bindings;for(auto t:tiers)inks.insert(t.face);
    for(unsigned i=1;i<=5;++i)bindings.insert(schools[i].face);
    assert(inks.size()==5 && bindings.size()==5);
    for(unsigned mask=1;mask<512;++mask)for(unsigned tier=0;tier<5;++tier)for(bool active:{false,true}){
        constexpr float cw=27.5f,ch=34.f;
        const auto owns=[&](int x,int y){return x>=0&&x<3&&y>=0&&y<3&&(mask&(1u<<(3*y+x)));};
        struct Clip{float left,top,right,bottom;};
        std::vector<Clip> clips;
        FootprintRects(3,3,cw,ch,owns,[&](float x,float y,float X,float Y){clips.push_back({x,y,X,Y});});
        for(int y=0;y<3;++y)for(int x=0;x<3;++x){
            int cover=0;
            for(const auto& r:clips)if((x+.5f)*cw>=r.left && (x+.5f)*cw<r.right &&
                                       (y+.5f)*ch>=r.top && (y+.5f)*ch<r.bottom)++cover;
            assert(cover==int(!!owns(x,y))); // no hole, overlap or unpainted owned cell
        }
        if(mask==511)assert(clips.size()==1); // normal rectangles stay a single draw pass
        int segments=0;
        Draw(3,3,cw,ch,tier,School::Destruction,active,owns,[&](float x,float y,float X,float Y,unsigned col,float stroke,unsigned alpha){
            assert(col!=0 && alpha>0 && alpha<=255 && stroke<=6.f);++segments;
            const bool halo=col==0x168cd8;
            if(halo)assert(active&&alpha==61&&stroke==6.f);
            for(int n=0;n<=8;++n)for(float dx:{-1.f,1.f})for(float dy:{-1.f,1.f}){
                const float u=x+(X-x)*n/8.f+dx*(stroke*.5f-.001f);
                const float v=y+(Y-y)*n/8.f+dy*(stroke*.5f-.001f);
                // Sharp focus is fully inset. Only the broad halo reaches its
                // footprint scissor; the clip excludes an L item's empty notch.
                if(!halo)assert(owns(int(std::floor(u/cw)),int(std::floor(v/ch))));
                // Antialiasing may touch the perimeter, but exact footprint
                // scissors prevent any visible pixel from entering a hole.
                const float aaU=u+dx*.56f,aaV=v+dy*.56f;
                for(const auto& r:clips)if(aaU>=r.left && aaU<r.right && aaV>=r.top && aaV<r.bottom)
                    assert(owns(int(std::floor(aaU/cw)),int(std::floor(aaV/ch))));
            }
        });
        assert(segments>0);
    }
    std::set<int> counts;
    for(unsigned n=0;n<5;++n){
        int count=0;Draw(1,1,22,22,n,School::None,false,[](int,int){return true;},[&](auto...){++count;});
        counts.insert(count);if(n==4)assert(count==*counts.rbegin());
    }
    assert(counts.size()==5);
    // Common relief remains readable at rest; focus becomes blue without
    // replacing the item's rarity or a tome's school binding.
    for(bool active:{false,true}){
        bool blue=false,common=false,facet=false;
        Draw(1,1,41,41,0,School::None,active,[](int,int){return true;},
             [&](float,float,float,float,unsigned col,float,unsigned alpha){
            if(col==tiers[0].face){common=true;assert(alpha==(active?166u:46u));}
            if(col==tiers[0].bevel){facet=true;assert(alpha==(active?166u:64u));}
            if(col==0x9be9ff){blue=true;assert(alpha==255);}
        });
        assert(common&&facet&&blue==active);
    }
    // Equipment sockets keep the existing opaque metal and silver selection.
    bool socketFocus=false;
    Draw(1,1,76,94,0,School::None,true,[](int,int){return true;},
         [&](float,float,float,float,unsigned col,float width,unsigned alpha){
        assert(alpha==255&&width<=1.8f&&col!=0x168cd8&&col!=0x9be9ff);
        if(width==1.8f)socketFocus=true;
    },true);
    assert(socketFocus);
    // Rims meet exactly at neighbouring cell edges: no reserved blank gutter.
    float first=99,last=-99;
    Draw(1,1,33.6875f,33.6875f,0,School::None,false,[](int,int){return true;},
         [&](float x,float,float X,float,unsigned,float stroke,unsigned){
        first=(std::min)(first,(std::min)(x,X)-stroke*.5f);
        last=(std::max)(last,(std::max)(x,X)+stroke*.5f);
    });
    assert(std::abs(first)<.001f && std::abs(last-33.6875f)<.001f);
    // A school rim belongs on the footprint boundary, never across the cover.
    for(unsigned school=1;school<=5;++school){
        int rails=0;
        Draw(1,2,33.6875f,33.6875f,0,static_cast<School>(school),false,
             [](int,int){return true;},[&](float x,float y,float X,float Y,unsigned col,float,unsigned){
            if(col!=schools[school].face)return;
            ++rails;
            assert((std::abs(x-.575f)<.001f&&std::abs(X-.575f)<.001f)||
                   (std::abs(x-33.1125f)<.001f&&std::abs(X-33.1125f)<.001f)||
                   (std::abs(y-.575f)<.001f&&std::abs(Y-.575f)<.001f)||
                   (std::abs(y-66.8f)<.001f&&std::abs(Y-66.8f)<.001f));
        });
        assert(rails==6);
    }
}
}
int main(){Records();Frames();std::cout<<"Generic records, five at-rest engravings, schools and 511 occupancy masks passed.\n";}
