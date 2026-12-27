int main(){
 namespace P=FUI::OuroborosPages;
 ImGui::CreateContext();auto&io=ImGui::GetIO();io.IniFilename=nullptr;io.DisplaySize={2560,1440};io.DeltaTime=1.f/60;
 io.Fonts->AddFontDefault();unsigned char* pixels;int w,h;io.Fonts->GetTexDataAsRGBA32(&pixels,&w,&h);io.Fonts->SetTexID(1);
 FUI::UIRoot::font=io.Fonts->Fonts[0];FUI::OuroborosMenuTabs::page=FUI::OuroborosMenuTabs::Page::kSkills;
 std::array<RE::BGSPerk,14> perks;std::array<RE::BGSSkillPerkTreeNode,14> nodes;
 const char* names[]={"Novice Destruction","Apprentice Destruction","Adept Destruction","Expert Destruction","Master Destruction","Augmented Flames","Intense Flames","Augmented Frost","Deep Freeze","Augmented Shock","Disintegrate","Destruction Dual Casting","Impact","Rune Master"};
 const int x[]={0,0,0,0,0,-3,-3,-1,-1,2,2,3,4,1},y[]={0,1,3,5,7,2,5,2,6,2,6,1,3,2};
 for(int i=0;i<14;++i){perks[i].id=100+i;perks[i].name=names[i];RE::TESForm::forms[perks[i].id]=&perks[i];nodes[i].perk=&perks[i];nodes[i].horizontalPosition=float(x[i]);nodes[i].verticalPosition=float(y[i]);P::fixture.push_back(&nodes[i]);}
 for(auto [a,b]:std::array<std::pair<int,int>,13>{{{0,1},{1,2},{2,3},{3,4},{0,5},{5,6},{0,7},{7,8},{0,9},{9,10},{0,11},{11,12},{1,13}}})nodes[a].children.push_back(&nodes[b]);
 auto frame=[&]{FUI::UIRoot::blocked=P::PerkConfirmationOpen();ImGui::NewFrame();ImGui::SetNextWindowPos({0,0});ImGui::SetNextWindowSize(io.DisplaySize);ImGui::Begin("Native test",nullptr,ImGuiWindowFlags_NoDecoration);auto l=FUI::OuroborosLayout::Fit(io.DisplaySize.x,io.DisplaySize.y,12);FUI::Theme::scale=l.scale;P::DrawSkills(l);ImGui::End();ImGui::Render();auto*d=ImGui::GetDrawData();assert(d->Valid&&d->TotalVtxCount>0);for(auto*list:d->CmdLists)for(const auto&v:list->VtxBuffer)assert(std::isfinite(v.pos.x)&&std::isfinite(v.pos.y));};
 frame();io.AddKeyEvent(ImGuiKey_Enter,true);frame();assert(P::PerkConfirmationOpen()&&FUI::Progression::grants==0);
 frame();assert(FUI::Progression::grants==0); // held accept must not double-spend
 io.AddKeyEvent(ImGuiKey_Enter,false);frame();io.AddKeyEvent(ImGuiKey_Enter,true);frame();
 assert(FUI::Progression::grants==1&&!P::PerkConfirmationOpen());io.AddKeyEvent(ImGuiKey_Enter,false);frame();
 // All eighteen real skill routes render; there is no hard-coded three-tree page.
 for(int i=0;i<18;++i){FUI::UIRoot::blocked=false;P::StepSkill(1);frame();}
 assert(P::visitedSkills.size()==18);
 io.AddKeyEvent(ImGuiKey_UpArrow,true);frame();io.AddKeyEvent(ImGuiKey_UpArrow,false);frame();
 io.AddKeyEvent(ImGuiKey_Enter,true);frame();io.AddKeyEvent(ImGuiKey_Enter,false);frame();
 assert(P::ClosePerkConfirmation());frame();assert(FUI::Progression::grants==1&&!P::PerkConfirmationOpen());
 for(auto display:std::array<ImVec2,5>{{{1280,720},{1920,1080},{3440,1440},{3840,2160},{1600,1200}}}){io.DisplaySize=display;frame();}
 P::fixture.clear();P::ResetSkills();frame(); // empty/removed tree stays usable
 ImGui::DestroyContext();puts("Production perk draw: all 18 skills, real ImGui API, 14-node graph, keyboard confirmation/hold/cancel, empty tree and six aspect/resolution layouts passed");
}
