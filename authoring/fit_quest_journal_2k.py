"""Bake the alternative 2K Journal, Stats and System paper/edge and upgrade existing R60 AVM1 controllers.

The editable controller is theme/OuroborosMenuLayout.as (compactBook). Building
that class with MTASC directly also supplies the controller change. The targeted
upgrade below preserves other release-specific compiled methods and classes.
"""
import argparse
import struct

from PIL import Image

from build_forged_frame import BASE, CRIMSON, INK
from build_journal_handoff_r48 import MATERIALS, ROOT, check_branches, integer, procedure, reference
from build_menu_art_r46 import packed_image
from pause_selection_loader_r46 import action, actions, reg, string, skip_if_false
from swf import Movie, bitmap_shape, place, tags


def push(payload):
    return action(0x96, payload)


def num(value):
    if isinstance(value, int):
        return push(integer(value))
    raw = struct.pack('<d', value)
    return push(b'\x06' + raw[4:] + raw[:4])


def member(obj, *names):
    for name in names:
        obj += push(string(name)) + b'\x4e'
    return obj


def assign(obj, key, value):
    return obj + push(string(key)) + value + b'\x4f'


def condition(test, yes):
    return test + skip_if_false(len(yes)) + yes


def compact_actions(quests_only=False):
    # At this insertion point MTASC has put the layout instance, quest fader
    # and menu into registers 1..3. Scratch registers 4 and 5 are assigned by
    # the original method immediately afterwards, before they are read.
    host = member(push(reg(1)), 'host')
    fader, menu = push(reg(2)), push(reg(3))
    mcm_fader = member(host, 'ConfigPanelFader')
    mcm = member(mcm_fader, 'configPanel')
    active_mcm = (member(mcm, '_visible') + member(mcm, '_alpha') + num(0) + b'\x67\x10' +
                  member(mcm_fader, '_visible') + b'\x10' +
                  member(mcm_fader, '_alpha') + num(0) + b'\x67\x10')
    current_tab = member(menu, 'iCurrentTab')
    ready = member(host, '__crCompact59') + member(fader, '__OuroborosPanel', '__crLoaded') + b'\x10'
    # Reconstruct the old release's emitted block exactly when upgrading an installed kit.
    quest_page = (current_tab + num(0) + b'\x66' +
                  member(menu, 'QuestsTab', 'disabled') + b'\x12\x10' +
                  member(menu, 'bTabsDisabled') + b'\x12\x10')
    if quests_only:
        ready += current_tab + num(0) + b'\x66\x10'
        ready += member(menu, 'QuestsTab', 'disabled') + b'\x12\x10'
        ready += member(menu, 'bTabsDisabled') + b'\x12\x10'
    else:
        standard_page = current_tab + num(1) + b'\x66' + current_tab + num(2) + b'\x66\x11'
        ready += standard_page + quest_page + b'\x11\x10'
    test = ready + active_mcm + b'\x12\x10'
    wide = push(reg(4))
    last = member(host, '__OuroborosQuestWide')
    pairs = [('_x', '__crBookX'), ('_y', '__crBookY'),
             ('_xscale', '__crBookSX'), ('_yscale', '__crBookSY')]
    save = b''.join(assign(host, saved, member(host, prop)) for prop, saved in pairs)
    restore = b''.join(assign(host, prop, member(host, saved)) for prop, saved in pairs)
    enter = save + assign(host, '_x', member(host, '_x') + member(host, '_xscale') +
                          num(96) + b'\x0c' + num(100) + b'\x0d\x0b')
    enter += assign(host, '_y', member(host, '_y') + member(host, '_yscale') +
                    num(39.6 / .78 - 54) + b'\x0c' + num(100) + b'\x0d\x47')
    for prop in ('_xscale', '_yscale'):
        enter += assign(host, prop, member(host, prop) + num(1.15) + b'\x0c')
    block = test + action(0x87, b'\x04') + b'\x17'
    block += condition(wide + last + b'\x12\x10', enter)
    block += condition(wide + b'\x12' + last + b'\x10', restore)
    block += assign(host, '__OuroborosQuestWide', wide)
    frame = push(reg(5))
    block += num(1) + wide + b'\x0a' + action(0x87, b'\x05') + b'\x17'
    for name in ('__OuroborosPanel', '__OuroborosEdging'):
        art = member(fader, name, 'art')
        ready = (member(art, '_totalframes') + num(2) + b'\x49' +
                 member(art, '_currentframe') + frame + b'\x49\x12\x10')
        block += condition(ready, frame + num(1) + art + push(string('gotoAndStop')) + b'\x52\x17')
    return block


