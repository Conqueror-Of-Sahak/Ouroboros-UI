#include "ui/OuroborosMagicLayout.h"
#include <iostream>
#include <iomanip>
int main(){using namespace FUI::OuroborosMagicLayout;bool first=true;std::cout<<std::setprecision(9)<<"{";
auto emit=[&](const char*name,Rect r){if(!first)std::cout<<",";first=false;std::cout<<"\""<<name<<"\":["<<r.x<<","<<r.y<<","<<r.w<<","<<r.h<<"]";};
emit("schools",SourceSchools);emit("list",SourceNames);emit("detail",SourceInformation);emit("filter",SourceFilter);emit("count",SourceCount);emit("pager",SourcePager);emit("archive",SourceArchive);emit("facts",SourceFacts);emit("description",SourceDescription);emit("detailTitle",SourceDetailTitle);emit("listTitle",SourceListTitle);emit("schoolTitle",SourceSchoolTitle);emit("footer",SourceFooter);emit("preview",{LivePreview.x/K,LivePreview.y/K,LivePreview.w/K,LivePreview.h/K});
for(int i=0;i<9;++i)emit(("schoolRow"+std::to_string(i)).c_str(),SchoolRowSource(i));
for(int i=0;i<6;++i)emit(("spellRow"+std::to_string(i)).c_str(),SpellRowSource(i));std::cout<<"}\n";}
