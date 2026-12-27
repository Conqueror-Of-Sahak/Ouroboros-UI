#include "ui/OuroborosAudioRules.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <vector>
using namespace FUI::OuroborosAudioRules;
using Bytes = std::vector<std::uint8_t>;
void put16(Bytes& b, std::size_t p, std::uint16_t n) { b[p]=n&255; b[p+1]=n>>8; }
void put32(Bytes& b, std::size_t p, std::uint32_t n) { for(int i=0;i<4;i++) b[p+i]=(n>>(i*8))&255; }
Bytes wave() {
    Bytes b(52); const auto tag=[&](int p,const char* s) { for(int i=0;i<4;i++) b[p+i]=s[i]; };
    tag(0,"RIFF"); put32(b,4,44); tag(8,"WAVE"); tag(12,"fmt "); put32(b,16,16);
    put16(b,20,1); put16(b,22,2); put32(b,24,48000); put32(b,28,192000); put16(b,32,4); put16(b,34,16);
    tag(36,"data"); put32(b,40,8); return b;
}
int main(int argc, char** argv) {
    auto b=wave(); auto parsed=ParseWave(b);
    assert(parsed && parsed->channels==2 && parsed->offset==44 && parsed->bytes==8);
    for(std::size_t i=0;i<b.size();i++) assert(!ParseWave(std::span(b).first(i)));
    auto bad=b; put32(bad,40,0xffffffff); assert(!ParseWave(bad));
    bad=b; put16(bad,20,3); assert(!ParseWave(bad)); // Float/compressed data is not PCM16.
    bad=b; put16(bad,22,6); assert(!ParseWave(bad));
    bad=b; put16(bad,32,2); assert(!ParseWave(bad));
    bad=b; put32(bad,28,1); assert(!ParseWave(bad));
    bad=b; put32(bad,24,0); assert(!ParseWave(bad));
    bad=b; bad.push_back(0); assert(!ParseWave(bad));
    // Unknown metadata and an odd chunk with one padding byte are permitted.
    auto padded=b; const Bytes chunk={'J','U','N','K',1,0,0,0,42,0};
    padded.insert(padded.begin()+36,chunk.begin(),chunk.end()); put32(padded,4,padded.size()-8);
    parsed=ParseWave(padded); assert(parsed && parsed->offset==54);
    bad=padded; bad.erase(bad.begin()+45); put32(bad,4,bad.size()-8); assert(!ParseWave(bad));
    auto duplicate=b; duplicate.insert(duplicate.begin()+36,b.begin()+12,b.begin()+36);
    put32(duplicate,4,duplicate.size()-8); assert(!ParseWave(duplicate));
    for(const auto* key : {"default","main/continue","journal/load_save","inventory/equip"}) assert(ValidCue(key));
    for(const auto* key : {"","../music","main//load","/load","load/","C:/file","main\\load","https://host/a","UPPER"}) assert(!ValidCue(key));
    assert(!ValidCue(std::string(97,'a')));
    ClickGate gate; assert(gate.Accept("main/load",100)); assert(!gate.Accept("main/load",189));
    assert(gate.Accept("main/load",190)); assert(gate.Accept("main/continue",191));
    Transport s; assert(!s.Ready()); assert(!s.WantsMusic());
    assert(s.Open(true)); assert(!s.WantsMusic()); assert(s.Ready()); auto epoch=s.generation;
    assert(s.Current(epoch)); assert(!s.Ready()); assert(s.generation==epoch); // Duplicate bridges never restart.
    assert(s.BeginLoad()); assert(!s.WantsMusic()); assert(!s.Current(epoch)); assert(!s.BeginLoad());
    assert(!s.Ready()); s.EndLoad(false,true); assert(s.WantsMusic()); // Failed load, same movie.
    epoch=s.generation; s.Open(false); assert(!s.Current(epoch)); s.Open(true); assert(!s.WantsMusic());
    s.Ready(); s.BeginLoad(); s.EndLoad(true,false); assert(!s.WantsMusic() && !s.loading);
    assert(s.BeginLoad()); s.EndLoad(true,false); assert(s.BeginLoad()); // Subsequent quickloads each fire.
    s.NewGame(); assert(!s.loading && !s.WantsMusic());
    s.Open(true); s.Ready(); epoch=s.generation; s.NewGame(); assert(!s.Current(epoch));
    // Title and main menu are mutually exclusive owners of the music channel.
    s.Open(true); assert(s.Title(true)); epoch=s.generation;
    assert(s.title && s.WantsMusic() && s.Current(epoch));
    assert(!s.Title(true) && s.generation==epoch); // Repeated AS2 readiness is idempotent.
    assert(!s.Ready() && !s.ready); // Hidden menu cannot start its track.
    assert(s.Title(false)); assert(!s.Current(epoch) && !s.WantsMusic());
    assert(s.Ready() && s.WantsMusic()); epoch=s.generation;
    assert(s.Title(true)); assert(!s.Current(epoch));
    s.BeginLoad(); assert(!s.WantsMusic() && !s.Title(false));
    s.EndLoad(true,false); assert(!s.title && !s.WantsMusic());
    s.Open(true); s.Title(true); epoch=s.generation; s.Open(false);
    assert(!s.title && !s.Current(epoch)); // A queued intro cannot start after closing.
    s.Open(true); s.Title(true); s.NewGame(); assert(!s.title);
    // Entering the main menu adopts the same playing composition and epoch.
    s.Open(true);s.Title(true);epoch=s.generation;
    assert(s.ContinueTitleInMenu());assert(!s.title&&s.ready&&s.Current(epoch));
    assert(s.generation==epoch);assert(!s.ContinueTitleInMenu());
    s.BeginLoad();assert(!s.ContinueTitleInMenu()&&!s.WantsMusic());
    s.EndLoad(true,false);assert(!s.ContinueTitleInMenu());
    // Skip invalidates the old buffer/clock generation; PCM time is measured
    // in sample frames, with the seek offset included exactly once.
    assert(!s.SeekTitle(26850));s.Open(true);s.Title(true);epoch=s.generation;
    assert(s.SeekTitle(26850) && !s.Current(epoch) && s.titleSeekMs==26850);
    const Wave intro{2,4,48000,44,1568640*4};
    assert(StartFrame(intro,26850)==1288800);
    auto clock=SampleClock(intro,StartFrame(intro,26850),4800);
    assert(clock.status==Playing && clock.ms==26950 && clock.duration==32680);
    clock=SampleClock(intro,0,1243632);assert(clock.ms==25909);
    clock=SampleClock(intro,0,0,true);assert(clock.status==Ended && clock.ms==32680);
    clock=SampleClock(intro,999999,UINT64_MAX);assert(clock.ms==32680);
    assert(StartFrame(intro,UINT32_MAX)==1568639);assert(SampleClock({},0,0).status==Unavailable);
    s.Title(false);assert(!s.SeekTitle(0));s.Title(true);assert(s.titleSeekMs==0);
    s.BeginLoad();assert(!s.SeekTitle(26850));s.NewGame();
    for(int i=1;i<argc;i++) {
        std::ifstream file(argv[i],std::ios::binary); assert(file);
        Bytes actual((std::istreambuf_iterator<char>(file)),{});
        auto info=ParseWave(actual); assert(info && info->sampleRate==48000 && info->channels==2);
        std::cout << argv[i] << ": " << double(info->bytes)/info->sampleRate/info->blockAlign << " seconds\n";
    }
    std::cout << "WAV bounds, metadata, cue safety, duplicate clicks, menu lifecycle and load cancellation passed\n";
}
