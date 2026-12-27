#include "ui/OuroborosItemTooltip.h"
#include "ui/OuroborosTooltipArt.h"
#include "ui/OuroborosTooltipContent79.h"
#include "ui/OuroborosTooltipStyle79.h"
#include "ui/OuroborosConceptMaterial62.h"
#include "ui/OuroborosTooltipModel.h"
#include "ui/OuroborosLootFrames.h"
#include "ui/OuroborosBrownLeather.h"
#include "ui/OuroborosMenuTabs.h"
#include "ui/LootBarter.h"
#include "ui/UIRoot.h"
#include "ui/Theme.h"
#include <algorithm>
#include <atomic>
#include <cfloat>
#include <cstdarg>
#include <cstdio>
#include <format>
#include <utility>

namespace FUI::OuroborosItemTooltip {
namespace L=OuroborosTooltipLayout;
namespace {
struct ReadingState {
    std::string identity;
    Rect source{};
    int frame=-10;
    float scroll[2]{},maximum[2]{},queuedWheel=0;
} state;
struct Target {std::function<bool()> refresh;bool compare=false;int frame=-10;};
Target hovered,captured;
bool details=false,compareDetails=false,pairedDetails=false,refreshing=false;
bool refreshAvailable=true;
bool hoverVisible80=false;
unsigned activeCard=0;
std::atomic<bool> resetRequested{false};
void ApplyReset(){
    if(resetRequested.exchange(false)){hoverVisible80=false;state={};hovered={};captured={};details=compareDetails=pairedDetails=false;activeCard=0;}
}
std::string Format(const char* format,va_list arguments){
    if(!format)return {};
    va_list copy;va_copy(copy,arguments);const int length=std::vsnprintf(nullptr,0,format,copy);va_end(copy);
    if(length<=0)return {};
    std::vector<char> buffer(static_cast<std::size_t>(length)+1);
    std::vsnprintf(buffer.data(),buffer.size(),format,arguments);
    return std::string(buffer.data(),static_cast<std::size_t>(length));
}
ImU32 Ink(unsigned rgb,unsigned alpha=255){return IM_COL32((rgb>>16)&255,(rgb>>8)&255,rgb&255,alpha);}
struct Prepared {
    L::Card card;L::TextBlock body;std::string context;
    unsigned tier=0,points=0;float bodySize=0,titleSize=0;
};
Prepared Prepare(const Document& doc,float width,float height,float scale,ImFont* font,float fontSize,float pitch){
    (void)fontSize;(void)pitch;
    Prepared p;p.tier=doc.tier;p.points=doc.enchantmentPoints;
    const auto& art=OuroborosTooltipArt::For(doc.tier);
    const ImU32 ivory=IM_COL32(233,226,211,255);
    std::vector<L::Row> rows;
    for(std::size_t i=0;i<doc.rows->size();++i){
        auto row=(*doc.rows)[i];
        if(row.role==RowRole::Body&&i==doc.titleRow)row.role=RowRole::Title;
        else if(row.role==RowRole::Body&&i==doc.titleRow+1&&i<doc.pinnedRows)row.role=RowRole::Rarity;
        if(row.role==RowRole::Context){for(const auto& run:row.runs)p.context+=run.text;continue;}
        if(row.role==RowRole::Title||row.role==RowRole::Category||row.role==RowRole::Weight||row.role==RowRole::Value)
            for(auto& run:row.runs)run.colour=ivory;
        if(row.role==RowRole::Rarity){
            // Use the base form's item name beneath the unit's renamed title.
            // Enchantment/temper identity remains with the original provider.
            if(const auto* base=RE::TESForm::LookupByID(doc.model.form);base&&base->GetName()&&*base->GetName()){
                std::string rarity;for(const auto& run:row.runs)rarity+=run.text;
                row.runs={L::Run{rarity+" "+base->GetName(),Ink(art.rarityColour),0}};
            }else if(doc.tier==0&&!details)continue;
            for(auto& run:row.runs)run.colour=Ink(art.rarityColour);
        }
        if(row.role==RowRole::Category){
            if(!details)continue;
        }
        if(row.role==RowRole::Value&&!row.value.empty()){
            // Keep the provider's translated label and replace only its value.
            for(auto& run:row.runs)if(const auto at=run.text.rfind(row.value);at!=std::string::npos){run.text.replace(at,row.value.size(),L::GroupInteger(row.value));break;}
        }
        rows.push_back(std::move(row));
    }
    namespace C=OuroborosTooltipContent79;
    C::Options options;
    options.maxWidth=width;options.maxHeight=(std::max)(1.f,height-16.f*scale);
    options.scale=scale;options.titleSize=17.f*scale;options.bodySize=14.f*scale;
    options.padding=OuroborosTooltipStyle79::Padding(scale);
    options.minimumWidth=330.f*scale;options.details=details;options.referenceStyle=true;
    options.dividerHeight=OuroborosTooltipStyle79::DividerHeight(scale);
    // Compact hover cards contain their actual facts. The 3D reading view is
    // retained in Full Details and never reserves an empty hover-model well.
    options.modelHeight=doc.model?(std::min)(102.f*scale,width*.32f):0.f;
    options.modelAtTopRight=true;
    const auto measure=[&](std::string_view text,float size){return font->CalcTextSizeA(size,FLT_MAX,0,text.data(),text.data()+text.size()).x;};
    auto fitted=C::Fit(rows,options,measure);
    p.card=fitted.card;p.body=std::move(fitted.text);p.bodySize=fitted.bodySize;p.titleSize=fitted.titleSize;
    return p;
}
void Ground(ImDrawList* draw,const Prepared& p,float scale){
    OuroborosTooltipStyle79::PaintFrame(draw,p.card.outer,p.tier,scale);
}

void Text(ImDrawList* draw,const L::TextBlock& block,Rect area,float scroll,ImFont* font,unsigned tier,float scale){
    if(area.w<=0||area.h<=0)return;
    draw->PushClipRect({area.x,area.y},{area.Right(),area.Bottom()},true);
    for(float rule:block.rules){const float y=area.y+rule-scroll,height=OuroborosTooltipStyle79::DividerHeight(scale);if(y+height>=area.y&&y<=area.Bottom())OuroborosTooltipStyle79::PaintDivider(draw,{area.x,y,area.w,height},tier,scale);}
    for(const auto& run:block.runs){const float y=area.y+run.y-scroll;if(y+run.fontSize<area.y||y>area.Bottom())continue;draw->AddText(font,run.fontSize,{area.x+run.x,y},run.colour,run.text.c_str());}
    draw->PopClipRect();
}
void Paint(ImDrawList* draw,const Prepared& p,unsigned slot,float scroll,ImFont* font,float size,float scale){
    (void)size;
    Ground(draw,p,scale);
    const auto& c=p.card;
    Text(draw,p.body,c.body,scroll,font,p.tier,scale);
    if(c.model.w>0&&c.model.h>0){
        auto model=c.model;model.y-=scroll;
        draw->PushClipRect({c.body.x,c.body.y},{c.body.Right(),c.body.Bottom()},true);
        if(!OuroborosTooltipModel::Draw(draw,slot,model)){
            const char* status=OuroborosTooltipModel::Status(slot);
            draw->PushClipRect({model.x,model.y},{model.Right(),model.Bottom()},true);
            draw->AddText(font,p.bodySize,{model.x,model.y+model.h*.4f},IM_COL32(173,170,162,255),status,nullptr,model.w);
            draw->PopClipRect();
        }
        draw->PopClipRect();
    }
    if(c.maxScroll<=.5f)return;
    const auto& metal=OuroborosLootFrames::tiers[OuroborosLootFrames::Band(p.tier)];
    const auto r=c.body;const float x=r.Right()+3*scale;
    const float thumb=(std::min)(r.h,(std::max)(12*scale,r.h*r.h/(r.h+c.maxScroll)));
    const float y=r.y+(r.h-thumb)*scroll/c.maxScroll;
    draw->AddRectFilled({x,y},{x+(std::max)(1.f,2*scale),y+thumb},Ink(metal.bevel,210));
}
} // namespace

void Writer::TextColored(const ImVec4& colour,const char* format,...) {
    va_list args;va_start(args,format);
    if(!collect_) {ImGui::TextColoredV(colour,format,args);va_end(args);nextRole_=RowRole::Body;nextValue_.clear();return;}
    std::string text=Format(format,args);va_end(args);
    if(text.empty()){inline_=false;nextRole_=RowRole::Body;nextValue_.clear();return;}
    if(!inline_ || rows_.empty() || rows_.back().separator)rows_.push_back({{},indent_,false,nextRole_,std::move(nextValue_)});
    rows_.back().runs.push_back({std::move(text),ImGui::GetColorU32(colour),inline_?gap_:0.f});
    inline_=false;gap_=0;nextRole_=RowRole::Body;nextValue_.clear();
}
void Writer::Separator() {
    if(!collect_){ImGui::Separator();return;}
    if(!rows_.empty() && !rows_.back().separator)rows_.push_back({{},0,true});
    inline_=false;
}
void Writer::SameLine(float offset,float spacing) {
    if(!collect_){ImGui::SameLine(offset,spacing);return;}
    inline_=true;gap_=spacing>=0?spacing:ImGui::GetStyle().ItemSpacing.x;
}
void Writer::Indent(float amount) {
    if(!collect_)ImGui::Indent(amount);else indent_+=amount;
}
void Writer::Unindent(float amount) {
    if(!collect_)ImGui::Unindent(amount);else indent_=(std::max)(0.f,indent_-amount);
}
void Writer::PushTextWrapPos(float position) {if(!collect_)ImGui::PushTextWrapPos(position);}
void Writer::PopTextWrapPos() {if(!collect_)ImGui::PopTextWrapPos();}

void DrawPair(const Document& primary,const Document& comparison,const Anchor& anchor,std::string identity,float scale){
    ApplyReset();if(!primary.rows||primary.rows->empty())return;
    const int frame=ImGui::GetFrameCount();
    if(state.identity!=identity||state.frame<frame-1){state={};state.identity=std::move(identity);}
    if(!details)hovered={primary.refresh,primary.canCompare,frame};
    const auto screen=ImGui::GetIO().DisplaySize;
    const bool paired=comparison.rows&&!comparison.rows->empty();pairedDetails=paired;
    auto* font=UIRoot::ReferenceFont();const float size=ImGui::GetFontSize(),pitch=ImGui::GetTextLineHeightWithSpacing();
    const float top=details?44*scale:0;
    Rect viewport{0,0,screen.x,screen.y};
    const bool characterHover=!details&&Theme::IsOuroborosLayout()&&
        LootBarter::CurrentMode()==LootBarter::Mode::kNormal&&
        OuroborosMenuTabs::CurrentPage()==OuroborosMenuTabs::Page::kBackpack;
    if(characterHover&&UIRoot::GamepadInputActive()&&!hoverVisible80)return;
    if(characterHover){
        const auto layout=OuroborosLayout::FitInventory(screen.x,screen.y,OuroborosInventoryLayout79::Columns);
        // Font, padding and frame units follow the fitted actor composition.
        // Details and other menus retain the caller's independent reading scale.
        scale=OuroborosLayout::kMenuFraction*layout.scale;
        const auto bay=layout.Map(OuroborosLayout::Approved(OuroborosInventoryLayout79::TooltipBounds));
        viewport=L::CharacterHoverArea(viewport,{bay.x,bay.y,bay.w,bay.h},
                                      OuroborosBrownLeather::Footer(layout).y);
    }
    const float available=(std::max)(1.f,viewport.w-16.f*scale-(paired&&!characterHover?10.f*scale:0.f));
    const float width=(std::min)((details?640.f:360.f)*scale,available/(paired&&!characterHover?2.f:1.f));
    const float readingHeight=details?screen.y-top:characterHover?
        L::CharacterReadingHeight(viewport,paired,scale):viewport.h;
    auto first=Prepare(primary,width,readingHeight,scale,font,size,pitch);Prepared second;
    if(paired)second=Prepare(comparison,width,readingHeight,scale,font,size,pitch);
    L::Placement placed;
    if(details){
        const float total=first.card.outer.w+(paired?second.card.outer.w+10*scale:0);
        const float x=(screen.x-total)*.5f;
        const float y=top+(screen.y-top-(std::max)(first.card.outer.h,paired?second.card.outer.h:0.f))*.5f;
        placed={{x,y,first.card.outer.w,first.card.outer.h},paired?Rect{x+first.card.outer.w+10*scale,y,second.card.outer.w,second.card.outer.h}:Rect{}};
    }else if(characterHover)placed=L::PlaceOverCharacter(viewport,first.card.outer,paired?second.card.outer:Rect{},scale);
    else placed=L::Place(viewport,first.card.outer,paired?second.card.outer:Rect{},anchor.preferredX,anchor.preferredY,anchor.cursorX,anchor.cursorY,scale);
    const auto move=[&](Prepared& p,Rect r){L::Move(p.card,r.x,r.y);};
    move(first,placed.primary);if(paired)move(second,placed.comparison);
    if(!paired)activeCard=0;
    state.maximum[0]=first.card.maxScroll;state.maximum[1]=paired?second.card.maxScroll:0;
    for(unsigned i=0;i<2;++i)state.scroll[i]=L::Scroll(state.scroll[i],!details||i==activeCard?state.queuedWheel:0,pitch,state.maximum[i]);
    state.queuedWheel=0;state.frame=frame;state.source=anchor.source;
    OuroborosTooltipModel::Select(0,primary.model);
    OuroborosTooltipModel::Select(1,paired?comparison.model:OuroborosTooltipModelRules::Selection{});
    OuroborosTooltipModel::SetRotationRate(0,primary.tier==3?13.f:8.f);
    OuroborosTooltipModel::SetRotationRate(1,comparison.tier==3?13.f:8.f);
    OuroborosTooltipModel::Focus(details?activeCard:0);
    auto* draw=ImGui::GetForegroundDrawList();Paint(draw,first,0,state.scroll[0],font,size,scale);
    if(paired)Paint(draw,second,1,state.scroll[1],font,size,scale);
    if(paired){
        const auto caption=[&](const Prepared& card,unsigned index){
            const auto r=card.card.outer;const auto full=card.context.empty()?std::string(index?"Equipped":"Selected item"):card.context;
            const float captionSize=(std::max)(11.f,13.f*scale);
            const auto label=L::OneLine(full,(std::max)(1.f,r.w-16*scale),[&](std::string_view text){return font->CalcTextSizeA(captionSize,FLT_MAX,0,text.data(),text.data()+text.size()).x;});
            const ImU32 colour=!details||index==activeCard?IM_COL32(238,228,204,255):IM_COL32(173,169,157,255);
            draw->AddText(font,captionSize,{r.x+8*scale,(std::max)(6*scale,r.y-20*scale)},colour,label.c_str());
        };
        caption(first,0);caption(second,1);
    }
}
bool RouteScroll(float wheel,bool altHeld,ImVec2 cursor){
    ApplyReset();
    if(!std::isfinite(wheel)||wheel==0||state.frame<ImGui::GetFrameCount()-1||
       (!details&&(!altHeld||!state.source.Contains(cursor.x,cursor.y)))||
       (state.maximum[0]<=.5f&&state.maximum[1]<=.5f))return false;
    state.queuedWheel+=wheel;return true;
}
void ToggleHover(){ApplyReset();hoverVisible80=!hoverVisible80;if(!hoverVisible80)OuroborosTooltipModel::Reset();}
void CaptureForActions(){
    ApplyReset();captured={};
    if(hovered.refresh&&hovered.frame>=ImGui::GetFrameCount()-1)captured=hovered;
}
bool CanOpenDetails(){ApplyReset();return bool(captured.refresh);}
bool CanCompare(){return CanOpenDetails()&&captured.compare;}
void OpenDetails(bool compare){ApplyReset();if(!captured.refresh||(compare&&!captured.compare))return;details=true;compareDetails=compare;pairedDetails=false;activeCard=0;state={};}
void CloseDetails(){details=false;compareDetails=false;pairedDetails=false;state={};OuroborosTooltipModel::Reset();}
bool DetailsOpen(){ApplyReset();return details;}
bool WantsComparison(){return DetailsOpen()&&compareDetails;}
bool AcceptItemTooltip(){return !DetailsOpen()||refreshing;}
void ReportMissingItem(){refreshAvailable=false;}
void DrawDetails(){
    ApplyReset();if(!details)return;
    const auto screen=ImGui::GetIO().DisplaySize;const float scale=Theme::Scale();
    ImGui::SetNextWindowPos({0,0});ImGui::SetNextWindowSize(screen);
    ImGui::PushStyleColor(ImGuiCol_WindowBg,ImVec4(.025f,.025f,.03f,.83f));
    ImGui::PushStyleVar(ImGuiStyleVar_WindowBorderSize,0.f);
    const auto flags=ImGuiWindowFlags_NoDecoration|ImGuiWindowFlags_NoMove|ImGuiWindowFlags_NoSavedSettings|ImGuiWindowFlags_NoScrollWithMouse|ImGuiWindowFlags_NoScrollbar;
    if(ImGui::Begin("##OuroborosItemDetails",nullptr,flags)){
        ImGui::PushFont(UIRoot::ReferenceFont(),Theme::SnapAbs(17.f*scale));
        ImGui::SetCursorPos({20*scale,10*scale});
        ImGui::TextUnformatted(compareDetails?"Compare Equipped":"Full Details");
        ImGui::SetCursorPos({screen.x-112*scale,6*scale});
        if(ImGui::Button("Back",{92*scale,30*scale})){CloseDetails();}
        if(ImGui::IsKeyPressed(ImGuiKey_UpArrow,true)||ImGui::IsKeyPressed(ImGuiKey_GamepadDpadUp,true))state.queuedWheel+=1;
        if(ImGui::IsKeyPressed(ImGuiKey_DownArrow,true)||ImGui::IsKeyPressed(ImGuiKey_GamepadDpadDown,true))state.queuedWheel-=1;
        if(ImGui::IsKeyPressed(ImGuiKey_PageUp,true))state.queuedWheel+=4;
        if(ImGui::IsKeyPressed(ImGuiKey_PageDown,true))state.queuedWheel-=4;
        if(pairedDetails&&(ImGui::IsKeyPressed(ImGuiKey_LeftArrow,false)||ImGui::IsKeyPressed(ImGuiKey_GamepadDpadLeft,false)))activeCard=0;
        if(pairedDetails&&(ImGui::IsKeyPressed(ImGuiKey_RightArrow,false)||ImGui::IsKeyPressed(ImGuiKey_GamepadDpadRight,false)))activeCard=1;
        bool available=true;
        if(details&&captured.refresh){refreshing=true;refreshAvailable=true;available=captured.refresh()&&refreshAvailable;refreshing=false;}
        if(details&&compareDetails&&available&&!pairedDetails){
            ImGui::SetCursorPos({218*scale,10*scale});ImGui::TextDisabled("No matching item equipped");
        }
        if(details&&!available){
            OuroborosTooltipModel::Select(0,{});OuroborosTooltipModel::Select(1,{});
            ImGui::SetCursorPos({screen.x*.3f,screen.y*.45f});ImGui::TextUnformatted("This item is no longer available.");
        }
        ImGui::PopFont();
    }
    ImGui::End();ImGui::PopStyleVar();ImGui::PopStyleColor();
}
void Reset(){resetRequested.store(true);OuroborosTooltipModel::Reset();}
} // namespace FUI::OuroborosItemTooltip
