#pragma once
#include "ui/OuroborosTooltipLayout.h"
#include <algorithm>
#include <array>
#include <cmath>
#include <cctype>

// Layout is measured from live item text before any ornament is painted.
// Empty sections reserve no space. The approved reference has one title rule;
// facts and prose are separated with whitespace only.
// Font size does not follow
// the frame width, and a long title is kept in full in the reading surface.
namespace FUI::OuroborosTooltipContent79 {
namespace L=OuroborosTooltipLayout;
struct Options {
    float maxWidth=300,maxHeight=600,scale=1;
    float titleSize=18,bodySize=15;
    float padding=22,minimumWidth=112,modelHeight=0,dividerHeight=1;
    bool details=false,referenceStyle=false,modelAtTopRight=false;
};
struct Content {
    L::Card card;
    L::TextBlock text;
    float titleSize=0,bodySize=0,padding=0;
    unsigned populatedSections=0;
};
inline bool Populated(const L::Row& row){
    for(const auto& run:row.runs)if(run.text.find_first_not_of(" \t\r\n")!=std::string::npos)return true;
    return false;
}
inline std::string Uppercase(std::string text){
    for(char& c:text)if(static_cast<unsigned char>(c)<128)c=static_cast<char>(std::toupper(static_cast<unsigned char>(c)));
    return text;
}
inline std::pair<std::string,std::string> FactParts(const L::Row& row){
    if(row.role!=L::RowRole::Body&&row.role!=L::RowRole::Weight&&row.role!=L::RowRole::Value)return {};
    std::string all;for(const auto& run:row.runs){if(!all.empty()&&run.gap>0)all+=' ';all+=run.text;}
    auto start=all.find_first_of("0123456789+-");
    if(start==std::string::npos||start==0||all[start-1]!=' ')return {};
    auto value=all.substr(start);if(value.find_first_not_of("0123456789.,+-/%() \t")!=std::string::npos)return {};
    auto label=all.substr(0,start);while(!label.empty()&&label.back()==' ')label.pop_back();
    if(label.empty())return {};
    return {label,value};
}
template<class Measure>
L::TextBlock ReferenceRow(const L::Row& source,float width,float size,float unit,const Measure& measure){
    auto row=source;const float pitch=size*1.25f;
    const auto flow=[&](const L::Row& item,float room){return L::FlowWithStyles(std::vector<L::Row>{item},0,1,room,0,[&](std::size_t){return L::FontMetrics{size,pitch};},measure);};
    const auto [label,value]=FactParts(row);
    if(!label.empty()){
        const float gap=12.f*unit,valueWidth=measure(value,size);
        float wordWidth=0;for(std::size_t at=0;at<label.size();){const auto end=label.find(' ',at);wordWidth=(std::max)(wordWidth,measure(std::string_view(label).substr(at,end==std::string::npos?end:end-at),size));if(end==std::string::npos)break;at=end+1;}
        const bool stacked=wordWidth+gap+valueWidth>width;
        const float labelRoom=stacked?width:(std::max)(1.f,width-valueWidth-gap);
        constexpr auto ivory=0xffd3e2e9u;
        auto left=flow({{{label,ivory,0}},0,false},labelRoom);
        auto right=flow({{{value,ivory,0}},0,false},stacked?width:(std::min)(width,valueWidth+.1f));
        // Align each number line to the same right edge. Values never reserve
        // an arbitrary percentage of the row or force Weight to break midword.
        std::vector<std::pair<float,float>> ends;
        for(const auto& run:right.runs){auto it=std::find_if(ends.begin(),ends.end(),[&](auto e){return e.first==run.y;});if(it==ends.end())ends.push_back({run.y,run.x+run.w});else it->second=(std::max)(it->second,run.x+run.w);}
        for(auto& run:right.runs){for(const auto& [line,end]:ends)if(line==run.y){run.x+=width-end;break;}run.y+=stacked?left.height+size*.25f:0;}
        left.height=stacked?left.height+size*.25f+right.height:(std::max)(left.height,right.height);
        for(auto& run:right.runs)left.runs.push_back(std::move(run));return left;
    }
    auto result=flow(row,width);
    return result;
}
inline bool VisibleRow(const L::Row& row){
    if(!Populated(row))return false;
    std::string value;for(const auto& run:row.runs)value+=run.text;
    const auto first=value.find_first_not_of(" \t\r\n"),last=value.find_last_not_of(" \t\r\n");
    value=value.substr(first,last-first+1);
    if(value=="—"||value=="-"||Uppercase(value)=="N/A")return false;
    // Typed numeric facts must have a value. Zero is a real value; a bare
    // translated label or unavailable marker is not a populated field.
    if((row.role==L::RowRole::Weight||row.role==L::RowRole::Value)&&FactParts(row).first.empty())return false;
    return true;
}
inline std::array<std::vector<L::Row>,4> Sections(const std::vector<L::Row>& rows,bool details){
    std::array<std::vector<L::Row>,4> sections;
    bool reading=false,pendingBreak=false;
    for(auto row:rows){
        if(row.separator){if(reading&&!sections[3].empty())pendingBreak=true;reading=true;continue;}
        if(!VisibleRow(row)||row.role==L::RowRole::Context)continue;
        if(row.role==L::RowRole::Metadata&&!details)continue;
        unsigned section=2;
        switch(row.role){
        case L::RowRole::Title:section=0;break;
        case L::RowRole::Rarity:case L::RowRole::Category:section=1;break;
        case L::RowRole::Weight:case L::RowRole::Value:section=2;break;
        case L::RowRole::Effect:reading=true;section=3;break;
        case L::RowRole::Metadata:section=3;break;
        default:section=reading&&FactParts(row).first.empty()?3:2;break;
        }
        if(section==3&&pendingBreak&&!sections[3].empty())sections[3].push_back({{},0,true});
        if(section==3)pendingBreak=false;
        sections[section].push_back(std::move(row));
    }
    return sections;
}
template<class Measure>
Content Fit(const std::vector<L::Row>& rows,Options options,const Measure& measure){
    Content result;
    options.maxWidth=(std::max)(1.f,options.maxWidth);
    options.maxHeight=(std::max)(1.f,options.maxHeight);
    const float unit=(std::max)(.1f,options.scale);
    result.bodySize=(std::max)(12.f,options.bodySize);
    result.titleSize=(std::max)(14.4f,options.titleSize);
    result.padding=(std::min)((std::max)(16.f,options.padding),options.maxWidth*.22f);
    const auto sections=Sections(rows,options.details);
    const auto metrics=[&](const L::Row& row){
        const float size=row.role==L::RowRole::Title?result.titleSize:result.bodySize;
        return L::FontMetrics{size,size*1.25f};
    };
    // The longest natural line sets width up to the available character bay.
    // Short labels therefore shrink the frame in both dimensions.
    float natural=(std::max)(0.f,options.modelHeight);
    for(const auto& section:sections)for(const auto& row:section){
        if(row.separator)continue;
        float line=(std::max)(0.f,row.indent),rowWidth=line;
        const float size=metrics(row).height;
        for(const auto& run:row.runs){
            line+=(std::max)(0.f,run.gap);
            const auto& styled=run.text;
            std::string_view text=styled;
            while(!text.empty()){
                const auto at=text.find('\n');
                const auto segment=text.substr(0,at);
                line+=measure(segment,size);rowWidth=(std::max)(rowWidth,line);
                if(at==std::string_view::npos)break;
                line=(std::max)(0.f,row.indent);text.remove_prefix(at+1);
            }
        }
        if(options.referenceStyle){const auto parts=FactParts(row);if(!parts.first.empty())rowWidth=(std::max)(rowWidth,measure(parts.first,size)+measure(parts.second,size)+12.f*unit);}
        natural=(std::max)(natural,rowWidth);
    }
    // A scrollbar has its own gutter inside the frame. It cannot cover text.
    const float gutter=7.f*unit;
    const float width=(std::min)(options.maxWidth,(std::max)(options.minimumWidth,natural+2*result.padding+gutter+2.f*unit));
    const float inner=(std::max)(1.f,width-2*result.padding-gutter);
    const float ruleGap=(std::max)(12.f,14.f*unit),sectionGap=(std::max)(10.f,12.f*unit);
    const bool beside=options.modelAtTopRight&&options.modelHeight>0;
    const float modelSide=beside?(std::min)(options.modelHeight,inner*.36f):options.modelHeight;
    const float headerRoom=beside?(std::max)(1.f,inner-modelSide-12.f*unit):inner;
    float y=0,modelTop=0;bool occupied=false;
    for(std::size_t sectionIndex=0;sectionIndex<sections.size();++sectionIndex){
        const auto& section=sections[sectionIndex];
        if(sectionIndex==2&&beside){
            y=(std::max)(y,modelSide);y+=sectionGap;
            if(options.referenceStyle){result.text.rules.push_back(y);y+=(std::max)(0.f,options.dividerHeight);}
        }else if(sectionIndex==2&&options.modelHeight>0){
            if(occupied)y+=sectionGap;modelTop=y;y+=options.modelHeight;occupied=true;
        }
        if(section.empty())continue;
        L::TextBlock block;
        if(options.referenceStyle){
            for(const auto& row:section){
                if(row.separator){block.height+=ruleGap;continue;}
                auto one=ReferenceRow(row,sectionIndex<2?headerRoom:inner,metrics(row).height,unit,measure);
                if(one.runs.empty())continue;
                if(!block.runs.empty())block.height+=metrics(row).height*.25f+1.5f*unit;
                for(auto& run:one.runs){run.y+=block.height;block.runs.push_back(std::move(run));}
                block.height+=one.height;
            }
        }else block=L::FlowWithStyles(section,0,section.size(),sectionIndex<2?headerRoom:inner,ruleGap,
            [&](std::size_t row){return metrics(section[row]);},measure);
        if(block.runs.empty())continue;
        if(occupied)y+=sectionGap;
        for(auto& run:block.runs){run.y+=y;result.text.runs.push_back(std::move(run));}
        // Provider separators contribute breathing room only. The original
        // title rule below is the sole rule in the reference style.
        y+=block.height;
        if(options.referenceStyle&&sectionIndex==0&&!beside){y+=7.f*unit;result.text.rules.push_back(y);y+=(std::max)(0.f,options.dividerHeight);}
        occupied=true;
        ++result.populatedSections;
    }
    result.text.height=y;
    const float fadeRoom=26.f*unit;
    const float naturalHeight=y+2*result.padding+fadeRoom;
    const float height=(std::min)(options.maxHeight,(std::max)(2*result.padding+result.bodySize,naturalHeight));
    auto& c=result.card;
    c.artScale=unit;c.outer={0,0,width,height};
    c.body={result.padding,result.padding,inner,(std::max)(1.f,height-2*result.padding-fadeRoom)};
    c.contentClip=c.body;c.contentHeight=y;c.maxScroll=(std::max)(0.f,y-c.body.h);
    c.allTextScrolls=true;c.header={};c.footer={};c.pinned={};
    if(options.modelHeight>0)c.model={result.padding+(beside?inner-modelSide:(inner-(std::min)(inner,modelSide))*.5f),result.padding+modelTop,(std::min)(inner,modelSide),modelSide};
    return result;
}
}
