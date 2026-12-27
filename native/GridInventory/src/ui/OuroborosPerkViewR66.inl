// R66 recoverable-source implementation. This is a fresh reconstruction of
// the lost R66 visual patch, not a byte-for-byte copy of that missing archive.
// The protected HUD is never written to by this view.
namespace {
    namespace R66 = OuroborosPerkR66;
    struct R66TreeState {
        int selectionIndex{2}; // initially Destruction
        int loaded{-1};
        RE::FormID selected{};
        std::vector<RE::BGSSkillPerkTreeNode*> nodes;
        std::vector<Model::Point> authored;
        std::vector<std::pair<std::size_t,std::size_t>> links;
        Model::Camera camera;
        float carouselDrift{};
        int group{-1};
        int previousGroup{-1};
        float backgroundFade{1.f};
    };
    R66TreeState& R66State(){static R66TreeState state;return state;}

    const IconCache::Icon* R66Backdrop(int group)
    {
        static std::array<IconCache::Icon,3> textures{};
        static std::array<bool,3> tried{};
        group=std::clamp(group,0,2);
        if(!tried[group]) {
            tried[group]=true;
            const char* files[]={
                "Data\\SKSE\\Plugins\\GridInventory_ink\\r66\\perks\\perk-bg-mage-r66.png",
                "Data\\SKSE\\Plugins\\GridInventory_ink\\r66\\perks\\perk-bg-warrior-r66.png",
                "Data\\SKSE\\Plugins\\GridInventory_ink\\r66\\perks\\perk-bg-thief-r66.png"};
            IconCache::LoadPngTexture(files[group],textures[group],false,nullptr,
                OuroborosTextureMetrics::UploadLimit(files[group],ImGui::GetIO().DisplaySize.x));
        }
        return textures[group].srv?&textures[group]:nullptr;
    }
    const IconCache::Icon* R66TooltipTexture(R66::Rarity tier)
    {
        static std::array<IconCache::Icon,4> textures{};
        static std::array<bool,4> tried{};
        const int i=static_cast<int>(tier);
        if(!tried[i]){
            tried[i]=true;
            const char* files[]={
                "Data\\SKSE\\Plugins\\GridInventory_ink\\concepts-r63\\tooltips\\common.png",
                "Data\\SKSE\\Plugins\\GridInventory_ink\\concepts-r63\\tooltips\\uncommon.png",
                "Data\\SKSE\\Plugins\\GridInventory_ink\\concepts-r63\\tooltips\\rare.png",
                "Data\\SKSE\\Plugins\\GridInventory_ink\\concepts-r63\\tooltips\\exquisite.png"};
            IconCache::LoadPngTexture(files[i],textures[i],false,nullptr,
                OuroborosTextureMetrics::UploadLimit(files[i],ImGui::GetIO().DisplaySize.x));
        }
        return textures[i].srv?&textures[i]:nullptr;
    }
    void R66NineSlice(ImDrawList* dl,Rect r,R66::Rarity tier,float s)
    {
        // Inventory's *unchanged* source image is sampled at the border only.
        // The baked example inventory item is deliberately not brought across.
        dl->AddRectFilled({r.x,r.y},{r.Right(),r.Bottom()},IM_COL32(13,16,20,238),5*s);
        const auto* image=R66TooltipTexture(tier);if(!image)return;
        const ImTextureID t=reinterpret_cast<ImTextureID>(image->srv);
        constexpr float sw=1536.f,sh=1152.f;
        const float edgeX=std::min(42.f*s,r.w*.19f),edgeY=std::min(33.f*s,r.h*.23f);
        const float x[4]={r.x,r.x+edgeX,r.Right()-edgeX,r.Right()};
        const float y[4]={r.y,r.y+edgeY,r.Bottom()-edgeY,r.Bottom()};
        // All eight slices sample the REAL metallic plate border at original
        // source coordinates. In particular, the centre top sample is y=125:
        // sampling the image's black outer margin would erase the silver rail.
        for(int a=0;a<3;++a)for(int b=0;b<3;++b){
            if(a==1&&b==1)continue; // do not transfer baked ring/item text
            float u0=0,u1=0,v0=0,v1=0;
            if(a==0){u0=78;u1=192;}
            if(a==1){u0=218;u1=1188;}
            if(a==2){u0=1218;u1=1329;}
            if(b==0){v0=119;v1=233;}
            if(b==1){v0=254;v1=842;}
            if(b==2){v0=850;v1=981;}
            if(a==1&&b==0){v0=129;v1=160;}
            if(a==1&&b==2){v0=948;v1=976;}
            if(a==0&&b==1){u0=78;u1=112;}
            if(a==2&&b==1){u0=1298;u1=1329;}
            dl->AddImage(t,{x[a],y[b]},{x[a+1],y[b+1]},
                {u0/sw,v0/sh},{u1/sw,v1/sh});
        }
        dl->AddRect({r.x+edgeX*.60f,r.y+edgeY*.63f},
            {r.Right()-edgeX*.60f,r.Bottom()-edgeY*.63f},
            IM_COL32(174,176,176,110),4*s,0,.6f*s);
    }
    float R66MinRequirement(RE::PlayerCharacter* player,RE::BGSPerk* perk,RE::ActorValue av)
    {
        if(!perk)return 0.f;
        float target=0.f;
        for(const auto& group:Requirements(player,perk))for(const auto& requirement:group)
            if(requirement.progress && requirement.label==SkillName(av))
                target=std::max(target,requirement.target);
        return target;
    }
    const IconCache::Icon* R66HudFrame()
    {
        static IconCache::Icon image{};
        static bool tried=false;
        if(!tried){
            tried=true;
            constexpr const char* file=
                "Data\\SKSE\\Plugins\\GridInventory_ink\\r79\\perk-vitals-frame.png";
            IconCache::LoadPngTexture(file,image,false,nullptr,
                OuroborosTextureMetrics::UploadLimit(file,ImGui::GetIO().DisplaySize.x));
        }
        return image.srv?&image:nullptr;
    }
    void R66Vitals(ImDrawList* dl,RE::PlayerCharacter* player,
                   const OuroborosLayout::Layout& reference,float s)
    {
        constexpr std::array<RE::ActorValue,3> av={RE::ActorValue::kHealth,
            RE::ActorValue::kMagicka,RE::ActorValue::kStamina};
        constexpr const char* names[]={"HEALTH","MAGICKA","STAMINA"};
        constexpr ImU32 colours[]={IM_COL32(148,28,35,255),IM_COL32(59,115,190,255),IM_COL32(55,133,77,255)};
        const auto* frame=R66HudFrame();
        // R79 is the approved silver finish of this exact 2048x1122 layout.
        // Its physical 1695x928 canvas and any GPU downsample keep the same
        // normalized coordinates; do not gate the chrome on upload dimensions.
        const bool has=frame&&frame->w>0&&frame->h>0;
        const ImTextureID texture=has?reinterpret_cast<ImTextureID>(frame->srv):ImTextureID{};
        for(int i=0;i<3;++i){
            const Rect slot=OuroborosConceptWorld62::Screen(reference,{293.f+i*363.f,792.f,346.f,87.f});
            const float current=std::max(0.f,player->GetActorValue(av[i]));
            const float maximum=std::max(1.f,player->GetBaseActorValue(av[i]));
            const float f=std::clamp(current/maximum,0.f,1.f);
            const Rect bar{slot.x+12*s,slot.y+31*s,slot.w-24*s,25*s};
            dl->AddRectFilled({bar.x+2*s,bar.y+6*s},{bar.x+2*s+(bar.w-4*s)*f,bar.Bottom()-6*s},colours[i],3*s);
            if(has){
                const float sourceY=i==0?182.f:i==1?352.f:502.f;
                dl->AddImage(texture,{bar.x,bar.y},{bar.Right(),bar.Bottom()},
                    {470.f/2048.f,sourceY/1122.f},{1630.f/2048.f,(sourceY+123)/1122.f});
            }else{
                dl->AddRect({bar.x,bar.y},{bar.Right(),bar.Bottom()},IM_COL32(192,195,196,225),2*s,0,1*s);
            }
            char number[48];std::snprintf(number,sizeof(number),"%.0f / %.0f",current,maximum);
            FitLabel(dl,{slot.x+5*s,slot.y+3*s,slot.w*.58f,25*s},names[i],18*s,kSilver);
            FitLabel(dl,{slot.x+slot.w*.49f,slot.y+3*s,slot.w*.51f,25*s},number,18*s,kSilver);
        }
    }
    void R66Populate(RE::ActorValue av,R66TreeState& state)
    {
        state.nodes=CollectPerkNodes(av);state.authored.clear();state.links.clear();state.camera.Reset();state.selected=0;
        std::unordered_map<RE::BGSSkillPerkTreeNode*,std::size_t> indexed;
        for(std::size_t i=0;i<state.nodes.size();++i){
            auto* node=state.nodes[i]; indexed[node]=i;
            state.authored.push_back(Model::Authored(node->perkGridX,node->perkGridY,
                 node->horizontalPosition,node->verticalPosition));
        }
        for(std::size_t i=0;i<state.nodes.size();++i){
            std::vector<RE::BGSSkillPerkTreeNode*> work;
            for(auto* child:state.nodes[i]->children)work.push_back(child);
            std::unordered_set<RE::BGSSkillPerkTreeNode*> seen;
            while(!work.empty()&&seen.size()<4096){
                auto* next=work.back();work.pop_back();
                if(!next||!seen.insert(next).second)continue;
                if(const auto iter=indexed.find(next);iter!=indexed.end()){
                    if(iter->second!=i)state.links.emplace_back(i,iter->second);
                }else for(auto* child:next->children)work.push_back(child);
            }
        }
        std::sort(state.links.begin(),state.links.end());
        state.links.erase(std::unique(state.links.begin(),state.links.end()),state.links.end());
        if(!state.nodes.empty())state.selected=state.nodes.front()->perk->GetFormID();
    }
    void DrawSkillsR66(const OuroborosLayout::Layout& reference,RE::PlayerCharacter* player)
    {
        const float s=reference.scale*OuroborosConceptWorld62::K;
        auto* dl=ImGui::GetWindowDrawList();
        auto& state=R66State();
        if(g_resetSkills.exchange(false))state=R66TreeState{};
        const bool interactive=!UIRoot::HasBlockingWindow()&&!UIRoot::TransitionBusy()&&!UIRoot::IsTextInputActive();
        if(interactive){
            int step=g_skillStep.exchange(0);
            if(ImGui::IsKeyPressed(ImGuiKey_LeftArrow,false))--step;
            if(ImGui::IsKeyPressed(ImGuiKey_RightArrow,false))++step;
            if(step!=0) {
                state.selectionIndex=R66::Wrap(state.selectionIndex+step);
                state.carouselDrift=std::clamp(state.carouselDrift-static_cast<float>(step),-3.f,3.f);
                Sfx::PageClick();
            }
        } else g_skillStep.store(0);
        const int index=R66::CarouselOrder[state.selectionIndex];
        const auto skill=kSkills[index];
        const int group=state.selectionIndex<6?0:(state.selectionIndex<12?1:2);
        if(state.group!=group){
            state.previousGroup=state.group;
            state.group=group;
            state.backgroundFade=state.previousGroup>=0?0.f:1.f;
        }
        state.backgroundFade=R66::Smooth(state.backgroundFade,1.f,ImGui::GetIO().DeltaTime,3.8f);
        state.carouselDrift=R66::Smooth(state.carouselDrift,0.f,ImGui::GetIO().DeltaTime,11.f);
        const Rect back=OuroborosConceptWorld62::Screen(reference,{0,90,1672,795});
        const auto backdrop=[&](int which,float opacity){
            if(const auto* sky=R66Backdrop(which)){
                dl->AddImage(reinterpret_cast<ImTextureID>(sky->srv),{back.x,back.y},
                    {back.Right(),back.Bottom()},{0,0},{1,1},
                    IM_COL32(226,231,239,static_cast<int>(178*std::clamp(opacity,0.f,1.f))));
                return true;
            }
            return false;
        };
        if(state.previousGroup>=0&&state.previousGroup!=group&&state.backgroundFade<.999f)
            backdrop(state.previousGroup,1.f-state.backgroundFade);
        if(!backdrop(group,state.backgroundFade))
            OuroborosConstellationArt::Sky(dl,back,static_cast<float>(ImGui::GetTime()));
        dl->AddRectFilledMultiColor({back.x,back.y},{back.Right(),back.Bottom()},
            IM_COL32(10,13,18,160),IM_COL32(10,13,18,160),IM_COL32(11,14,18,176),IM_COL32(11,14,18,176));
        // Top carousel: real names only. No guardian labels and no prompts.
        const Rect rail=OuroborosConceptWorld62::Screen(reference,{215,98,1242,98});
        const float mx=rail.x+rail.w*.5f;
        const float y=rail.y+44*s;
        dl->AddLine({rail.x,rail.y+64*s},{rail.Right(),rail.y+64*s},IM_COL32(180,181,180,175),1.6f*s);
        dl->AddLine({rail.x+10*s,rail.y+67*s},{rail.Right()-10*s,rail.y+67*s},IM_COL32(79,82,84,190),1*s);
        for(int j=-3;j<=3;++j){
            const int ci=R66::Wrap(state.selectionIndex+j);
            const int si=R66::CarouselOrder[ci];
            const float px=mx+(j+state.carouselDrift)*164*s,py=y+(j?6*s:0);
            const float radius=j?5*s:8*s;
            dl->AddCircleFilled({px,rail.y+66*s},radius,IM_COL32(22,25,27,230),16);
            dl->AddCircle({px,rail.y+66*s},radius,IM_COL32(170,178,179,j?145:250),24,(j?1.3f:2.3f)*s);
            const Rect label{px-(j?77:98)*s,py-(j?12:18)*s,(j?154:196)*s,33*s};
            FitLabel(dl,label,SkillName(kSkills[si]),(j?20.f:29.f)*s,
                    j?kMuted:kSilver);
            if(j==0){
                dl->AddLine({px-103*s,rail.y+10*s},{px-50*s,rail.y+10*s},IM_COL32(180,190,193,140),1.2f*s);
                dl->AddLine({px+50*s,rail.y+10*s},{px+103*s,rail.y+10*s},IM_COL32(180,190,193,140),1.2f*s);
            }
        }
        if(state.loaded!=state.selectionIndex){
            R66Populate(skill,state);state.loaded=state.selectionIndex;
        }
        const Rect viewport=OuroborosConceptWorld62::Screen(reference,{136,214,1400,523});
        const ImVec2 centre{viewport.x+viewport.w*.5f,viewport.y+viewport.h*.5f};
        const auto fitted=Model::Fit(state.authored,{-viewport.w*.5f+124*s,-viewport.h*.5f+72*s,
                viewport.w-248*s,viewport.h-145*s});
        std::size_t selectedIndex=0;
        for(std::size_t i=0;i<state.nodes.size();++i)
            if(state.nodes[i]->perk->GetFormID()==state.selected){selectedIndex=i;break;}
        if(interactive&&!state.nodes.empty()){
            for(const auto [key,d]:std::array<std::pair<ImGuiKey,Model::Point>,6>{{
                {ImGuiKey_UpArrow,{0,-1}},{ImGuiKey_DownArrow,{0,1}},
                {ImGuiKey_GamepadLStickLeft,{-1,0}},{ImGuiKey_GamepadLStickRight,{1,0}},
                {ImGuiKey_GamepadLStickUp,{0,-1}},{ImGuiKey_GamepadLStickDown,{0,1}}}}){
                if(ImGui::IsKeyPressed(key,false)){
                    selectedIndex=OuroborosPerkRules::Neighbour(fitted,selectedIndex,d);
                    state.selected=state.nodes[selectedIndex]->perk->GetFormID();
                    OuroborosPerkRules::Reveal(state.camera,fitted[selectedIndex],viewport.w,viewport.h,46*s);
                }
            }
        }
        state.camera.Step(ImGui::GetIO().DeltaTime*OuroborosAnimationTiming::InventorySpeed);
        std::vector<ImVec2> positions;
        positions.reserve(fitted.size());
        for(const auto p:fitted){const auto v=state.camera.Map(p,{centre.x,centre.y});positions.push_back({v.x,v.y});}
        if(const auto bought=Progression::TakePurchasedPerk()){
            g_unlockPulsePerk=bought;g_unlockPulseAt=OuroborosAnimationTiming::InventoryClock(ImGui::GetTime());
        }
        const float age=static_cast<float>(OuroborosAnimationTiming::InventoryClock(ImGui::GetTime())-g_unlockPulseAt);
        dl->PushClipRect({viewport.x,viewport.y},{viewport.Right(),viewport.Bottom()},true);
        // The NIF's ACTUAL installed constellation texel colours are respected.
        // Do not invent a perk icon atlas or assume a vanilla formation.
        const auto artCentre=state.camera.Map({0,0},{centre.x,centre.y});
        const Rect symbol{artCentre.x-viewport.w*.44f*state.camera.zoom,
            artCentre.y-viewport.h*.48f*state.camera.zoom,
            viewport.w*.88f*state.camera.zoom,viewport.h*.96f*state.camera.zoom};
        OuroborosConstellationArt::Draw(dl,skill,symbol,.68f);
        for(const auto [a,b]:state.links){
            if(a>=positions.size()||b>=positions.size())continue;
            const bool learnedA=OwnedRanks(player,state.nodes[a]->perk)>0;
            const bool learnedB=OwnedRanks(player,state.nodes[b]->perk)>0;
            OuroborosStars::Connection(dl,positions[a],positions[b],s,learnedA&&learnedB,learnedA,
                (state.nodes[b]->perk->GetFormID()==g_unlockPulsePerk)?Model::UnlockBeam(age):Model::BeamPhase{});
        }
        RE::BGSPerk* base=nullptr;
        ImVec2 selectedPos=centre;
        float selectedRadius=15*s;
        for(std::size_t i=0;i<state.nodes.size();++i){
            const auto pos=positions[i];auto* perk=state.nodes[i]->perk;
            const bool focused=perk->GetFormID()==state.selected;
            if(focused){base=perk;selectedPos=pos;}
            const float radius=(focused?17.f:12.f)*s;
            if(focused)selectedRadius=radius;
            if(pos.x<viewport.x-30*s||pos.x>viewport.Right()+30*s||pos.y<viewport.y-30*s||pos.y>viewport.Bottom()+30*s)continue;
            const bool learned=OwnedRanks(player,perk)>0;
            const auto* next=NextRank(player,perk);
            const bool can=next&&player->GetGameStatsData().perkCount>0&&next->perkConditions.IsTrue(player,player);
            const ImU32 colour=learned?IM_COL32(205,229,249,255):can?IM_COL32(150,190,213,255):IM_COL32(121,130,141,240);
            const auto mouse=ImGui::GetIO().MousePos;
            const bool hovered=interactive&&ImGui::IsMouseHoveringRect({viewport.x,viewport.y},{viewport.Right(),viewport.Bottom()})&&
                 std::hypot(mouse.x-pos.x,mouse.y-pos.y)<=radius+8*s;
            if(hovered&&ImGui::IsMouseClicked(ImGuiMouseButton_Left)){
                state.selected=perk->GetFormID();selectedIndex=i;selectedPos=pos;base=perk;Sfx::PageClick();
            }
            OuroborosStars::Draw(dl,pos,radius,colour,
                static_cast<float>(OuroborosAnimationTiming::InventoryClock(ImGui::GetTime())),
                perk->GetFormID(),learned,focused,hovered);
            if(perk->GetFormID()==g_unlockPulsePerk && age<2.6f)
                OuroborosStars::Halo(dl,pos,36*s,IM_COL32(188,225,250,255),(2.6f-age)*1.3f);
        }
        dl->PopClipRect();
        if(state.nodes.empty())FitLabel(dl,{viewport.x+36*s,centre.y-20*s,viewport.w-72*s,40*s},
            "No perk tree in the installed records",22*s,kMuted);
        // Selected perk's tiers are drawn using the original Inventory frame
        // PNGs by sampling only the decorative border. Tooltip placement is
        // calculated after text measurement, and cannot cover the top rail/HUD.
        if(base){
            auto*next=NextRank(player,base);auto* shown=next?next:base;
            bool terminal=true;
            if(selectedIndex<state.nodes.size())for(auto* child:state.nodes[selectedIndex]->children)
                if(child&&child->perk){terminal=false;break;}
            const float required=R66MinRequirement(player,shown,skill);
            const auto tier=R66::Tier(required,terminal);
            const std::string description=Description(shown,shown);
            auto* font=UIRoot::ReferenceFont();
            const float typeSize=17*s;
            const float measuredDesc=font->CalcTextSizeA(typeSize,FLT_MAX,285*s,
                  description.c_str()).y;
            const float cardW=355*s,cardH=std::clamp(139*s+measuredDesc,215*s,334*s);
            const Rect safe=OuroborosConceptWorld62::Screen(reference,{48,199,1575,572});
            const Rect railBounds=OuroborosConceptWorld62::Screen(reference,{213,96,1246,103});
            const Rect hudBounds=OuroborosConceptWorld62::Screen(reference,{280,780,1115,105});
            const auto placed=R66::Place(selectedPos.x,selectedPos.y,selectedRadius,
                 cardW,cardH,{safe.x,safe.y,safe.w,safe.h},
                 {railBounds.x,railBounds.y,railBounds.w,railBounds.h},
                 {hudBounds.x,hudBounds.y,hudBounds.w,hudBounds.h});
            const Rect box{placed.rect.x,placed.rect.y,placed.rect.w,placed.rect.h};
            R66NineSlice(dl,box,tier,s);
            const float inset=36*s;
            FitLabel(dl,{box.x+inset,box.y+29*s,box.w-2*inset,35*s},shown->GetName(),26*s,kSilver);
            char counter[96];std::snprintf(counter,sizeof(counter),"%d / %d ranks    %s",
                      OwnedRanks(player,base),RankCount(base),R66::TierName(tier));
            FitLabel(dl,{box.x+inset,box.y+67*s,box.w-2*inset,25*s},counter,15*s,kSilver);
            const Rect prose{box.x+inset,box.y+105*s,box.w-inset*2,box.h-141*s};
            dl->PushClipRect({prose.x,prose.y},{prose.Right(),prose.Bottom()},true);
            dl->AddText(font,typeSize,{prose.x,prose.y},kSilver,description.c_str(),nullptr,prose.w);
            dl->PopClipRect();
            const bool can=next&&!Progression::Busy()&&player->GetGameStatsData().perkCount>0&&
                 next->perkConditions.IsTrue(player,player);
            if(interactive&&can&&ImGui::IsKeyPressed(ImGuiKey_Enter,false))ConfirmPerk(next,base);
        }
        R66Vitals(dl,player,reference,s);
    }
}
