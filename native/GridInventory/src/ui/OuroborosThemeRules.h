#pragma once
#include <string>
#include <string_view>
#include <cctype>
namespace FUI::OuroborosThemeRules {
inline std::string MovieName(std::string_view url) {
    const auto end=url.find_first_of("?#");
    url=url.substr(0,end);
    std::string file;
    auto hex=[](char c)->int {if(c>='0'&&c<='9')return c-'0';c=static_cast<char>(std::tolower(static_cast<unsigned char>(c)));return c>='a'&&c<='f'?c-'a'+10:-1;};
    for(std::size_t i=0;i<url.size();++i) {
        unsigned char c=url[i];
        if(c=='%' && i+2<url.size() && hex(url[i+1])>=0 && hex(url[i+2])>=0) {
            c=static_cast<unsigned char>(hex(url[i+1])*16+hex(url[i+2]));i+=2;
        }
        if(c=='/' || c=='\\')file.clear();
        else file.push_back(static_cast<char>(std::tolower(c)));
    }
    const auto extension=file.find_last_of('.');
    if(extension!=std::string::npos)file.resize(extension);
    return file;
}
constexpr bool ReleaseFirstPaint(bool ready, double elapsedMs) {
    // A missing or broken optional skin must never make Pause inaccessible.
    return ready || elapsedMs>=1800;
}
}
