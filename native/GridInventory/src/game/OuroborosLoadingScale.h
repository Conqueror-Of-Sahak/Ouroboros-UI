#pragma once
#include <cstddef>

namespace FUI::OuroborosLoadingScale {
// Compatibility no-op for external builds that still call the R60 helper.
// The game and each load-screen record own the model's complete transform.
// R61 never halves, stretches, or invents screen-space offsets for those NIFs.
template<class Range> constexpr std::size_t Apply(Range&&) noexcept { return 0; }
}
