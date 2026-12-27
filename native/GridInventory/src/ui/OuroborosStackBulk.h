#pragma once
#include <algorithm>
#include <string>
#include <string_view>
#include <utility>
namespace FUI::OuroborosStackBulk {
inline bool Counted(std::string_view category) {
    return category=="misc_ingot" || category=="misc_ore" || category=="food_venison";
}
// Mesh and editor IDs survive translated display names. Restrict horn matching
// to loose goods so a horned helmet or weapon retains its equipment footprint.
inline std::string_view Refine(std::string_view category,std::string_view model,
                                std::string_view editor,std::string_view name) {
    std::string text=std::string(model)+" "+std::string(editor)+" "+std::string(name);
    for(char& c:text)if(c>='A'&&c<='Z')c=char(c-'A'+'a');
    if((category=="food"||category=="food_raw")&&text.find("venison")!=std::string::npos)return "food_venison";
    if((category=="misc"||category=="misc_clutter"||category=="misc_animalpart"||category=="ingredient")&&text.find("horn")!=std::string::npos)return "misc_horn";
    return category;
}
template<class Def> Def Apply(Def def,int count) {
    if(!def.bulkStack || def.bag || def.pouchCap)return def;
    def.w=2;def.h=count>10?2:1;def.shape.clear();
    return def;
}
template<class Def> bool Changes(const Def& def,int count) {
    const auto next=Apply(def,count);
    return next.w!=def.w || next.h!=def.h || next.shape!=def.shape;
}
}
