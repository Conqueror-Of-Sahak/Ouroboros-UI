#pragma once
#include <cstdint>
namespace FUI::OuroborosSpellArchiveUI
{
    void ConfirmForget(std::uint32_t formID, const char* name);
    void OpenArchive();
    bool IsOpen();
    bool IsConfirmationOpen();
    bool Close();
    void DrawPopup();
}
