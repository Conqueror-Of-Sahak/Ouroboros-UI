#include "OuroborosSpellArchiveUI.h"
#include "game/OuroborosSpellArchive.h"
#include "ui/UIRoot.h"
#include "ui/Theme.h"
#include "ui/OuroborosSpellPreview.h"
#include "ui/OuroborosConceptWorld62.h"
#include "ui/OuroborosConceptModal62.h"
#include "ui/OuroborosPromptGlyph.h"
#include "ui/IconCache.h"
#include <RE/Skyrim.h>
#include <imgui.h>
#include <algorithm>
#include <atomic>
#include <string>
#include <cfloat>

namespace FUI::OuroborosSpellArchiveUI
{
    namespace {
        namespace Archive = OuroborosSpellArchive;
        std::atomic<bool> open{}, request{}, closeRequested{};
        bool archiveMode{}, submitted{}, forgetChoice{};
        std::uint32_t selectedID{};
        std::string selectedName, message;
        std::size_t page{};
        std::vector<Archive::Row> rows;
        constexpr auto popup = "##ouroboros_spell_archive";
        constexpr ImU32 ivory = IM_COL32(234,229,221,255), muted = IM_COL32(180,176,180,255);
        void Start(bool archive)
        {
            if (IsOpen()) return;
            Archive::TakeResult();
            archiveMode = archive; submitted = forgetChoice = false; page = 0; message.clear();
            rows = archive ? Archive::Snapshot() : std::vector<Archive::Row>{};
            closeRequested.store(false); open.store(true); request.store(true);
        }
        // Source17 is passive chrome only. Rows, native form models, plugin
        // availability, focus and restore transactions remain live owners.
        void Archive62(const ImVec2& display)
        {
            namespace W=OuroborosConceptWorld62;
            const auto layout=W::Fit(display.x,display.y,17);const float a=layout.scale*W::K;
            auto*dl=ImGui::GetWindowDrawList();
            for(int i=0;i<3;++i)W::ReferenceWell(dl,layout,{459,349+i*89.f,755,89});
            W::ReferenceWell(dl,layout,{800,632,104,41});
            W::Mesh(dl,layout,"17_Forgotten_Spells",W::Data::Archive);
            ImGui::PushFont(UIRoot::ReferenceFont(),Theme::SnapAbs(25*a));
            auto text=[&](const std::string& value,float x,float y,float width,float height,float size,bool center=false){
                auto*font=UIRoot::ReferenceFont();const float px=Theme::SnapAbs(size*a),maximum=width*a;
                std::string rendered=value;const char*end=nullptr;const float measured=font->CalcTextSizeA(px,FLT_MAX,0,value.c_str()).x;
                if(measured>maximum){const float dots=font->CalcTextSizeA(px,FLT_MAX,0,"…").x;font->CalcTextSizeA(px,(std::max)(1.f,maximum-dots),0,value.c_str(),nullptr,&end);if(end)rendered=value.substr(0,end-value.c_str())+"…";}
                const auto at=W::Point(layout,x,y);const float actual=font->CalcTextSizeA(px,FLT_MAX,0,rendered.c_str()).x;
                dl->PushClipRect(at,{at.x+maximum,at.y+height*a},true);Theme::TextOutlined(dl,{at.x+(center?(maximum-actual)*.5f:0),at.y},ivory,rendered.c_str(),px);dl->PopClipRect();
                if(measured>maximum&&ImGui::IsMouseHoveringRect(at,{at.x+maximum,at.y+height*a}))ImGui::SetTooltip("%s",value.c_str());
            };
            auto button=[&](const char*id,const char*label,float x,float y,float w,float h,bool frame){
                const auto b=W::Screen(layout,{x,y,w,h});ImGui::SetCursorScreenPos({b.x,b.y});
                const bool pressed=ImGui::InvisibleButton(id,{b.w,b.h},ImGuiButtonFlags_EnableNav);
                if(frame){
                    const bool focused=ImGui::IsItemHovered()||ImGui::IsItemFocused();
                    const W::Rect source{1001,focused?370.f:459.f,199,42};
                    if(std::string(label)=="RESTORE")W::Patch(dl,"17_Forgotten_Spells",source,b);
                    else {W::ReferenceMaterial(dl,"06_Journal",{600,680,250,60},b,a);W::Selection(dl,"17_Forgotten_Spells",source,{1028,source.y+9,143,24},b);text(label,x+6,y+7,w-12,h-7,25,true);}
                }
                return pressed;
            };
            constexpr std::size_t capacity=3;const std::size_t pages=(std::max)(std::size_t{1},(rows.size()+capacity-1)/capacity);page=(std::min)(page,pages-1);
            if(rows.empty())text("No forgotten spells in this save.",475,445,720,50,28,true);
            ImGui::BeginDisabled(submitted);
            for(std::size_t i=page*capacity;i<rows.size()&&i<(page+1)*capacity;++i){
                const auto&row=rows[i];const float y=349+89.f*static_cast<float>(i-page*capacity);ImGui::PushID(static_cast<int>(i));
                W::MeshWithin(dl,"17_Forgotten_Spells",{459,438,755,89},W::Screen(layout,{459,y,755,89}),W::Data::ArchiveRow);
                if(auto*form=RE::TESForm::LookupByID(row.entry.formID))if(auto*object=IconCache::MagicDisplayObject(form)){
                    auto*cache=IconCache::GetSingleton();cache->Prefetch(object);const auto*icon=cache->Get(object);
                    if(icon&&icon->srv&&icon->w>0&&icon->h>0){const auto d=W::Screen(layout,{491,y+10,66,62});const float fit=(std::min)(d.w/icon->w,d.h/icon->h),w=icon->w*fit,h=icon->h*fit;const ImVec2 at{d.x+(d.w-w)*.5f,d.y+(d.h-h)*.5f};dl->AddImage(reinterpret_cast<ImTextureID>(icon->srv),at,{at.x+w,at.y+h});}
                }
                int sourceRow=-1;constexpr const char* sourceNames[]={"Candlelight","Oakflesh","Bound Sword"};for(int j=0;j<3;++j)if(row.entry.name==sourceNames[j])sourceRow=j;
                if(sourceRow>=0)W::Patch(dl,"17_Forgotten_Spells",{593,359+89.f*sourceRow,392,38},W::Screen(layout,{593,y+10,392,38}));
                else text(row.entry.name,593,y+10,392,38,28);
                if(row.available&&row.entry.plugin=="Skyrim.esm")W::Patch(dl,"17_Forgotten_Spells",{593,397,392,28},W::Screen(layout,{593,y+48,392,28}));
                else text(row.entry.plugin+(row.available?"":" / unavailable"),593,y+48,392,28,22);
                ImGui::BeginDisabled(!row.available);if(button("##restore_spell",row.known?"KNOWN AGAIN":"RESTORE",1001,y+22,199,42,true)){
                    submitted=Archive::QueueRestore(row.entry);if(!submitted)message="The spell cannot be restored right now.";
                }ImGui::EndDisabled();ImGui::PopID();
            }ImGui::EndDisabled();
            ImGui::BeginDisabled(pages==1||submitted);
            if(button("##archive_previous","<",747,630,40,39,false))page=(page+pages-1)%pages;
            if(button("##archive_next",">",897,630,40,39,false))page=(page+1)%pages;
            ImGui::EndDisabled();text(std::to_string(page+1)+" / "+std::to_string(pages),791,633,104,40,29,true);
            if(button("##archive_close","CLOSE",740,672,196,43,false)){Close();ImGui::CloseCurrentPopup();}
            if(!UIRoot::GamepadInputActive()){
                W::ReferenceWell(dl,layout,{587,727,514,48});
                text("Enter Select    Esc Close    Arrows Navigate",587,739,514,35,22,true);
            }
            if(submitted||!message.empty())text(submitted?"Restoring...":message,475,610,720,25,18,true);
            ImGui::PopFont();
        }

    }
    bool IsOpen() { return open.load(); }
    bool IsConfirmationOpen() { return IsOpen() && !archiveMode; }
    bool Close()
    {
        if (!open.exchange(false)) return false;
        request.store(false); closeRequested.store(true); Archive::CancelPending(); return true;
    }
    void ConfirmForget(std::uint32_t id, const char* name)
    {
        if (IsOpen() || Archive::Busy()) return;
        selectedID = id; selectedName = name ? name : "Spell"; Start(false);
    }
    void OpenArchive() { if (!Archive::Busy()) Start(true); }
    void DrawPopup()
    {
        if (request.exchange(false)) ImGui::OpenPopup(popup);
        if (submitted) {
            const auto result = Archive::TakeResult();
            if (result != Archive::Result::pending) {
                submitted = false;
                if (result == Archive::Result::forgotten) {
                    OuroborosSpellPreview::Select(nullptr); Close();
                } else if (result == Archive::Result::restored) {
                    rows = Archive::Snapshot(); message = "Spell restored.";
                } else if (result == Archive::Result::full) message = "Restore a spell first. Forgotten spells is full.";
                else if (result != Archive::Result::none) message = archiveMode ? "Restoration failed. This recovery entry is still available." : "This spell could not be forgotten.";
            }
        }
        const auto display = ImGui::GetIO().DisplaySize;
        const float s=archiveMode?(std::min)(display.x/1672.f,display.y/941.f):(std::min)({display.x/820.f,display.y/680.f,display.y/1080.f,2.f});
        const float w=archiveMode?854.f:760.f,h=archiveMode?611.f:354.f;
        ImGui::SetNextWindowPos({display.x*.5f,display.y*.5f+(archiveMode?11*s:0)},ImGuiCond_Always,{.5f,.5f});
        ImGui::SetNextWindowSize({w*s,h*s},ImGuiCond_Always);
        ImGui::PushStyleVar(ImGuiStyleVar_WindowPadding,{0,0});
        if (ImGui::BeginPopupModal(popup,nullptr,ImGuiWindowFlags_NoDecoration|ImGuiWindowFlags_NoMove|
            ImGuiWindowFlags_NoSavedSettings|ImGuiWindowFlags_NoBackground|ImGuiWindowFlags_NoScrollbar|ImGuiWindowFlags_NoScrollWithMouse)) {
            UIRoot::NoteOverlayRect();
            if (closeRequested.exchange(false) || ImGui::IsKeyPressed(ImGuiKey_Escape,false)) {
                Close(); closeRequested.store(false); ImGui::CloseCurrentPopup();
            } else {
                const auto p = ImGui::GetWindowPos(); auto* dl = ImGui::GetWindowDrawList();
                const ImVec2 lo(p.x+25*s,p.y+20*s),hi(p.x+(w-25)*s,p.y+(h-20)*s);
                if(archiveMode){Archive62(display);}
                else {
                OuroborosConceptModal62::Draw(dl,{lo.x,lo.y,hi.x-lo.x,hi.y-lo.y},s);
                ImGui::PushFont(UIRoot::ReferenceFont(),Theme::SnapAbs(18*s));
                auto text = [&](const std::string& value,float x,float y,float size,float width,ImU32 colour,bool center=false) {
                    const float px = Theme::SnapAbs(size*s);
                    const float measured = Theme::TrackedSize(value.c_str(),px,0).x;
                    const float fit = (std::min)(px,px*width*s/(std::max)(1.f,measured));
                    const float tw = Theme::TrackedSize(value.c_str(),fit,0).x;
                    const ImVec2 start(p.x+x*s+(center?(width*s-tw)*.5f:0),p.y+y*s);
                    dl->PushClipRect({p.x+x*s,p.y+y*s},{p.x+(x+width)*s,p.y+(y+size+7)*s},true);
                    Theme::TextOutlined(dl,start,colour,value.c_str(),fit); dl->PopClipRect();
                };
                auto button = [&](const char* id,const char* label,float x,float y,float width,bool active=false) {
                    const ImVec2 a(p.x+x*s,p.y+y*s),b(a.x+width*s,a.y+36*s);
                    ImGui::SetCursorScreenPos(a);
                    const bool click = ImGui::InvisibleButton(id,{width*s,36*s},ImGuiButtonFlags_EnableNav);
                    Theme::RasterPlaque(dl,a,b,active,ImGui::IsItemHovered()||ImGui::IsItemFocused(),ImGui::IsItemActive());
                    text(label,x,y+8,17,width,ivory,true); return click;
                };
                text(archiveMode?"FORGOTTEN SPELLS":"FORGET THIS SPELL?",58,43,28,644,ivory,true);
                if (!archiveMode) {
                    text(selectedName,58,99,27,644,ivory,true);
                    text("You can bring it back from Forgotten spells.",58,150,18,644,muted,true);
                    text("Your favourite setting will be kept for restoration.",58,179,16,644,muted,true);
                    if (!submitted && (ImGui::IsKeyPressed(ImGuiKey_Tab,false) || ImGui::IsKeyPressed(ImGuiKey_LeftArrow,false) ||
                        ImGui::IsKeyPressed(ImGuiKey_RightArrow,false))) forgetChoice = !forgetChoice;
                    const bool enter = !submitted && ImGui::IsKeyPressed(ImGuiKey_Enter,false);
                    const bool keep = button("##keep_spell","KEEP",179,252,186,!forgetChoice);
                    ImGui::BeginDisabled(submitted);
                    const bool forget = button("##forget_spell","FORGET",395,252,186,forgetChoice);
                    ImGui::EndDisabled();
                    if (keep || (enter && !forgetChoice)) { Close(); ImGui::CloseCurrentPopup(); }
                    else if (forget || (enter && forgetChoice)) {
                        submitted = Archive::QueueForget(selectedID);
                        if (!submitted) message = "This spell is no longer available to forget.";
                    }
                    text(submitted?"Forgetting...":message,58,310,14,644,muted,true);
                } else {
                    text("Restore a spell and its previous favourite status.",58,86,17,644,muted,true);
                    const std::size_t pages = (std::max)(std::size_t{1},(rows.size()+5)/6);
                    page = (std::min)(page,pages-1);
                    if (rows.empty()) text("No forgotten spells in this save.",58,260,20,644,muted,true);
                    ImGui::BeginDisabled(submitted);
                    for (std::size_t i=page*6;i<rows.size()&&i<(page+1)*6;++i) {
                        const auto& row = rows[i]; const float y = 126+60.f*static_cast<float>(i-page*6);
                        ImGui::PushID(static_cast<int>(i));
                        text(row.entry.name,62,y,22,438,ivory);
                        text(row.entry.plugin+(row.available?"":"  /  source unavailable"),62,y+27,13,438,muted);
                        ImGui::BeginDisabled(!row.available);
                        if (button("##restore_spell",row.known?"KNOWN AGAIN":"RESTORE",530,y+6,164)) {
                            submitted = Archive::QueueRestore(row.entry);
                            if (!submitted) message = "The spell cannot be restored right now.";
                        }
                        ImGui::EndDisabled(); ImGui::PopID();
                    }
                    ImGui::EndDisabled();
                    ImGui::BeginDisabled(pages==1 || submitted);
                    if (button("##archive_previous","<",62,503,60)) page=(page+pages-1)%pages;
                    if (button("##archive_next",">",638,503,60)) page=(page+1)%pages;
                    ImGui::EndDisabled();
                    text(std::to_string(page+1)+" / "+std::to_string(pages),145,511,16,470,muted,true);
                    if (button("##archive_close","CLOSE",290,554,180)) { Close(); ImGui::CloseCurrentPopup(); }
                    text(submitted?"Restoring...":message,130,484,13,500,muted,true);
                }
                ImGui::PopFont();
                }
            }
            ImGui::EndPopup();
        }
        ImGui::PopStyleVar();
    }
}
