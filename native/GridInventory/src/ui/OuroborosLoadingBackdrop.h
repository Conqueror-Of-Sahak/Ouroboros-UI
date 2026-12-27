#pragma once

namespace FUI::OuroborosLoadingBackdrop {
// Draws the black/light-only loading backdrop before the engine's MistMenu
// model pass. Synchronizes passive border reveal without changing model
// records, transforms, camera, water-clock timing or loading completion.
void Install();
}
