#pragma once
#include "ui/OuroborosTooltipLayout.h"
#include "ui/OuroborosTooltipModelRules.h"
#include <imgui.h>
#include <cstddef>
#include <functional>
#include <string>
#include <vector>

namespace FUI::OuroborosItemTooltip {
using Row=OuroborosTooltipLayout::Row;
using RowRole=OuroborosTooltipLayout::RowRole;
using Rect=OuroborosTooltipLayout::Rect;

// Existing fact-building code writes through this narrow adapter. Other
// layouts still use their original ImGui widgets; Ouroboros measures all rows
// before drawing so long external descriptions cannot grow off the screen.
class Writer {
public:
    explicit Writer(bool collect):collect_(collect){}
    void TextColored(const ImVec4& colour,const char* format,...);
    void Separator();
    void SameLine(float offset=0,float spacing=-1);
    void Indent(float amount);
    void Unindent(float amount);
    void PushTextWrapPos(float position);
    void PopTextWrapPos();
    void SetNextRole(RowRole role,std::string value={}) { nextRole_=role;nextValue_=std::move(value); }
    const std::vector<Row>& Rows() const {return rows_;}
private:
    bool collect_=false,inline_=false;
    float indent_=0,gap_=0;
    RowRole nextRole_=RowRole::Body;
    std::string nextValue_;
    std::vector<Row> rows_;
};

struct Document {
    const std::vector<Row>* rows=nullptr;
    unsigned tier=0;
    std::size_t pinnedRows=2;
    std::size_t titleRow=0;
    OuroborosTooltipModelRules::Selection model{};
    unsigned enchantmentPoints=0;
    std::function<bool()> refresh{};
    bool canCompare=false;
};
struct Anchor {
    Rect source{};
    float preferredX=0,preferredY=0,cursorX=0,cursorY=0;
};
void DrawPair(const Document& primary,const Document& comparison,
              const Anchor& anchor,std::string identity,float scale);

// Called before ImGui::NewFrame, so a deliberate tooltip scroll cannot also
// scroll the grid beneath it. Normal wheel input and every gamepad action keep
// their existing owners. Page Up/Down already enter the same wheel stream.
bool RouteScroll(float wheel,bool altHeld,ImVec2 cursor);
// Item Actions captures a fresh hovered/focused unit, then opens a controller
// reading surface. Its callback resolves the live inventory again each frame.
void CaptureForActions();
void ToggleHover();
bool CanOpenDetails();
bool CanCompare();
void OpenDetails(bool compare);
void CloseDetails();
bool DetailsOpen();
bool WantsComparison();
bool AcceptItemTooltip();
void ReportMissingItem();
void DrawDetails();
void Reset();
} // namespace FUI::OuroborosItemTooltip
