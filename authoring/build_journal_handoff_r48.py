"""Install the two R48 Journal changes in the three shipped AVM1 controllers.

The editable AS2 lives in theme/OuroborosFogReveal.as and OuroborosTheme.as.
Existing R46 controllers can be upgraded in place without recompiling SkyUI.
"""
import argparse
import struct
from pathlib import Path

from pause_selection_loader_r46 import action, actions, reg, string
from swf import Movie

ROOT = Path(__file__).resolve().parents[1]
MATERIALS = ('runtime/15-Ouroboros-Menu-Theme', 'installer/options/material-crimson-silver',
             'installer/options/material-ultra-silver')
SCOPE = '__OuroborosExitScope48'


def reference(pool, name):
    index = pool.index(name.encode('ascii'))
    return bytes((8, index)) if index < 256 else b'\x09' + struct.pack('<H', index)


def integer(number):
    return b'\x07' + struct.pack('<i', number)


def procedure(code, records, pool, name):
    key = reg(1) + reference(pool, name)
    matches = [(end, body) for i, (_, end, op, body) in enumerate(records)
               if op == 0x8e and i and records[i-1][2:] == (0x96, key)]
    if len(matches) != 1:
        raise ValueError('Expected exactly one ' + name + ' method')
    end, body = matches[0]
    start = end - int.from_bytes(body[-2:], 'little')
    return start, list(actions(code, start, end)), end


def check_branches(records, end):
    boundaries = {i for i, _, _, _ in records} | {end}
    for _, following, op, body in records:
        if op in (0x99, 0x9d) and following + int.from_bytes(body, 'little', signed=True) not in boundaries:
            raise ValueError('AVM1 jump does not land on an instruction')


def patch_scope(code, records, pool):
    start, inner, end = procedure(code, records, pool, 'tick')
    # The old compiled literal ends with Push("exit", true, 4); InitObject.
    # Leave its nested callback untouched and add the fifth key/value pair.
    head = reference(pool, 'exit') + bytes((5, 1))
    push = action(0x96, head + string('scope') + reg(1) + reference(pool, 'host'))
    push += b'\x4e' + action(0x96, string(SCOPE)) + b'\x4e' + action(0x96, integer(5))
    if code.count(push) == 1:
        check_branches(records, len(code))
        check_branches(inner, end)
        return code
    matches = [(i, following) for j, (i, following, op, body) in enumerate(inner[:-1])
               if op == 0x96 and body == head + integer(4) and inner[j+1][2] == 0x43]
    if len(matches) != 1 or SCOPE.encode() in code:
        raise ValueError('Unexpected external exit literal in tick')
    first, following = matches[0]
    delta = len(push) - (following-first)
    updated = bytearray(code)
    for offset, after, op, body in records + inner:
        if op not in (0x99, 0x9d):
            continue
        target = after + int.from_bytes(body, 'little', signed=True)
        distance = target-after + (delta if target >= following else 0) - (delta if offset >= following else 0)
        struct.pack_into('<h', updated, after-2, distance)
    struct.pack_into('<H', updated, start-2, end-start+delta)
    updated[first:following] = push
    return bytes(updated)


def patch_paper(code, records, pool):
    _, inner, _ = procedure(code, records, pool, 'journalPanel')
    head = reference(pool, 'x') + integer(1256) + reference(pool, 'y')
    old, new = head + integer(692) + integer(2), head + integer(680) + integer(2)
    values = [(i+3, body) for i, _, op, body in inner if op == 0x96 and body in (old, new)]
    if len(values) != 1:
        raise ValueError('Unexpected Journal paper coordinates')
    offset, body = values[0]
    return code[:offset] + new + code[offset+len(body):]


def install(movie):
    found = []
    tags = []
    for tag, data in movie.tags:
        if tag == 59:
            code = data[2:]
            records = list(actions(code))
            pool = next((body[2:].split(b'\0') for _, _, op, body in records if op == 0x88), [])
            if b'externalExit' in pool and b'fingerprint' in pool:
                code = patch_scope(code, records, pool)
                found.append('exit')
            if b'journalPanel' in pool and b'journalSkinState' in pool:
                code = patch_paper(code, records, pool)
                found.append('paper')
            data = data[:2] + code
        tags.append((tag, data))
    if sorted(found) != ['exit', 'paper']:
        raise ValueError('Unexpected theme classes ' + repr(found))
    movie.tags = tags


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='verify the shipped movies without rewriting them')
    args = parser.parse_args()
    for name in MATERIALS:
        path = ROOT/name/'Interface/Ouroboros/ouroboros_theme.swf'
        m = Movie.read(path)
        original = list(m.tags)
        install(m)
        if m.tags != original:
            if args.check:
                raise SystemExit('Outdated Journal controller: ' + str(path))
            tmp = path.with_suffix('.tmp')
            m.write(tmp)
            tmp.replace(path)
        # Re-read the shipped artifact, validate actual branch offsets and
        # verify scope/paper patching is idempotent for every material.
        result = Movie.read(path)
        expect = list(result.tags)
        install(result)
        if expect != result.tags:
            raise ValueError('Journal controller failed readback')
        print(name + ': Journal content scope and paper bounds verified')


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
