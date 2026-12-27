#pragma once
#include <Windows.h>
#include "OuroborosBookCoverStyles.h"
#include <string>

// Relative includes are intentional: the independent Dialogue plugin also
// includes OuroborosMenuTheme.h and publishes the same settings to Scaleform.
namespace FUI::OuroborosBookCoverSettings {
inline const OuroborosBookCoverStyles::Style& Selected(){return OuroborosBookCoverStyles::Styles[0];}

inline const char* ImagePath() {
    static const std::string path="Interface/Ouroboros/book-covers/"+std::string(Selected().id)+".swf";
    return path.c_str();
}
}