def controller(movie):
    for i, (tag, data) in enumerate(movie.tags):
        if tag != 59:
            continue
        code = data[2:]
        records = list(actions(code))
        pool = next((body[2:].split(b'\0') for _, _, op, body in records if op == 0x88), [])
        if b'compactBook' not in pool or b'__crFolioFit59' not in pool:
            continue
        start, inside, end = procedure(code, records, pool, 'compactBook')
        block = compact_actions()
        old = compact_actions(quests_only=True)
        body = code[start:end]
        if block in body or b'wideBookTab' in pool:
            return False
        if old in body:
            assert body.count(old) == 1
            split = start + body.index(old)
            after = split + len(old)
        elif b'__OuroborosQuestWide' not in code:
            beginning = reg(3) + integer(1) + reference(pool, 'OuroborosTheme')
            split, = [p for p, _, op, data in inside if op == 0x96 and data == beginning]
            after = split
        else:
            raise ValueError('Unrecognized compactBook bytecode; rebuild the controller from OuroborosMenuLayout.as')
        delta = len(block) - (after - split)
        result = bytearray(code)
        for pos, next_pos, op, payload in records + inside:
            if op not in (0x99, 0x9d) or split <= pos < after:
                continue
            distance = struct.unpack('<h', payload)[0]
            target = next_pos + distance
            if split < target < after:
                raise ValueError('Unexpected jump into layout fit')
            shift = int(target > split) - int(pos >= after)
            struct.pack_into('<h', result, next_pos - 2, distance + shift * delta)
        struct.pack_into('<H', result, start - 2, end - start + delta)
        result[split:after] = block
        check_branches(list(actions(result)), len(result))
        check_branches(list(actions(result, start, end + delta)), end + delta)
        movie.tags[i] = (tag, data[:2] + bytes(result))
        return True
    raise ValueError('Quest journal layout class missing')


# The original loader maps a 1232 by 664 stage to x24..1256, y28..680.
# Give the larger content its real native shell, including the shallow header.
W, H = 1516 / 1.2, 800 / 1.2
YS = 664 / 652
LEFT, TOP = 10 / 1.2 - 24, 20 / 1.2 - 28
BOUNDS = (round(20 * LEFT), round(20 * (LEFT + W)),
          round(20 * TOP * YS), round(20 * (TOP + H) * YS))


def artwork(movie, rim=None):
    if movie.header[-2:] == b'\x02\x00':
        return False
    assert movie.header[-2:] == b'\x01\x00' and movie.tags[-2:] == [(1, b''), (0, b'')]
    bitmap, = [data for tag, data in movie.tags if tag == 36]
    source_id, fmt, iw, ih = struct.unpack('<HBHH', bitmap[:7])
    assert fmt == 5
    additions = []
    if rim:
        with Image.open(rim) as original:
            assert original.size == (2266, 1196)
            iw, ih = original.size
            source_id = 65000
            additions.append((36, struct.pack('<HBHH', source_id, 5, iw, ih) +
                             packed_image(original.convert('RGBA'))))
    # Fit the approved source in host space, then compensate for the existing
    # non-square loader registration so its presented texels stay square.
    factor = max(W / iw, H / ih)
    x = round(20 * (LEFT + (W - iw * factor) / 2))
    y = round(20 * (TOP + (H - ih * factor) / 2) * YS)
    additions += list(tags(bitmap_shape(65001, BOUNDS, source_id, 20 * factor, 20 * factor * YS, x, y)))
    stop = (12, b'\x07\x00')
    # Depth 1 is occupied by the original shape on frame one. Explicit
    # removal keeps reverse seeks deterministic in Scaleform and Flash.
    movie.tags = movie.tags[:-2] + [stop, (1, b'')] + additions + [(28, b'\x01\x00')] + list(tags(place(65001))) + [stop, (1, b''), (0, b'')]
    movie.header = movie.header[:-2] + b'\x02\x00'
    return True


def update(path, fn, check):
    movie = Movie.read(path)
    if not fn(movie):
        return
    if check:
        raise ValueError('Outdated quest layout: ' + str(path))
    tmp = path.with_suffix('.quest-tmp')
    movie.write(tmp)
    tmp.replace(path)


def build(check=False):
    for name in MATERIALS:
        folder = ROOT / name / 'Interface/Ouroboros'
        update(folder / 'ouroboros_theme.swf', controller, check)
        update(folder / 'journal_panel.swf', artwork, check)
    for name in (*MATERIALS, 'installer/options/material-crimson'):
        # Crimson's menu material overlays the base game theme during staging.
        root = CRIMSON if 'crimson' in name else BASE
        rim = root / INK / 'window-inventory-2k.png'
        update(ROOT / name / 'Interface/Ouroboros/journal_frame_r43.swf',
               lambda m: artwork(m, rim), check)


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
