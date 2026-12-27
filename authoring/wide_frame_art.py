"""Bake the two R60 outer rims at their final physical dimensions.

The approved finish masters supply the alloy palette and machining grain
strength. Every rail is shaded over its whole final length. The corner masks
supply only the cut geometry; their planar metal facets are lit in screen space.
"""
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage as nd

HERE = Path(__file__).resolve().parent
HEIGHT = 1600
RAIL = 18
KNOT = 136
INSET = 7
JOINT = KNOT + INSET + 1
RESAMPLE = Image.Resampling.LANCZOS


@lru_cache(maxsize=2)
def finish_sample(name):
    with Image.open(HERE / 'wide-frame-source' / f'hard-{name}.png') as im:
        guide = np.asarray(im.convert('RGBA'))
    metal = guide[:, :, :3][guide[:, :, 3] > 230]
    brightness = metal @ np.array([.27, .61, .12])
    order = np.argsort(brightness)
    percentiles = [.003, .02, .10, .25, .50, .72, .88, .96, .991, .999]
    anchors = [0, 24, 54, 91, 124, 156, 189, 216, 239, 255]
    swatches = []
    for q in percentiles:
        ix = round(q * (len(order) - 1))
        sample = metal[order[max(0, ix-45):ix+46]].mean(axis=0)
        if name == 'Silver':
            v = sample @ np.array([.27, .61, .12])
            sample = [v*.982, v*.993+1, v*1.003+2]
        else:
            # Oxblood body, cool reflected sky on the cut edges.
            r, g, b = sample
            sample = [r*1.06, g*.63, g*.62 + r*.115 + max(b-g, 0)*.15]
        swatches.append(sample)
    lut = np.stack([np.interp(np.arange(256), anchors, ch)
                    for ch in np.array(swatches).T], axis=-1)
    # Measure high-frequency file marks along the guide's straight top face.
    face = guide[8:13, 180:-180, :3].mean(axis=2).astype(np.float32)
    residual = face - nd.gaussian_filter(face, (.6, 2.5))
    grit = float(np.clip(np.std(residual), 4, 12))
    return np.round(np.clip(lut, 0, 255)).astype('uint8'), grit


def material(level, palette):
    return palette[np.rint(np.clip(level, 0, 255)).astype('uint8')]


