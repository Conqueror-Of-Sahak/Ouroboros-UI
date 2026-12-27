#include "../src/PresentationState.h"
#include <cassert>
int main() {
    PresentationState state;
    for (int i = 0; i < 10000; ++i) assert(!state.Hide());
    assert(state.Show());
    for (int i = 0; i < 1000; ++i) assert(!state.Show());
    assert(state.Visible());
    assert(state.Hide());
    assert(!state.Visible());
    for (int i = 0; i < 10000; ++i) assert(!state.Hide());
    assert(state.Show());
    assert(state.Hide());
}
