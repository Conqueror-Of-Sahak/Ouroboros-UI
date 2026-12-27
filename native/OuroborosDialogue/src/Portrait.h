#pragma once
#include <cstdint>
#include <string>
namespace OuroborosPortrait {
struct Request { std::uint64_t token=0; float x=.5f,y=.35f,height=.24f; };
// Game state is copied as numbers. Render callback never dereferences actors.
bool Install();
void Queue(Request request);
void Cancel();
std::string Read(std::uint64_t token);
}