def rail(length, side, palette, grit):
    # The cross-section is a sharp outer chamfer, broad filed flat, small inner
    # bevel, and dark return. Eighteen texels is the original R60 rail thickness.
    profile = np.array([19, 40, 95, 227, 240, 178, 91, 106, 112, 116,
                        122, 130, 146, 171, 212, 98, 39, 19], dtype='float32')
    rng = np.random.default_rng(8053 + 89*side + length)
    white = rng.normal(size=(RAIL, length)).astype('float32')
    grain = .65*white + nd.gaussian_filter(white, (.4, 2.2))*1.75
    x = np.arange(length)
    # The flat face reflects broad dark and light shapes. The narrow specular
    # cut loses its reflection where the tool angle changes or the edge oxidizes.
    key_x = np.cumsum(rng.integers(18, 95, length // 15 + 2))
    reflection = np.interp(x, key_x, rng.uniform(-22, 17, len(key_x)))
    wear = nd.gaussian_filter(white, (1.4, 5.5))
    wear /= max(.001, wear.std())
    oxide = np.clip((wear-.45)/1.35, 0, 1)
    spec = np.exp(-((np.arange(RAIL)-3.7)/1.25)**2) + .74*np.exp(-((np.arange(RAIL)-14.2)/1.3)**2)
    catch = np.interp(x, key_x, rng.uniform(-47, 12, len(key_x)))
    level = profile[:, None] + grain*grit*1.35 + reflection + spec[:, None]*catch
    level -= 30*oxide
    level += [6, 2, -8, -4][side]

    # Small groups of native-scale strokes leave occasional bare metal on the
    # filed flats and chipped glints along the chamfer, even in the dyed finish.
    nicks = np.zeros_like(level)
    for _ in range(length // 47):
        cx = rng.integers(length)
        cy = rng.uniform(3, RAIL-3)
        slope = rng.uniform(-.32, .32)
        for _ in range(rng.integers(3, 8)):
            xx = int(np.clip(cx+rng.integers(-8, 9), 0, length-1))
            count = min(rng.integers(3, 18), length-xx)
            pos = np.arange(count)
            yy = cy + rng.uniform(-2.6, 2.6) + slope*pos
            line = np.maximum(0, 1.0 - np.abs(np.arange(RAIL)[:, None] - yy))
            mark = line*np.sin((pos+.5)*np.pi/count)
            level[:, xx:xx+count] -= rng.uniform(9, 42)*mark
            if rng.random() < .29:
                nicks[:, xx:xx+count] += mark*rng.uniform(.36, .68)
    rgb = material(level, palette).astype('float32')
    rgb += np.minimum(nicks, .55)[:, :, None]*(np.array([215, 218, 222])-rgb)
    alpha = np.full((RAIL, length), 255, dtype='uint8')
    alpha[-1, :] = 140
    return np.dstack((rgb.round().astype('uint8'), alpha))


def knot(name, right, bottom, size=KNOT):
    def mask(filename):
        with Image.open(HERE / 'knotwork' / filename) as master:
            im = master.convert('L')
        # Source masks face upper right. Orient before lighting for consistent
        # top-left highlights across the four actual screen corners.
        if not right:
            im = ImageOps.mirror(im)
        if bottom:
            im = ImageOps.flip(im)
        return np.asarray(im).astype('float32') / 255

    cover = mask('menu-metal.png')
    face = mask('menu-ribbons.png')
    scale = cover.shape[1]/size
    def bevel(field):
        dist = nd.distance_transform_edt(field > .5)/scale
        dy, dx = np.gradient(nd.gaussian_filter(dist, 1.1))
        normal = (dx*.62+dy*.79)/np.maximum(np.hypot(dx, dy), 1e-5)
        return dist, normal

    boundary, outer_light = bevel(cover)
    distance, cut_light = bevel(face)
    palette, grit = finish_sample(name)
    rng = np.random.default_rng(2722 + int(right) + 2*int(bottom))
    # These native-pixel variations stay subordinate to the broad planar face.
    grain = rng.normal(size=(size, size)).astype('float32')
    yy, xx = np.indices((size, size))
    abrasion = nd.gaussian_filter(grain, (2.3, 4.8))
    abrasion /= max(.001, abrasion.std())
    mottles = nd.gaussian_filter(grain, (4.8, 9))
    mottles /= max(.001, mottles.std())
    grain = (grain*.72 + nd.gaussian_filter(grain, (.45, 2.6))*1.45)*grit
    grain += 10*np.sin((xx+1.7*yy)/29) + 6*mottles
    grain -= 39*np.clip((.15-abrasion)/1.7, 0, 1)

    # Group scratches along a few actual filing directions. Bare nicks and
    # their adjacent dark lips are individually small relative to each ribbon.
    nicks = np.zeros((size, size), dtype='float32')
    for _ in range(48):
        cx, cy = rng.integers(1, size-2, size=2)
        slope = rng.uniform(-.5, .22)
        for _ in range(rng.integers(3, 9)):
            x0 = int(np.clip(cx+rng.integers(-7,8), 0, size-1))
            span = min(int(rng.integers(3, 15)), size-x0)
            pos = np.arange(span)
            line_y = cy + rng.uniform(-3.5, 3.5) + slope*pos
            weight = np.maximum(0, 1-np.abs(np.arange(size)[:, None]-line_y))
            mark = weight*np.sin((pos+.5)*np.pi/span)
            grain[:, x0:x0+span] -= rng.uniform(15, 42)*mark
            if rng.random() < .33:
                nicks[:, x0:x0+span] += rng.uniform(.3, .72)*mark

    def master_field(native_field):
        return np.asarray(Image.fromarray(native_field).resize(
            (cover.shape[1], cover.shape[0]), Image.Resampling.BILINEAR))

    file_grain = master_field(grain)
    # A real cut has a planar top and a narrow facet, not a rounded radius.
    segments, count = nd.label(face > .5)
    tones = np.array([0] + [136 + (i*19 % 29) for i in range(count)])
    facet = np.where(distance < 1.28, 169 + 79*cut_light, tones[segments])
    lip = np.where(boundary < 1.00, 112 + 93*outer_light, 58)
    level = lip + (facet-lip)*face + file_grain
    rgb = material(level, palette).astype('float32')
    exposed = master_field(np.clip(nicks, 0, .74))*(.55+.45*face)
    rgb += exposed[:, :, None]*(np.array([208, 211, 216])-rgb)
    rgb = rgb.round().astype('uint8')
    out = Image.fromarray(np.dstack((rgb, np.rint(cover*255).astype('uint8'))))
    return out.resize((size, size), RESAMPLE)


def render(finish, width, height=HEIGHT, knot_size=KNOT):
    """Return the wide inventory or native journal rim, in straight RGBA."""
    names = {'silver':'Silver', 'ultra silver':'Silver', 'crimson':'Crimson'}
    name = names[finish.lower().replace('_', ' ').strip()]
    if width not in (3487, 3477):
        raise ValueError(f'Unsupported native outer-frame width: {width}')
    palette, grit = finish_sample(name)
    top, left, bottom, right = [rail(n, side, palette, grit) for side, n in
                               enumerate((width, height, width, height))]
    out = Image.new('RGBA', (width, height))
    # Stop the long rails at the joint boundaries. Within each joint a single
    # casting supplies both adjoining rail ends and one interlaced knot.
    out.paste(Image.fromarray(top[:, JOINT:-JOINT]), (JOINT, 0))
    out.paste(Image.fromarray(bottom[::-1, JOINT:-JOINT]), (JOINT, height-RAIL))
    out.paste(Image.fromarray(left[:, JOINT:-JOINT].transpose(1, 0, 2)), (0, JOINT))
    out.paste(Image.fromarray(right[::-1, JOINT:-JOINT].transpose(1, 0, 2)), (width-RAIL, JOINT))
    y, x = np.indices((JOINT, JOINT))
    d = np.minimum(x,y)
    for is_bottom, horizontal in ((False, top), (True, bottom)):
        for is_right, vertical in ((False, left), (True, right)):
            hx = width-1-x if is_right else x
            vy = height-1-y if is_bottom else y
            joint = np.where((y <= x)[:, :, None],
                             horizontal[y.clip(0, RAIL-1), hx],
                             vertical[x.clip(0, RAIL-1), vy])
            joint[d >= RAIL] = 0
            if is_right:
                joint = joint[:, ::-1]
            if is_bottom:
                joint = joint[::-1]
            joint = Image.fromarray(np.ascontiguousarray(joint))
            casting = knot(name, is_right, is_bottom, knot_size)
            ox = JOINT - INSET - knot_size if is_right else INSET
            oy = JOINT - INSET - knot_size if is_bottom else INSET
            joint.alpha_composite(casting, (ox, oy))
            out.paste(joint, (width-JOINT if is_right else 0, height-JOINT if is_bottom else 0))
    return out
