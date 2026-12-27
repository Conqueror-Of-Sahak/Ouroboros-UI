#include "ui/OuroborosMenuSounds.h"
#include <iostream>
#include <sstream>
#include <stdexcept>
using namespace FUI::OuroborosMenuSounds;
static void Check(bool value){if(!value)throw std::runtime_error("Ouroboros menu sound configuration check failed");}
int main()
{
    std::istringstream empty;const auto defaults=Parse(empty);
    Check(defaults.enabled&&defaults.editorIDs[0]=="InventoryDefault");
    Check(defaults.editorIDs[1]=="UIMenuBladeOpenSD"&&defaults.editorIDs[2]=="UISkillsPerkSelect2D"&&defaults.editorIDs[3]=="UILevelUp");
    std::istringstream file("[Other]\nTab=ignored\n[Sounds]\n Enabled = false\nButton=My_Click ; comment\nTAB=My_Tab\nPerk=off\nLevelUp=My_Level\n");
    const auto custom=Parse(file);Check(!custom.enabled&&custom.editorIDs[0]=="My_Click"&&custom.editorIDs[1]=="My_Tab"&&custom.editorIDs[2].empty()&&custom.editorIDs[3]=="My_Level");
    std::istringstream bad("[Sounds]\nTab=../../file.wav\nPerk=InventoryDefault\nButton=\nEnabled=maybe\n");
    const auto fallback=Parse(bad);Check(fallback.editorIDs==defaults.editorIDs&&fallback.enabled);
    Check(!ValidID(std::string(128,'A'))&&!ValidID("a b")&&ValidID("Valid_01"));
    std::cout<<"Separate menu cues: defaults, overrides, per-cue mute, section isolation and invalid-ID fallback passed\n";
}
