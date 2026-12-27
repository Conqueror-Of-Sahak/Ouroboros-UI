#pragma once
#include <array>
#include <cctype>
#include <fstream>
#include <istream>
#include <string>
#include <string_view>

namespace FUI::OuroborosMenuSounds
{
    enum class Cue { button, tab, perk, levelUp };
    struct Config
    {
        bool enabled=true;
        std::array<std::string,4> editorIDs={"InventoryDefault","UIMenuBladeOpenSD","UISkillsPerkSelect2D","UILevelUp"};
    };
    inline std::string Trim(std::string value)
    {
        const auto first=value.find_first_not_of(" \t\r\n");
        if(first==std::string::npos)return {};
        return value.substr(first,value.find_last_not_of(" \t\r\n")-first+1);
    }
    inline std::string Lower(std::string value)
    {
        for(auto& c:value)c=static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
        return value;
    }
    inline bool ValidID(std::string_view value)
    {
        if(value.empty()||value.size()>127)return false;
        for(const unsigned char c:value)if(!std::isalnum(c)&&c!='_')return false;
        return true;
    }
    inline Config Parse(std::istream& input)
    {
        Config result;std::string line;bool section=false;
        while(std::getline(input,line)) {
            if(const auto comment=line.find_first_of(";#");comment!=std::string::npos)line.resize(comment);
            line=Trim(line);if(line.empty())continue;
            if(line.front()=='['){section=Lower(line)=="[sounds]";continue;}
            if(!section)continue;
            const auto eq=line.find('=');if(eq==std::string::npos)continue;
            const auto key=Lower(Trim(line.substr(0,eq))),value=Trim(line.substr(eq+1)),lower=Lower(value);
            if(key=="enabled") {
                if(lower=="false"||lower=="off"||lower=="0")result.enabled=false;
                else if(lower=="true"||lower=="on"||lower=="1")result.enabled=true;
                continue;
            }
            constexpr std::array<std::string_view,4> keys={"button","tab","perk","levelup"};
            for(std::size_t i=0;i<keys.size();++i)if(key==keys[i]) {
                if(lower=="none"||lower=="off")result.editorIDs[i].clear();
                else if(lower=="inventorydefault"&&i==0)result.editorIDs[i]="InventoryDefault";
                else if(ValidID(value)&&lower!="inventorydefault")result.editorIDs[i]=value;
            }
        }
        return result;
    }
    inline const Config& Settings()
    {
        // Read once; no per-frame file access. Only actions dispatch sound cues.
        static const Config config=[] {
            std::ifstream input("Data/SKSE/Plugins/GridInventory_OuroborosAudio.ini");
            return Parse(input);
        }();
        return config;
    }
}
