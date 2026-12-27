#pragma once
#include <array>
#include <cstddef>
#include <string_view>

// V13 materials are authored dark. Rendering preserves their source pixels;
// background opacity remains independent from exposure and foreground metal.
namespace FUI::OuroborosBookCoverStyles {
inline constexpr float Brightness=1.f;
inline constexpr unsigned Channel=255;
inline constexpr float FrameBrightness=1.f;
enum class SurfaceKind : std::size_t { Wide,Upper,Party,Footer,Compact,Crest,Material,Count };
enum class FrameProfile { Standard,Magic };
inline constexpr std::size_t SurfaceCount=static_cast<std::size_t>(SurfaceKind::Count);
struct Region {
    const char* asset=nullptr;
    float imageWidth=0,imageHeight=0;
    std::array<float,4> source{};
    std::array<float,2> reference{};
    constexpr bool Present() const {return asset && source[2]>0 && source[3]>0;}
};
// Order is shared by the generated C++, AS2 library and browser metadata:
// corners TL,TR,BL,BR; rails top,bottom,left,right.
struct FrameCorner {
    std::array<float,4> source{};
    float referenceScale=0;
};
struct FrameRail {
    std::array<float,4> source{};
    float thickness=0,inset=0,overlap=0,joinLength=0;
    // Straight rail colour/alpha is a measured average cross-section of the
    // actual source metal. No dots, repeated ornament or raster stretching.
    std::array<std::array<float,4>,32> profile{};
    std::size_t profileSize=0;
};
struct FrameSpec {
    Region image{};
    bool assembled=false;
    std::array<std::array<float,2>,16> materialClip{};
    std::size_t clipSize=0;
    std::array<float,4> materialInset{};
    std::array<FrameCorner,4> corners{};
    std::array<FrameRail,4> rails{};
};
struct DynamicSpec {
    Region image{};
    std::array<std::array<float,4>,4> corners{};
    std::array<FrameRail,4> rails{};
    std::array<float,4> materialInset{};
    float dialogueExtent=40,dialogueOutset=16,roomyExtent=48;
};
struct Style { std::string_view id; };
inline constexpr std::array<Style,1> Styles{{{"ash-silver"}}};
inline constexpr std::size_t Default=0;
inline constexpr char Lower(char c) { return c>='A' && c<='Z'?char(c-'A'+'a'):c; }
inline constexpr bool Space(char c) { return c==' ' || c=='\t' || c=='\r' || c=='\n'; }
inline constexpr std::size_t Index(std::string_view id) {
    while(!id.empty() && Space(id.front()))id.remove_prefix(1);
    while(!id.empty() && Space(id.back()))id.remove_suffix(1);
    for(std::size_t i=0;i<Styles.size();++i) {
        const auto candidate=Styles[i].id;
        if(candidate.size()!=id.size())continue;
        bool same=true;
        for(std::size_t j=0;j<id.size();++j)if(Lower(id[j])!=candidate[j]){same=false;break;}
        if(same)return i;
    }
    return Default;
}
inline constexpr const Style& Resolve(std::string_view id) { return Styles[Index(id)]; }
}
