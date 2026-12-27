#include <RE/Skyrim.h>
#include <SKSE/SKSE.h>
#include <spdlog/sinks/basic_file_sink.h>
#include <Windows.h>
#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <memory>
#include <locale>
#include <mutex>
#include <optional>
#include <sstream>
#include <string>
#include <thread>
#include "PrismaUI_API.h"
#include "PresentationState.h"
#include "Portrait.h"
#include "../../GridInventory/src/ui/OuroborosMenuTheme.h"
namespace {
using namespace std::chrono_literals;
PRISMA_UI_API::IVPrismaUI1* api=nullptr;
std::atomic<PrismaView> view{0};
std::atomic_bool ready=false,game=false,gameTask=false,uiTask=false,dialogueOpen=false;
std::atomic_uint64_t epoch=1;
std::jthread poller;
struct Packet {bool open=false;std::uint64_t epoch=0,line=0,portrait=0;std::string name,text;};
std::mutex packetMutex;Packet packet;
struct Config {bool enabled=true,portrait=true,hideSubtitles=true;int cps=30;float width=58.f,bottom=7.f;} cfg;
std::uint64_t sequence=0,portraitToken=0;
RE::FormID portraitSpeaker=0;
std::chrono::steady_clock::time_point speakerSince{};
bool portraitQueued=false;
std::string previousText,lastKey,cachedPortrait;
std::uint64_t cachedPortraitToken=0;
bool wasOpen=false;
std::uint64_t lastCaptureEpoch=0;
struct NativeTextTarget {
 const char* menu; const char* path;
 bool speakerName=false;
};
constexpr std::array<NativeTextTarget,12> nativeText{{
 {"HUD Menu","_root.HUDMovieBaseInstance.SubtitleTextHolder"},
 {"HUD Menu","_root.HUDMovieBaseInstance.SubtitleText"},
 {"Dialogue Menu","_root.DialogueMenu_mc.SubtitleText"},
 {"Dialogue Menu","_root.DialogueMenu_mc.SubtitleTextHolder"},
 {"Dialogue Menu","_root.DialogueMenu.SubtitleText"},
 {"Dialogue Menu","_root.Menu_mc.SubtitleText"},
 {"Dialogue Menu","_root.SubtitleText"},
 {"Dialogue Menu","_root.DialogueMenu_mc.SubtitleTextHolder.textField"},
 {"Dialogue Menu","_root.DialogueMenu_mc.SpeakerName",true},
 {"Dialogue Menu","_root.DialogueMenu.SpeakerName",true},
 {"Dialogue Menu","_root.Menu_mc.SpeakerName",true},
 {"Dialogue Menu","_root.SpeakerName",true}
}};
std::string Json(const std::string& s) {
 std::string out="\"";constexpr char hex[]="0123456789abcdef";
 for(unsigned char c:s) {
  if(c=='"'||c=='\\'){out+='\\';out+=static_cast<char>(c);}
  else if(c<32){out+="\\u00";out+=hex[c>>4];out+=hex[c&15];}
  else out+=static_cast<char>(c);
 }
 return out+'"';
}
int Setting(const char* key,int fallback) {
 return static_cast<int>(GetPrivateProfileIntA("Dialogue",key,fallback,".\\Data\\SKSE\\Plugins\\OuroborosDialogue.ini"));
}
void ConfigRead() {
 cfg.enabled=Setting("Enabled",1)!=0;cfg.portrait=Setting("AutomaticPortrait",1)!=0;cfg.hideSubtitles=Setting("HideNativeSubtitles",1)!=0;
 cfg.cps=std::clamp(Setting("CharactersPerSecond",30),0,80);cfg.width=static_cast<float>(std::clamp(Setting("WidthPercent",58),40,66));cfg.bottom=static_cast<float>(std::clamp(Setting("BottomPercent",7),2,20));
}
RE::NiCamera* Camera(RE::NiAVObject* object,int depth=0) {
 if(!object || depth>6)return nullptr;
 if(auto* camera=netimmerse_cast<RE::NiCamera*>(object))return camera;
 if(auto* node=object->AsNode())for(auto& child:node->children)if(auto* found=Camera(child.get(),depth+1))return found;
 return nullptr;
}
std::optional<OuroborosPortrait::Request> ProjectHead(RE::TESObjectREFR* speaker,std::uint64_t token) {
 if(!speaker)return std::nullopt;
 auto* root=speaker->Get3D();auto* playerCamera=RE::PlayerCamera::GetSingleton();
 if(!root||!playerCamera||!playerCamera->cameraRoot)return std::nullopt;
 auto* head=root->GetObjectByName(RE::BSFixedString("NPC Head [Head]"));
 // Nonhumanoid speakers can have different skeletons. No random centre-screen portrait.
 if(!head)return std::nullopt;
 auto* camera=Camera(playerCamera->cameraRoot.get());if(!camera)return std::nullopt;
 auto position=head->world.translate;float x=0,y=0,z=0;
 auto project=[&](const RE::NiPoint3& point,float& ox,float& oy,float& oz) {
  return RE::NiCamera::WorldPtToScreenPt3(camera->GetRuntimeData().worldToCam,camera->GetRuntimeData2().port,point,ox,oy,oz,1.e-5f);
 };
 if(!project(position,x,y,z)||x<.02f||x>.98f||y<.05f||y>.98f)return std::nullopt;
 auto top=position;top.z+=18.f;float tx=0,ty=0,tz=0;
 if(!project(top,tx,ty,tz))return std::nullopt;
 if(std::abs(ty-y)<.012f)return std::nullopt;
 float size=std::clamp(std::abs(ty-y)*3.2f,.12f,.43f);
 if((1.f-y)+size*.62f>.76f)return std::nullopt;
 if(!std::isfinite(x)||!std::isfinite(y)||!std::isfinite(size))return std::nullopt;
 return OuroborosPortrait::Request{token,x,1.f-y,size};
}
void Capture() {
 Packet next;next.epoch=epoch.load();
 if(next.epoch!=lastCaptureEpoch){wasOpen=false;previousText.clear();portraitSpeaker=0;portraitQueued=false;lastCaptureEpoch=next.epoch;}
 auto* ui=RE::UI::GetSingleton();
 next.open=cfg.enabled&&game&&ui&&ui->IsMenuOpen(RE::DialogueMenu::MENU_NAME)&&!ui->IsMenuOpen("CharSelectMenu")&&!ui->IsMenuOpen("Loading Menu")&&!ui->IsMenuOpen("Main Menu")&&!ui->IsMenuOpen("BarterMenu")&&!ui->IsMenuOpen("ContainerMenu");
 if(next.open) {
  auto* topics=RE::MenuTopicManager::GetSingleton();
  RE::ObjectRefHandle speaker=topics?topics->speaker:RE::ObjectRefHandle{};
  if(auto* subtitles=RE::SubtitleManager::GetSingleton()) {
   RE::BSSpinLockGuard lock(subtitles->lock);
   if(subtitles->currentSpeaker)speaker=subtitles->currentSpeaker;
   for(const auto& line:subtitles->subtitles)if(line.speaker==speaker && line.subtitle.c_str())next.text=line.subtitle.c_str();
  }
  auto ref=speaker.get();
  if(ref) {
   if(const char* name=ref->GetName())next.name=name;
   if(ref->GetFormID()!=portraitSpeaker || !wasOpen) {
    portraitSpeaker=ref->GetFormID();speakerSince=std::chrono::steady_clock::now();portraitQueued=false;portraitToken=++sequence;OuroborosPortrait::Cancel();
   }
   next.portrait=portraitToken;
   const auto age=std::chrono::steady_clock::now()-speakerSince;
   if(cfg.portrait&&!portraitQueued && age>650ms && age<4s) {
    if(auto request=ProjectHead(ref.get(),portraitToken)) {OuroborosPortrait::Queue(*request);portraitQueued=true;}
   }
  }
  if(next.text!=previousText || !wasOpen) {++sequence;previousText=next.text;}
  next.line=sequence;
 } else {
  if(wasOpen){OuroborosPortrait::Cancel();previousText.clear();portraitSpeaker=0;portraitQueued=false;++sequence;}
  next.line=sequence;
 }
 wasOpen=next.open;
 std::lock_guard lock(packetMutex);packet=std::move(next);
}
void NativeSubtitle(bool hide, bool panelActive=false) {
 if(!cfg.hideSubtitles)return;
 auto* ui=RE::UI::GetSingleton();
 for(const auto& target:nativeText) {
  auto menu=ui?ui->GetMenu(target.menu):nullptr;
  auto* movie=menu&&menu->uiMovie?menu->uiMovie.get():nullptr;
  if(!movie)continue;
  // The visual controller enforces alpha every frame while the portrait panel
  // owns this line. It never clears text or changes the global subtitle setting.
  RE::GFxValue active(hide);
  movie->SetVariable("_root.__OuroborosDialogueSubtitlesHidden",active);
  RE::GFxValue panel(panelActive);
  movie->SetVariable("_root.__OuroborosDialoguePanelActive",panel);
  RE::GFxValue field;
  if(!movie->GetVariable(&field,target.path)||!field.IsDisplayObject())continue;
  RE::GFxValue::DisplayInfo current;
  if(!field.GetDisplayInfo(&current))continue;
  RE::GFxValue::DisplayInfo change;
  RE::GFxValue saved;
  field.GetMember("__OuroborosDialogueSavedAlpha",&saved);
  if(target.speakerName?panelActive:hide) {
   if(!saved.IsNumber()) {
    RE::GFxValue original(current.GetAlpha());
    if(!field.SetMember("__OuroborosDialogueSavedAlpha",original))continue;
   }
   change.SetAlpha(0);field.SetDisplayInfo(change);
  } else if(saved.IsNumber()) {
   change.SetAlpha(saved.GetNumber());
   field.SetDisplayInfo(change);
   field.DeleteMember("__OuroborosDialogueSavedAlpha");
  }
 }
}
PresentationState presentation;
void Hide() {
 if(!presentation.Hide())return;
 NativeSubtitle(false);lastKey.clear();cachedPortrait.clear();cachedPortraitToken=0;
 if(api&&view&&ready){api->InteropCall(view,"ouroborosDialogueHide","{}");api->Hide(view);}
}
void Update() {
 if(!api||!view||!ready)return;
 Packet current;{std::lock_guard lock(packetMutex);current=packet;}
 auto* ui=RE::UI::GetSingleton();
 if(current.epoch!=epoch || !current.open||!game||!ui||!ui->IsMenuOpen(RE::DialogueMenu::MENU_NAME)||ui->IsMenuOpen("CharSelectMenu")||ui->IsMenuOpen("Loading Menu")||ui->IsMenuOpen("BarterMenu")||ui->IsMenuOpen("ContainerMenu")){Hide();return;}
 if(cfg.portrait)OuroborosPortrait::Install();
 if(cachedPortraitToken!=current.portrait){cachedPortraitToken=current.portrait;cachedPortrait.clear();}
 if(cfg.portrait && cachedPortrait.empty())cachedPortrait=OuroborosPortrait::Read(current.portrait);
 const auto& portrait=cachedPortrait;
 const std::string key=std::to_string(current.epoch)+":"+std::to_string(current.line)+":"+std::to_string(current.portrait)+":"+(portrait.empty()?"0":"1");
 if(key==lastKey){api->InteropCall(view,"ouroborosDialogueHeartbeat","{}");NativeSubtitle(!current.text.empty(),true);return;}
 lastKey=key;
 std::ostringstream json;json.imbue(std::locale::classic());
 json<<"{\"epoch\":"<<current.epoch<<",\"line\":"<<current.line<<",\"speaker\":"<<Json(current.name)<<",\"text\":"<<Json(current.text)<<",\"bookCoverTheme\":"<<Json(std::string(FUI::OuroborosBookCoverSettings::Selected().id))<<",\"portrait\":"<<Json(portrait)<<",\"portraitEnabled\":"<<(cfg.portrait?"true":"false")<<",\"portraitToken\":"<<current.portrait<<",\"cps\":"<<cfg.cps<<",\"width\":"<<cfg.width<<",\"bottom\":"<<cfg.bottom<<'}';
 api->InteropCall(view,"ouroborosDialogueUpdate",json.str().c_str());
 if(presentation.Show())api->Show(view);
 NativeSubtitle(!current.text.empty(),true);
}
void Start() {
 if(poller.joinable())return;
 poller=std::jthread([](std::stop_token stop){while(!stop.stop_requested()) {
  std::this_thread::sleep_for(50ms);
  // Closed conversations do not need game/UI tasks or browser heartbeats.
  // Menu events own the final Hide, independently of this polling gate.
  if(!game || !api || !dialogueOpen)continue;
  if(!gameTask.exchange(true))SKSE::GetTaskInterface()->AddTask([]{try{Capture();}catch(...){SKSE::log::error("Dialogue snapshot failed");}gameTask=false;});
  if(!uiTask.exchange(true))SKSE::GetTaskInterface()->AddUITask([]{try{Update();}catch(...){Hide();}uiTask=false;});
 }});
}
class MenuSink final:public RE::BSTEventSink<RE::MenuOpenCloseEvent> {
 RE::BSEventNotifyControl ProcessEvent(const RE::MenuOpenCloseEvent* event,RE::BSTEventSource<RE::MenuOpenCloseEvent>*) override {
  if(event && event->menuName==RE::DialogueMenu::MENU_NAME)dialogueOpen=event->opening;
  if(event && ((event->menuName==RE::DialogueMenu::MENU_NAME && !event->opening) || ((event->menuName=="Loading Menu"||event->menuName=="CharSelectMenu") && event->opening))) {
   if(event->menuName=="Loading Menu"||event->menuName=="CharSelectMenu")dialogueOpen=false;
   ++epoch;OuroborosPortrait::Cancel();SKSE::GetTaskInterface()->AddUITask([]{Hide();});
  }
  return RE::BSEventNotifyControl::kContinue;
 }
} sink;
void OnMessage(SKSE::MessagingInterface::Message* event) {
 switch(event->type) {
 case SKSE::MessagingInterface::kDataLoaded:
  ConfigRead();api=PRISMA_UI_API::RequestPluginAPI<PRISMA_UI_API::IVPrismaUI1>();
  if(!api||!cfg.enabled){SKSE::log::warn("Dialogue disabled or PrismaUI unavailable");return;}
  if(auto* ui=RE::UI::GetSingleton())ui->AddEventSink<RE::MenuOpenCloseEvent>(&sink);
  SKSE::GetTaskInterface()->AddUITask([] {
   view=api->CreateView("OuroborosDialogue/index.html",[](PrismaView id){view=id;api->Hide(id);ready=true;});
   if(view)api->Hide(view);
  });
  Start();break;
 case SKSE::MessagingInterface::kPreLoadGame:
  game=false;dialogueOpen=false;++epoch;OuroborosPortrait::Cancel();SKSE::GetTaskInterface()->AddUITask([]{Hide();});break;
 case SKSE::MessagingInterface::kPostLoadGame:
  if(!event->data)break;
  [[fallthrough]];
 case SKSE::MessagingInterface::kNewGame:
  ++epoch;game=true;break;
 default:break;
 }
}
}
extern "C" __declspec(dllexport) constinit SKSE::PluginVersionData SKSEPlugin_Version=[] {
 SKSE::PluginVersionData data;
 data.PluginVersion(REL::Version(0,1,7,0));data.PluginName("OuroborosDialogue");data.AuthorName("Ouroboros UI");data.UsesAddressLibrary(true);data.UsesStructsPost629(true);data.CompatibleVersions({REL::Version(1,6,1170,0)});return data;
}();
extern "C" __declspec(dllexport) bool SKSEPlugin_Query(const SKSE::QueryInterface* skse,SKSE::PluginInfo* info) {
 info->infoVersion=SKSE::PluginInfo::kVersion;info->name="OuroborosDialogue";info->version=1;return !skse->IsEditor()&&skse->RuntimeVersion()==REL::Version(1,6,1170,0);
}
extern "C" __declspec(dllexport) bool SKSEPlugin_Load(const SKSE::LoadInterface* skse) {
 if(skse->IsEditor()||skse->RuntimeVersion()!=REL::Version(1,6,1170,0))return false;
 SKSE::Init(skse);
 if(auto path=SKSE::log::log_directory()) {
  *path/="OuroborosDialogue.log";auto log=std::make_shared<spdlog::logger>("OuroborosDialogue",std::make_shared<spdlog::sinks::basic_file_sink_mt>(path->string(),true));spdlog::set_default_logger(log);spdlog::set_level(spdlog::level::info);spdlog::flush_on(spdlog::level::info);
 }
 FUI::OuroborosMenuTheme::Install("OuroborosUIDialogue");
 SKSE::log::info("Ouroboros UI dialogue stability candidate 3 / runtime 1.6.1170");
 return SKSE::GetMessagingInterface()&&SKSE::GetMessagingInterface()->RegisterListener("SKSE",OnMessage);
}
