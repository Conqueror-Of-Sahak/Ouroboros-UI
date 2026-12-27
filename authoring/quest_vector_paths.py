"""Read the original Journal and CNO fills from their native SWF edge graphs."""
from collections import defaultdict
from swf import Bits, read_matrix, read_rect


def path_from_edges(edges, closed=False):
    first = edges[0][0]
    commands = [f'M{first[0]} {first[1]}']
    for start, control, end in edges:
        if control is None:
            commands.append(f'L{end[0]} {end[1]}')
        else:
            commands.append(f'Q{control[0]} {control[1]} {end[0]} {end[1]}')
    if closed:
        if edges[-1][2] != first:
            raise ValueError('Fill contour does not return to its starting point')
        commands.append('Z')
    return ' '.join(commands)


def fill_path(edges):
    # Flash may change strokes, move the pen, and even reverse direction before
    # continuing the same filled border. Join only coincident directed vertices.
    outgoing = defaultdict(list)
    for edge in reversed(edges):
        outgoing[edge[0]].append(edge)
    paths = []
    for first, _, _ in edges:
        while outgoing[first]:
            part = []
            point = first
            while True:
                if not outgoing[point]:
                    raise ValueError(f'Unclosed native fill at {point}, starting at {first}')
                edge = outgoing[point].pop()
                part.append(edge)
                point = edge[2]
                if point == first:
                    break
            paths.append(path_from_edges(part, True))
    return ' '.join(paths)


def shape_paths(movie, cid):
    """Return original twip bounds and painter-ordered, per-style SVG paths.

    paint is {rgba:[r,g,b,a]} or {bitmap:id, matrix:[a,b,c,d,x,y], type:n}.
    Style ids are 1-based within each layer. Every fill is compound (incl. holes).
    """
    code, data = next((c, d) for c, d in movie.tags
                      if c in (2, 22, 32, 83) and int.from_bytes(d[:2], 'little') == cid)
    bounds, n = read_rect(data[2:])
    offset = 2 + n
    rule = 'evenodd'
    if code == 83:
        _, n = read_rect(data[offset:])
        offset += n
        if data[offset] & 4:
            rule = 'nonzero'
        offset += 1
    def read(n):
        nonlocal offset
        value = data[offset:offset+n]
        if len(value) != n:
            raise ValueError('Truncated shape style')
        offset += n
        return value
    def integer(n):
        return int.from_bytes(read(n), 'little')
    def count():
        n = integer(1)
        return integer(2) if n == 255 and code != 2 else n
    def color():
        return dict(rgba=list(read(4)) if code >= 32 else list(read(3)) + [255])
    def paint():
        nonlocal offset
        kind = integer(1)
        if kind == 0:
            return color()
        if kind not in (64, 65, 66, 67):
            raise ValueError(f'Unexpected ornament paint {kind:#x}')
        bitmap = integer(2)
        matrix, size = read_matrix(data[offset:])
        offset += size
        return dict(bitmap=bitmap, matrix=matrix, type=kind)
    def styles():
        fills = [paint() for _ in range(count())]
        lines = []
        for _ in range(count()):
            width = integer(2)
            flags1, flags2 = read(2) if code == 83 else (0, 0)
            caps = ('round', 'butt', 'square')
            join = ('round', 'bevel', 'miter')[(flags1 >> 4) & 3]
            miter = integer(2)/256 if join == 'miter' else 4
            lines.append(dict(width=width, cap=caps[flags1 >> 6], end_cap=caps[flags2 & 3],
                              join=join, miter=miter, no_close=bool(flags2 & 4),
                              paint=paint() if flags1 & 8 else color()))
        return fills, lines

    fills, lines = styles()
    bit = Bits(data)
    bit.p = offset * 8
    def restyle():
        nonlocal offset
        bit.align()
        offset = bit.offset
        new_styles = styles()
        bit.p = offset * 8
        return new_styles
    return bounds, _edge_paths(bit, rule, fills, lines, restyle)


