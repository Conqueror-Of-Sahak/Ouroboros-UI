#include "game/OuroborosSpellArchiveRules.h"
#include <cassert>
#include <iostream>
using namespace FUI::OuroborosSpellArchiveRules;
int main()
{
    const Entry flame{0x12000abc,0xabc,"Magic.esp","Flames",true};
    Ledger ledger;
    bool known=true, favourite=true;
    auto token=ledger.Begin(); assert(token && ledger.Current(*token));
    assert(!ledger.Begin());
    ledger.Cancel(); assert(!ledger.Current(*token)); assert(known && ledger.entries.empty());
    assert(ledger.Forget(flame,[&]{return false;})==Result::failed);
    assert(ledger.entries.empty());
    assert(ledger.Forget(flame,[&]{known=false;favourite=false;return !known;})==Result::forgotten);
    assert(!known && !favourite && ledger.entries.size()==1 && ledger.entries[0].favourite);
    assert(ledger.Restore(flame,[](auto&){return false;})==Result::failed && ledger.entries.size()==1);
    assert(ledger.Restore(flame,[&](auto& e){known=true;favourite=e.favourite;return known;})==Result::restored);
    assert(known && favourite && ledger.entries.empty());
    assert(ledger.Restore(flame,[](auto&){assert(false);return true;})==Result::unavailable);

    // Relearning and forgetting the same record updates one recovery entry, not duplicates.
    assert(ledger.Forget(flame,[]{return true;})==Result::forgotten);
    Entry relearned=flame; relearned.plugin="MAGIC.ESP";relearned.formID=0x33000abc;relearned.favourite=false;
    assert(ledger.Forget(relearned,[]{return false;})==Result::failed && ledger.entries[0].favourite);
    assert(ledger.Forget(relearned,[]{return true;})==Result::forgotten && ledger.entries.size()==1 && !ledger.entries[0].favourite);
    assert(Key(flame)==Key(relearned));
    // ESL and absent plugins retain their stable source identity, including UTF-8 names.
    const Entry light{0xfe123812,0x812,"Light.esl","Éclat",false};
    const Entry missing{0,0xdef,"Absent.esp","Lost spell",true};
    auto bytes=Encode({flame,light,missing});
    auto decoded=Decode(Version,bytes); assert(decoded && decoded->size()==3);
    assert((*decoded)[1].name==light.name && (*decoded)[2].formID==0 && Key((*decoded)[2])==Key(missing));
    assert(Encode(*decoded)==bytes);
    assert(Decode(Version,Encode({}))->empty());
    for(std::size_t n=0;n<bytes.size();++n) assert(!Decode(Version,std::span(bytes).first(n)));
    assert(!Decode(Version+1,bytes));
    auto junk=bytes; junk.push_back(0); assert(!Decode(Version,junk));
    junk=bytes;junk[0]=junk[1]=junk[2]=junk[3]=255;assert(!Decode(Version,junk));
    junk=bytes;junk[12]=2;assert(!Decode(Version,junk)); // invalid bool
    junk=bytes;junk[16]=junk[17]=junk[18]=junk[19]=255;assert(!Decode(Version,junk));
    assert(!Decode(Version,Encode({flame,relearned}))); // duplicate stable keys
    auto bad=flame;bad.plugin="";assert(Encode({bad}).empty());
    bad=flame;bad.name=std::string(513,'x');assert(Encode({bad}).empty());
    bad=flame;bad.localID=0;assert(ledger.Forget(bad,[]{assert(false);return true;})==Result::unavailable);
    bad=flame;bad.name=std::string("one\0two",7);assert(Encode({bad}).empty());
    assert(!Decode(Version,std::vector<std::uint8_t>(MaxBytes+1)));

    ledger.entries.clear();
    for(std::size_t i=0;i<MaxEntries;++i){auto e=flame;e.localID=static_cast<std::uint32_t>(i+1);ledger.entries.push_back(e);}
    auto extra=flame;extra.localID=9000;
    assert(ledger.Forget(extra,[]{assert(false);return true;})==Result::full);
    assert(Decode(Version,Encode(ledger.entries))->size()==MaxEntries);
    // Switching saves invalidates outstanding work and empties only this save's archive.
    token=ledger.Begin();assert(token);ledger.Revert();assert(!ledger.Current(*token)&&ledger.entries.empty());
    auto next=ledger.Begin();assert(next&&*next!=*token);assert(!ledger.Current(*token)&&ledger.Current(*next));
    ledger.Cancel();assert(!ledger.Current(*next));
    std::cout<<"Spell archive transactions, recovery, codec bounds and save isolation passed\n";
}
