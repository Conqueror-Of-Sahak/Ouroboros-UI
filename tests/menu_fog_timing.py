"""Exercise the native menu clock with the installed Fog setting and the actual easing code."""
from configparser import ConfigParser
import json
from pathlib import Path
import subprocess
import tempfile


ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / 'native/GridInventory/src/ui'
DRIVER = r'''
#include "OuroborosFogSettings.h"
#include "OuroborosFogMorphMath.h"
#include <cassert>
#include <cstdlib>
#include <cstring>

int enabled, configured;
unsigned GetPrivateProfileIntA(const char*, const char* key, int fallback, const char*) {
    if (std::strcmp(key, "Enabled") == 0) return enabled;
    return configured < 0 ? fallback : configured;
}
int main(int, char** args) {
    enabled = std::atoi(args[1]);
    configured = std::atoi(args[2]);
    int base = std::atoi(args[3]), menu = std::atoi(args[4]);
    using namespace FUI;
    assert(OuroborosFogSettings::Enabled() == (base > 0));
    assert(OuroborosFogSettings::DurationMs() == base);
    static_assert(OuroborosFogSettings::MenuFadeMs == 320);
    assert(OuroborosFogSettings::MenuDurationMs() == menu);
    if (menu > 1) {
        for (bool opening : {false, true}) {
            assert(OuroborosFogMorphMath::At((menu-1)/1000.f, menu/1000.f, opening).active);
            assert(!OuroborosFogMorphMath::At(menu/1000.f, menu/1000.f, opening).active);
        }
    }
}
'''


def main():
    # All installers and the compiler fallback start with the same black-fog phase.
    for folder, enabled in [('runtime/10-Ouroboros-Inventory', False),
                            ('installer/options/fog-black', True), ('installer/options/fog-off', False)]:
        config = ConfigParser()
        config.read(ROOT / folder / 'SKSE/Plugins/OuroborosFog.ini')
        assert config.getboolean('Fog', 'Enabled') == enabled
        assert config.getint('Fog', 'DurationMs') == round(360 / .93)
    package = json.loads((ROOT / 'build-tools/FixedPackage.json').read_text())
    fog_group = next(group for group in package['installer']['groups'] if group.get('id') == 'fog')
    assert {option['id'] for option in fog_group['options']} == {'black', 'off'}
    for option in fog_group['options']:
        installed = ROOT / 'installer' / option['source'] / fog_group['ini']
        assert option['content'].strip() == installed.read_text().strip()
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        # A fresh process per configuration also exercises the game-session cache.
        (folder / 'Windows.h').write_text(
            'unsigned GetPrivateProfileIntA(const char*, const char*, int, const char*);\n')
        source = folder / 'test.cpp'
        source.write_text(DRIVER)
        test = folder / 'test'
        subprocess.run(['c++', '-std=c++17', '-I', str(folder), '-I', str(NATIVE),
                        str(source), '-o', str(test)], check=True)
        for case in ((0, 360, 0, 0), (1, 0, 0, 0), (1, -1, 387, 677), (1, 387, 387, 677),
                     (1, 360, 360, 630), (1, 1000, 1000, 1750), (1, 5000, 5000, 5000)):
            subprocess.run([str(test), *map(str, case)], check=True)
    print('PASS: optional menu duration, original shared clock and actual phase endpoints')


if __name__ == '__main__':
    main()
