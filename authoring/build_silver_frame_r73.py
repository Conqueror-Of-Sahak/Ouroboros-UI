#!/usr/bin/env python3
"""Bake the R73 open Nordic frame from its native path specification.

This is a deterministic material renderer, not a raster edit or screenshot.
The original open triquetra paths are swept into flattened, bevelled silver
bands, then shaded under one screen-space environment. In particular, the
right/bottom tiles are re-lit geometry, never mirrored photographs of metal.
The one atlas is consumed unchanged by native, Scaleform and browser clients.
"""
from __future__ import annotations

import hashlib
import json
import math
from pathlib import Path
import struct
import zlib

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

from nordic_frame_r71 import PATHS
from swf import Movie, bitmap_shape, place, rect, tag, tags

ROOT = Path(__file__).resolve().parents[1]
INVENTORY = ROOT / 'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r73'
THEME = ROOT / 'runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r73'
ATLAS_SIZE = (2048, 2048)
TILE_SIZE = 256
SUPERSAMPLE = 2
BAND_WIDTH = 9.0
SEED = 730912
REGIONS = {
    'TL': [0, 0, 256, 256],
    'TR': [272, 0, 256, 256],
    'BL': [544, 0, 256, 256],
    'BR': [816, 0, 256, 256],
    'H': [0, 2040, 2048, 8],
    'V': [1140, 0, 8, 2024],
}


def unit(v):
    a = np.asarray(v, dtype=np.float64)
    return a / np.linalg.norm(a, axis=-1, keepdims=True)