def journal_fill_path(records):
    """Read one unpainted Journal shape's records, which use a single fill."""
    paths = _edge_paths(Bits(records), 'evenodd', [{}], [], None)
    if len(paths) != 1:
        raise ValueError('Expected exactly one Journal ornament fill')
    return paths[0]['d']


def _edge_paths(bit, rule, fills, lines, restyle):
    fb, lb = bit.u(4), bit.u(4)
    fill0 = fill1 = line = layer = 0
    x = y = 0
    paths = []
    sides = defaultdict(list)
    strokes = defaultdict(list)
    stroke_run = None

    def finish_layer():
        for idx, paint_style in enumerate(fills, 1):
            if sides[idx]:
                paths.append(dict(kind='fill', style=idx, layer=layer, d=fill_path(sides[idx]),
                                  fill_rule=rule, paint=paint_style))
        for idx, line_style in enumerate(lines, 1):
            if strokes[idx]:
                d = ' '.join(path_from_edges(run, not line_style['no_close'] and run[0][0] == run[-1][2])
                             for run in strokes[idx])
                paths.append(dict(kind='stroke', style=idx, layer=layer, d=d, **line_style))
                if line_style['cap'] != line_style['end_cap']:
                    # SVG has one stroke-linecap; keep the asymmetric Flash caps
                    # by painting its round endpoints onto a butt-ended centerline.
                    style = paths[-1]
                    if {style['cap'], style['end_cap']} != {'round','butt'}:
                        raise ValueError('Unsupported square-ended asymmetric quest outline')
                    radius = style['width'] / 2
                    cap_d = []
                    for run in strokes[idx]:
                        if run[0][0] == run[-1][2] and not style['no_close']:
                            continue
                        x, y = run[0][0] if style['cap'] == 'round' else run[-1][2]
                        cap_d.append(f'M{x-radius:g} {y} a{radius:g} {radius:g} 0 1 0 {2*radius:g} 0 '
                                     f'a{radius:g} {radius:g} 0 1 0 {-2*radius:g} 0 Z')
                    style['svg_cap'] = 'butt'
                    if cap_d:
                        paths.append(dict(kind='fill', layer=layer, style=idx, role='stroke-cap',
                                          d=' '.join(cap_d), fill_rule='nonzero', paint=style['paint']))
        sides.clear()
        strokes.clear()

    while True:
        if bit.u(1):
            straight, n = bit.u(1), bit.u(4)+2
            start = (x, y)
            control = None
            if straight:
                if bit.u(1):
                    x += bit.s(n)
                    y += bit.s(n)
                elif bit.u(1):
                    y += bit.s(n)
                else:
                    x += bit.s(n)
            else:
                control = (x+bit.s(n), y+bit.s(n))
                x, y = control[0]+bit.s(n), control[1]+bit.s(n)
            edge = (start, control, (x, y))
            if fill1 != fill0:
                if fill1:
                    sides[fill1].append(edge)
                if fill0:
                    sides[fill0].append(((x, y), control, start))
            if line:
                if stroke_run is None:
                    stroke_run = []
                    strokes[line].append(stroke_run)
                stroke_run.append(edge)
            continue
        flags = bit.u(5)
        if not flags:
            finish_layer()
            break
        if flags & 1:
            n = bit.u(5)
            x, y = bit.s(n), bit.s(n)
            stroke_run = None
        if flags & 2:
            fill0 = bit.u(fb)
        if flags & 4:
            fill1 = bit.u(fb)
        if flags & 8:
            new_line = bit.u(lb)
            if new_line != line:
                stroke_run = None
            line = new_line
        if flags & 16:
            # The original CNO sprite explicitly clears its active styles here
            # and starts a new overpaint layer with local indices.
            if fill0 or fill1 or line:
                raise ValueError('Unsupported persistent style across new ornament layer')
            finish_layer()
            layer += 1
            if restyle is None:
                raise ValueError('Unexpected new style table in a Journal ornament')
            fills, lines = restyle()
            fb, lb = bit.u(4), bit.u(4)
            stroke_run = None
    return paths
