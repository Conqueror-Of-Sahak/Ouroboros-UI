"""Install the themed quest endpieces in the existing R60 Scaleform controller.

Mirrors OuroborosTheme.questEmblems; direct MTASC builds use the editable AS2.
Touch only its original padded method body and preserve all other class methods.
"""
import struct

from build_journal_handoff_r48 import MATERIALS, ROOT, check_branches, procedure
from fit_quest_journal_2k import assign, condition, member, num, push, update
from pause_selection_loader_r46 import action, actions, reg, string


def store(index, value):
    return value + action(0x87, bytes([index])) + b'\x17'


def call(obj, name, *args):
    return b''.join(reversed(args)) + num(len(args)) + obj + push(string(name)) + b'\x52'


def object_(**fields):
    return b''.join(push(string(key)) + value for key, value in fields.items()) + num(len(fields)) + b'\x43'


def emblem_actions():
    own, node, page, name, holder, art, cat, frame, center = [push(reg(i)) for i in range(1, 10)]
    undefined = push(b'\x03')
    true_return = undefined + b'\x3e'
    end_alpha = '__crQuestEndAlpha'
    code = condition(node + undefined + b'\x49', true_return)
    code += condition(call(own, 'journal') + b'\x12', true_return)
    code += store(3, member(node, '_parent'))
    code += store(4, push(string('__OuroborosQuestEnds2K')) + member(node, '_name') + b'\x47')
    code += store(5, page + name + b'\x4e')
    code += store(7, member(page, 'TitleList', 'selectedEntry', 'type'))
    code += store(8, member(node, '_currentframe'))
    valid = (member(node, '_totalframes') + num(11) + b'\x49' +
             frame + num(1) + b'\x48\x12\x10' + frame + num(11) + b'\x67\x12\x10' +
             cat + num(0) + b'\x48' + cat + num(11) + b'\x67\x11\x12\x10')
    ready = store(9, object_(x=num(0), y=num(17.5)))
    ready += call(node, 'localToGlobal', center) + b'\x17' + call(page, 'globalToLocal', center) + b'\x17'
    box = object_(x=member(center, 'x'), y=member(center, 'y'), w=num(550), h=num(100),
                  nativeW=num(550), nativeH=num(100))
    ready += store(5, call(own, 'loadArt', page, name, push(string('quest_emblems')), box, push(b'\x05\x00')))
    show = store(6, member(holder, 'art'))
    select = condition(member(art, '_currentframe') + frame + b'\x49\x12', call(art, 'gotoAndStop', frame) + b'\x17')
    present = assign(member(art, 'BookContainer'), '_visible', push(b'\x05\x00'))
    for p in ('_rotation', '_xscale', '_yscale'):
        present += assign(holder, p, member(node, p))
    new_alpha = member(node, end_alpha) + undefined + b'\x49' + member(node, '_alpha') + num(0) + b'\x49\x12\x11'
    present += condition(new_alpha, assign(node, end_alpha, member(node, '_alpha')))
    present += assign(holder, '_alpha', member(node, end_alpha))
    present += assign(holder, '_visible', member(node, '_visible')) + assign(node, '_alpha', num(0)) + true_return
    select += condition(member(art, 'BookContainer') + undefined + b'\x49\x12' +
                        member(art, 'Ornament') + undefined + b'\x49\x12\x10', present)
    show += condition(member(holder, '__crLoaded') + member(art, '_totalframes') + num(11) + b'\x49\x10', select)
    ready += condition(holder + undefined + b'\x49\x12', show)
    code += condition(valid, ready)
    code += condition(holder + undefined + b'\x49\x12', assign(holder, '_visible', push(b'\x05\x00')))
    restore = condition(member(node, '_alpha') + num(0) + b'\x49', assign(node, '_alpha', member(node, end_alpha)))
    code += condition(member(node, end_alpha) + undefined + b'\x49\x12', restore + assign(node, end_alpha, undefined))
    return code + true_return


def install(movie):
    for index, (tag, data) in enumerate(movie.tags):
        if tag != 59:
            continue
        code = data[2:]
        records = list(actions(code))
        pool = next((body[2:].split(b'\0') for _, _, op, body in records if op == 0x88), [])
        if b'journalPanel' not in pool or b'questEmblems' not in pool:
            continue
        start, inside, end = procedure(code, records, pool, 'questEmblems')
        if b'__OuroborosQuestEnds2K' in code:
            return False
        if code[start:end].rstrip(b'\0') != push(b'\x03') + b'\x3e':
            raise ValueError('Expected the R60 native-only emblem stub')
        block = emblem_actions()
        check_branches(list(actions(block)), len(block))
        # The historical method was neutralized in place, leaving its original
        # 1,382-byte body and register declarations available for current code.
        if len(block) <= end-start:
            compiled = code[:start] + block.ljust(end-start, b'\0') + code[end:]
        else:
            delta = len(block) - (end-start)
            compiled = bytearray(code)
            for pos, following, op, body in records:
                if op in (0x99, 0x9d):
                    distance = struct.unpack('<h', body)[0]
                    shift = int(following + distance >= end) - int(pos >= end)
                    struct.pack_into('<h', compiled, following-2, distance + shift * delta)
            struct.pack_into('<H', compiled, start-2, len(block))
            compiled[start:end] = block
            compiled = bytes(compiled)
        check_branches(list(actions(compiled)), len(compiled))
        movie.tags[index] = (tag, data[:2] + compiled)
        return True
    raise ValueError('OuroborosTheme not found')


def build(check=False):
    for folder in MATERIALS:
        update(ROOT/folder/'Interface/Ouroboros/ouroboros_theme.swf', install, check)


if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