def smoothstep(a, b, value):
    t = np.clip((value-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def band_sdf(x, y, points, half_width):
    """Sweep a band; interior joins rounded, external ends neatly mitred.

    Flat end caps preserve the source design's deliberate over/under gaps.
    Round caps on these short gaps would weld distinct knot arms together.
    """
    distance = np.full_like(x, 1e6)
    for index, (a, b) in enumerate(zip(points[:-1], points[1:])):
        delta = b-a
        length = float(np.linalg.norm(delta))
        tangent = delta/length
        dx, dy = x-a[0], y-a[1]
        along = dx*tangent[0] + dy*tangent[1]
        across = np.abs(-dx*tangent[1] + dy*tangent[0])
        beyond = np.maximum(-along, np.maximum(along-length, 0))
        d = np.hypot(across, beyond)-half_width
        if index == 0:
            d = np.maximum(d, -along)
        if index == len(points)-2:
            d = np.maximum(d, along-length)
        distance = np.minimum(distance, d)
    # Closely sampled interior capsules must not round over an external cap.
    # Keep these planes local so a curving arm may pass behind its own endpoint.
    for point,tangent,sign in ((points[0],unit(points[1]-points[0]),-1),
                               (points[-1],unit(points[-1]-points[-2]),1)):
        dx,dy=x-point[0],y-point[1]
        cap=sign*(dx*tangent[0]+dy*tangent[1])
        near=np.hypot(dx,dy)<half_width*1.65
        distance=np.where(near,np.maximum(distance,cap),distance)
    return distance


def normalise_noise(rng, shape, sigma):
    field = gaussian_filter(rng.normal(size=shape), sigma, mode='wrap')
    return (field-field.mean()) / max(float(field.std()), 1e-9)


def surface_detail(x, y, rng, pixel_size, rail=False):
    """Fine dents and scratches modulate roughness/height, not transparency."""
    shape = x.shape
    fine = normalise_noise(rng, shape, max(.5, .16/pixel_size))
    hammer = normalise_noise(rng, shape, max(1., .72/pixel_size))
    cloudy = normalise_noise(rng, shape, max(2., 4.2/pixel_size))
    scratches = np.zeros(shape)
    # Short tool marks, with several directions rather than a drawn-line motif.
    area = (x.max()-x.min()) * (y.max()-y.min())
    count = max(8, round(area*.075))
    for _ in range(count):
        cx = rng.uniform(x.min(), x.max())
        cy = rng.uniform(y.min(), y.max())
        angle = rng.uniform(-math.pi, math.pi)
        tx, ty = math.cos(angle), math.sin(angle)
        dx, dy = x-cx, y-cy
        along = dx*tx + dy*ty
        across = -dx*ty + dy*tx
        length = rng.uniform(.38, 1.8)
        width = rng.uniform(.025, .065)
        stroke = np.exp(-np.square(across/width)*.5)
        stroke *= 1-smoothstep(length*.65, length, np.abs(along))
        scratches += stroke*rng.uniform(.5, 1.)
    pits = np.maximum(normalise_noise(rng, shape, max(.5, .10/pixel_size))-2.15, 0)
    pits = gaussian_filter(pits, max(.4, .065/pixel_size), mode='wrap')
    # Micro-height must remain micro-height: coarse high-contrast normal noise
    # reads as granite, whereas worn silver retains broad coherent reflections.
    detail = .006*hammer + .002*fine - .008*scratches - .012*pits
    return detail, cloudy, fine, scratches, pits


def shade_silver(height, depth, x, y, detail_fields, pixel_size, half_width, rail=False):
    """Conductor shading with broad studio-like sky reflections and patina.

    A flattened crown with sloped facets is intentionally different from a
    round chrome tube. Silver is neutral; warm tarnish is limited to crevices.
    This is a baked visual material, not a claim that the host has PBR lighting.
    """
    detail, cloudy, fine, scratches, pits = detail_fields
    # Height noise fades on the bevel: wear never breaks the silhouette.
    crown = smoothstep(.15, 1.3, depth)
    height = height + detail*crown
    gy, gx = np.gradient(height, pixel_size)
    normals = unit(np.stack((-gx, -gy, np.ones_like(height)), axis=-1))
    view = unit([-.035, -.025, 1.])
    ndv = np.maximum(np.sum(normals*view, axis=-1), 0)
    reflection = 2*ndv[...,None]*normals-view
    key = unit([-.38, -.49, .78])
    fill = unit([.68, .16, .72])
    rear = unit([-.10, .82, .56])
    side = unit([-.62, -.70, .33])
    keydot = np.clip(np.sum(reflection*key, axis=-1), 0, 1)
    filldot = np.clip(np.sum(reflection*fill, axis=-1), 0, 1)
    reardot = np.clip(np.sum(reflection*rear, axis=-1), 0, 1)
    sidedot = np.clip(np.sum(reflection*side, axis=-1), 0, 1)
    # Wide bright window, restrained small glints, darker reflected ground.
    sky = .014 + .028*smoothstep(-.65, .5, -reflection[...,1])
    # A reflected tall window across the broad face and a much brighter key
    # on the upward-facing bevels supply real metal's light/dark separation.
    window = .25*np.exp(-np.square((reflection[...,1]+.12)/.29))
    window *= np.exp(-np.square((reflection[...,0]+.06)/.9))
    specular = 1.2*keydot**14 + 1.05*keydot**48 + window
    specular += 1.08*sidedot**12 + .80*sidedot**64
    specular += .17*filldot**15 + .027*reardot**14
    roughness = np.clip(.31 + .009*cloudy + .006*fine + .016*scratches, .26, .42)
    specular *= 1.08-.65*(roughness-.26)
    illumination = sky + specular
    # The broad crown retains its own silver highlight, bevels carry contrast.
    lambert = np.maximum(np.sum(normals*key, axis=-1), 0)
    illumination += .016*lambert
    metallic = np.array([.93, .955, .975])
    color = illumination[...,None] * metallic
    # Soft nonuniform patination, mostly along the lower edge of the bevel.
    edge = 1-smoothstep(.15, .85, depth)
    patina = np.clip(.032+.005*cloudy+.014*edge, .008, .080)
    color *= (1-patina[...,None])
    color *= (1-.025*np.clip(pits, 0, 2)-.019*scratches)[...,None]
    color += .0014*cloudy[...,None] + .0005*fine[...,None]
    color += edge[...,None]*np.array([.008, .004, -.001])
    # Filmic compression keeps bright scratches below flat white clipping.
    color = np.maximum(color, 0)
    color = color/(color+.42)
    color = np.power(color, 1/2.2)
    color = np.clip(color, 0, 1)
    return color


def render_geometry(width, height, logical_width, logical_height, distances, seed, half_width, rail=False):
    """Rasterise extruded silver bands with a narrow contact shadow only."""
    pixel_size = logical_width/width
    yy, xx = np.mgrid[:height, :width]
    x = (xx+.5)*pixel_size
    y = (yy+.5)*(logical_height/height)
    detail_fields = surface_detail(x,y,np.random.default_rng(seed),pixel_size,rail)
    rgba = np.zeros((height, width, 4), dtype=np.float64)
    for index, distance in enumerate(distances(x, y)):
        depth = -distance
        # 1.25 logical-unit bevel leaves a deliberately wide, almost flat face.
        bevel = smoothstep(0, 1.25 if not rail else 1.0, depth)
        camber = .88*(1-np.square(np.clip(1-depth/half_width,0,1)))
        profile = 1.22*bevel+camber
        profile[depth<=0] = 0
        rgb = shade_silver(profile, depth, x, y, detail_fields, pixel_size, half_width, rail)
        alpha = smoothstep(-pixel_size*.6, pixel_size*.6, depth)
        # Tiny contact occlusion helps separate crossing bands without a drawn
        # black outline or a solid backing plate. Fully open regions stay clear.
        shadow = .22*np.exp(-np.maximum(distance,0)/.24)
        shadow *= (distance>0) & (distance<.65)
        shadow_alpha = shadow*(1-alpha)
        a = shadow_alpha + alpha
        src_rgb = (rgb*alpha[...,None] + np.array([.035,.038,.041])*shadow_alpha[...,None])
        dst_alpha = rgba[...,3]
        out_alpha = a + dst_alpha*(1-a)
        premultiplied = src_rgb + rgba[...,:3]*dst_alpha[...,None]*(1-a[...,None])
        rgba[...,:3] = premultiplied/np.maximum(out_alpha[...,None],1e-10)
        rgba[...,3] = out_alpha
    return Image.fromarray(np.uint8(np.round(np.clip(rgba,0,1)*255)), 'RGBA')


def corner(orientation):
    right = orientation[1]=='R'
    bottom = orientation[0]=='B'
    # Retain the user's path proportions. The slight inset contains the wider
    # raised bands and their antialiasing wholly inside the 100×100 tile.
    paths = [np.array(p, dtype=float)*.93 + np.array([5.7,3.0]) for p in PATHS]
    for p in paths:
        if right: p[:,0] = 100-p[:,0]
        if bottom: p[:,1] = 100-p[:,1]
    def distances(x, y):
        return [band_sdf(x,y,p,BAND_WIDTH/2) for p in paths]
    size = TILE_SIZE*SUPERSAMPLE
    im = render_geometry(size,size,100,100,distances,SEED,BAND_WIDTH/2)
    return im.resize((TILE_SIZE,TILE_SIZE),Image.Resampling.LANCZOS)


def rail(vertical=False):
    w,h = (8,2024) if vertical else (2048,8)
    logical_w,logical_h = w,h
    def distances(x,y):
        return [np.abs((x if vertical else y)-4)-3]
    im = render_geometry(w*SUPERSAMPLE,h*SUPERSAMPLE,logical_w,logical_h,
                         distances,SEED+881,3,True)
    return im.resize((w,h),Image.Resampling.LANCZOS)


def asset_metrics(image):
    rgba = np.asarray(image)
    a = rgba[...,3]
    opaque = a>240
    luminance = np.sum(rgba[...,:3]*np.array([.2126,.7152,.0722]),axis=-1)
    color = luminance[opaque]
    ys,xs = np.where(a>4)
    return {
        'alphaBounds': [int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)],
        'transparentFraction': round(float(np.mean(a==0)),6),
        'opaqueFraction': round(float(np.mean(opaque)),6),
        'metalLuminancePercentiles': [round(float(v),2) for v in np.percentile(color,[5,25,50,75,95])],
        'metalLuminanceStd': round(float(color.std()),3),
        'clippedWhiteMetalFraction': round(float(np.mean(np.all(rgba[opaque,:3]>=250,axis=-1))),6),
        'sha256Rgba': hashlib.sha256(rgba.tobytes()).hexdigest(),
    }


def build_swf(image, target):
    """Passive library containing one bitmap and six cropped exported sprites."""
    rgba = np.asarray(image,dtype=np.uint16)
    argb = np.empty_like(rgba,dtype=np.uint8)
    argb[...,0] = rgba[...,3]
    argb[...,1:] = (rgba[...,:3]*rgba[...,3:4]+127)//255
    encoded = zlib.compress(argb.tobytes(),9)
    w,h=image.size
    definitions=[tag(36,struct.pack('<HBHH',1,5,w,h)+encoded)]
    exports=[]
    for index,(key,(x,y,rw,rh)) in enumerate(REGIONS.items()):
        shape_id=10+index*2
        sprite_id=shape_id+1
        definitions.append(bitmap_shape(shape_id,[0,rw*20,0,rh*20],1,20,20,-x*20,-y*20))
        definitions.append(tag(39,struct.pack('<HH',sprite_id,1)+place(shape_id)+tag(1)+tag(0)))
        exports.append((sprite_id,('FrameRail_' if key in ('H','V') else 'FrameCorner_')+key))
    definitions.append(tag(56,struct.pack('<H',len(exports))+b''.join(struct.pack('<H',i)+n.encode()+b'\0' for i,n in exports)))
    # A library-only root prevents a complete atlas flashing before attachMovie.
    definitions.extend([tag(1),tag(0)])
    movie=Movie(8,rect([0,w*20,0,h*20])+struct.pack('<HH',30*256,1),list(tags(b''.join(definitions))))
    movie.write(target)
    decoded=Movie.read(target)
    assert [(struct.unpack('<HH',d[3:7])) for c,d in decoded.tags if c==36]==[ATLAS_SIZE]
    assert not any(c in (12,59,82) for c,d in decoded.tags), 'Material movie must be passive'
    assert not any(c in (4,26,70) for c,d in decoded.tags), 'Library root must never display the atlas'
    assert len([1 for c,d in decoded.tags if c==39])==6
    return [name for _,name in exports]


def main():
    atlas=Image.new('RGBA',ATLAS_SIZE,(0,0,0,0))
    pieces={key:corner(key) for key in ('TL','TR','BL','BR')}
    pieces.update(H=rail(),V=rail(True))
    metrics={}
    for key,im in pieces.items():
        x,y,w,h=REGIONS[key]
        assert im.size==(w,h)
        atlas.paste(im,(x,y))
        metrics[key]=asset_metrics(im)
        # Nothing opaque may be clipped at a corner tile boundary.
        if len(key)==2:
            a=np.array(im)[...,3]
            assert max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max())==0
            assert metrics[key]['transparentFraction']>.55
    for path in (INVENTORY,THEME):
        path.mkdir(parents=True,exist_ok=True)
        atlas.save(path/'weathered-silver-frame.png',optimize=True)
    png=INVENTORY/'weathered-silver-frame.png'
    assert png.read_bytes()==(THEME/png.name).read_bytes()
    exports=build_swf(atlas,THEME/'weathered-silver-frame.swf')
    data={
        'revision':75,
        'asset':'r73/weathered-silver-frame.png',
        'width':ATLAS_SIZE[0], 'height':ATLAS_SIZE[1],
        'colorSpace':'sRGB', 'alpha':'straight',
        'source':'Code-native open triquetra PATHS from nordic_frame_r71.py; deterministic silver heightfield bake',
        'sourcePathsSha256':hashlib.sha256(json.dumps(PATHS,separators=(',',':')).encode()).hexdigest(),
        'pngSha256':hashlib.sha256(png.read_bytes()).hexdigest(),
        'pngBytes':png.stat().st_size,
        'lighting':'All six parts re-shaded in screen space under one upper-left silver reflection; do not mirror rendered tiles',
        'material':{'flattenedBandWidth':BAND_WIDTH,'cornerLogicalSize':100,'bevelWidth':1.25,
                    'sourcePathTransform':{'scale':.93,'offset':[5.7,3.0]},
                    'cornerRailCenterlineLogical':8,
                    'railLogicalSize':[2048,8],'railMetalThickness':6,
                    'weathering':'Fine shallow hammer marks, scratches and micro-pits; mild recess patina',
                    'pbrRuntimeRequired':False,'seed':SEED},
        'sampling':{'filter':'linear','address':'clamp','premultipliedOnGpu':False,
                    'cornerPlacement':'Tile is the complete 100×100 logical corner. Place TL at (left,top), TR at (right-c,top), BL at (left,bottom-c), BR at (right-c,bottom-c). Never mirror tiles.',
                    'railPlacement':'Draw H at target length×8; V at 8×target length. Metal occupies the central 6 px.',
                    'railTiling':'Forbidden: use one continuous source crop, uniformly scaled.',
                    'tint':[1,1,1,1]},
        'regions':{key:{'sourceRect':r,'uv':[r[0]/2048,r[1]/2048,(r[0]+r[2])/2048,(r[1]+r[3])/2048],
                        'logicalSize':([100,100] if len(key)==2 else ([256,8] if key=='H' else [8,256])),
                        'metrics':metrics[key]} for key,r in REGIONS.items()},
        'swf':{'asset':'r73/weathered-silver-frame.swf','stage':[2048,2048],
               'embeddedBitmapCount':1,'passive':True,'rootPlacement':False,'exports':exports,
               'sha256':hashlib.sha256((THEME/'weathered-silver-frame.swf').read_bytes()).hexdigest()},
    }
    text=json.dumps(data,indent=2)+'\n'
    (ROOT/'authoring/weathered-silver-frame-r73.json').write_text(text)
    for path in (INVENTORY,THEME):
        (path/'weathered-silver-frame.json').write_text(text)
    print(json.dumps({'pngBytes':data['pngBytes'],'swfBytes':(THEME/'weathered-silver-frame.swf').stat().st_size,
                      'regions':metrics},indent=2))


if __name__=='__main__':
    main()
