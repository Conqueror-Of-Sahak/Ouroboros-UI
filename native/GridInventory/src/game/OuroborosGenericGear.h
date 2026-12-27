#pragma once
#include <algorithm>
#include <array>
#include <cctype>
#include <cstdint>
#include <istream>
#include <optional>
#include <span>
#include <stdexcept>
#include <string>
#include <string_view>
#include <unordered_map>
#include <vector>

// Read only the vanilla equipment groups. Skyrim discards editor IDs for many
// records at runtime. Looking at the masters lets us recognize generic records
// without depending on the language of the game or an editor-ID extender.
namespace FUI::OuroborosGenericGear {
using Bytes=std::span<const char>;
inline unsigned U32(const char* p){
    const auto* b=reinterpret_cast<const unsigned char*>(p);
    return b[0]|unsigned(b[1])<<8|unsigned(b[2])<<16|unsigned(b[3])<<24;
}
inline std::string Lower(std::string s) {
    for(auto& c:s)if(c>='A' && c<='Z')c=static_cast<char>(c+('a'-'A'));
    return s;
}
struct Key { std::string master; unsigned local{}; };
struct Gear {
    Key key,parent; std::string id,model;
    bool weapon{},enchanted{},scripted{};
};
template<class Field> void Fields(Bytes bytes,const Field& field){
    std::size_t pos=0;
    std::optional<unsigned> extended;
    while(pos<bytes.size()){
        if(bytes.size()-pos<6)throw std::runtime_error("short field header");
        auto* p=bytes.data()+pos;
        const std::string_view tag(p,4);
        const unsigned n=extended.value_or(static_cast<unsigned char>(p[4])+(static_cast<unsigned char>(p[5])<<8));
        extended.reset();pos+=6;
        if(n>bytes.size()-pos)throw std::runtime_error("field exceeds record");
        if(tag=="XXXX"){
            if(n!=4)throw std::runtime_error("invalid extended field");
            extended=U32(bytes.data()+pos);
        }else field(tag,bytes.subspan(pos,n));
        pos+=n;
    }
    if(extended)throw std::runtime_error("missing extended field");
}
inline std::string Text(Bytes b){
    return {b.begin(),std::find(b.begin(),b.end(),'\0')};
}
template<class Inflate>
std::vector<Gear> Read(std::istream& in,const std::string& filename,const Inflate& inflate){
    in.seekg(0,std::ios::end);const auto end=static_cast<std::streamoff>(in.tellg());in.seekg(0);
    std::vector<std::string> masters;std::vector<Gear> result;
    std::streamoff groupEnd=0;bool seenHeader=false;
    while(in && in.tellg()<end){
        const auto start=static_cast<std::streamoff>(in.tellg());
        std::array<char,24> header{};
        if(!in.read(header.data(),24))throw std::runtime_error("short record header");
        const std::string_view sig(header.data(),4);const unsigned size=U32(header.data()+4);
        const auto next=start+(sig=="GRUP"?std::streamoff(size):24+std::streamoff(size));
        if(next<start+24 || next>end || (start<groupEnd && next>groupEnd))throw std::runtime_error("invalid record bounds");
        if(sig=="GRUP"){
            const std::string_view label(header.data()+8,4);
            if(U32(header.data()+12)==0 && (label=="WEAP"||label=="ARMO"))groupEnd=next;
            else in.seekg(next);
            continue;
        }
        if(sig!="TES4" && (start>=groupEnd || (sig!="WEAP" && sig!="ARMO"))){in.seekg(next);continue;}
        if(size>32u*1024*1024)throw std::runtime_error("oversized equipment record");
        std::vector<char> bytes(size);
        if(size&&!in.read(bytes.data(),size))throw std::runtime_error("short record");
        const unsigned flags=U32(header.data()+8),raw=U32(header.data()+12);
        if(flags&0x20)continue;
        if(flags&0x40000)bytes=inflate(bytes);
        if(sig=="TES4"){
            if(start!=0||seenHeader)throw std::runtime_error("invalid master header");
            seenHeader=true;
            Fields(bytes,[&](auto t,auto v){if(t=="MAST")masters.push_back(Text(v));});
            continue;
        }
        if(!seenHeader)throw std::runtime_error("missing master header");
        if((raw>>24)!=masters.size())continue; // overrides do not introduce a new generic variant
        Gear g;g.key={filename,raw&0xffffff};g.weapon=sig=="WEAP";
        Fields(bytes,[&](std::string_view tag,Bytes value){
            if(tag=="EDID")g.id=Lower(Text(value));
            else if(tag=="EITM" && value.size()==4)g.enchanted=U32(value.data())!=0;
            else if(tag=="VMAD")g.scripted=true;
            else if((g.weapon?tag=="CNAM":tag=="TNAM") && value.size()==4){
                const unsigned id=U32(value.data()),index=id>>24;
                if(id && index<=masters.size())g.parent={index==masters.size()?filename:masters[index],id&0xffffff};
            }else if((tag=="MOD2"||tag=="MODL") && value.size()>4 && g.model.empty()){
                const auto m=Lower(Text(value));if(m.ends_with(".nif"))g.model=m;
            }
        });
        if(!g.id.empty())result.push_back(std::move(g));
    }
    if(!seenHeader)throw std::runtime_error("missing master header");
    return result;
}
inline std::string_view GenericStem(const Gear& g){
    if(!g.enchanted||g.scripted||g.id.empty()||!std::isdigit(static_cast<unsigned char>(g.id.back())))return {};
    for(std::string_view p:{"ench","dlc1ench","dlc2ench"})
        if(g.id.starts_with(p))return std::string_view(g.id).substr(p.size());
    return {};
}
struct MaterialIndex {
    std::unordered_map<std::string,const Gear*> plain;
    std::unordered_map<std::string,const Gear*> models;
    explicit MaterialIndex(const std::vector<Gear>& records){
        for(const auto& g:records)if(!g.enchanted&&!g.scripted){
            plain.try_emplace(g.id,&g);
            if(!g.model.empty() && (g.id.starts_with("armor")||g.id.starts_with("clothes")||g.id.starts_with("jewelry")))
                models.try_emplace(g.model,&g);
        }
    }
    Key Counterpart(const Gear& g,std::string stem)const{
        if(g.parent.local)return g.parent; // exact material and appearance from the record
        for(std::string prefix=stem;prefix.size()>=4;prefix.pop_back()){
            auto found=plain.find(prefix);
            if(found!=plain.end()&&found->second->weapon==g.weapon)return found->second->key;
        }
        if(const auto i=models.find(g.model);i!=models.end() && i->second->weapon==g.weapon)return i->second->key;
        std::string_view key;
        if(stem.starts_with("ring"))key="jewelryringsilver";
        if(stem.starts_with("necklace"))key="jewelrynecklacesilver";
        if(const auto i=plain.find(std::string(key));!key.empty() && i!=plain.end())return i->second->key;
        return {};
    }
};
} // namespace FUI::OuroborosGenericGear
