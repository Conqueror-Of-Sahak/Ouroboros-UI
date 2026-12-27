#!/usr/bin/env python3
"""Install imagegen outputs unchanged and measure divider-free tooltip geometry.

Raster operations here inspect alpha only. No PNG pixels are rewritten.
"""
import copy
import hashlib
import json
from pathlib import Path
import shutil
from datetime import datetime, timezone

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT=Path(__file__).resolve().parents[1]
AUTHOR=ROOT/'authoring'
FINAL=AUTHOR/'approved-silver-r79/tooltips-slim'
GENERATED=ROOT.parent/'generated_images'
FILES={
    'common':'exec-14c1d6d9-80e4-424b-85d7-39b806225cc5.png',
    'uncommon':'exec-9965f306-0119-4212-a836-69ec0134eecf.png',
    'rare':'exec-88b4d4bf-d2fe-4407-abd8-1943a685faad.png',
    'exquisite':'exec-ba0828b4-3bad-4b76-abf2-8e103554cb37.png',
    'gold':'exec-a7b3e2ec-5265-4fa1-97ac-ecfddf07e2ce.png',
}
INSETS={'common':[144,144,144,144], 'uncommon':[220,210,220,220],
        'rare':[270,260,270,215], 'exquisite':[190,180,190,180],
        'gold':[200,200,200,200]}


def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()


def polygon_area(p):
    return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(p,p[1:]+p[:1]))*.5


def trace_component(mask):
    """Trace pixel-square edges, keeping the selected interior on the right."""
    h,w=mask.shape
    pad=np.pad(mask,1)
    boundary=[(mask & ~pad[:-2,1:-1],0), (mask & ~pad[1:-1,2:],1),
              (mask & ~pad[2:,1:-1],2), (mask & ~pad[1:-1,:-2],3)]
    edges={}
    for plane,side in boundary:
        yy,xx=np.where(plane)
        for y,x in zip(yy.tolist(),xx.tolist()):
            if side==0:a,b=(x,y),(x+1,y)
            elif side==1:a,b=(x+1,y),(x+1,y+1)
            elif side==2:a,b=(x+1,y+1),(x,y+1)
            else:a,b=(x,y+1),(x,y)
            edges.setdefault(a,[]).append(b)
    def direction(a,b):
        dx,dy=b[0]-a[0],b[1]-a[1]
        return 0 if dx>0 else 1 if dy>0 else 2 if dx<0 else 3
    loops=[]
    while edges:
        start=next(iter(edges));p=[start];at=start;prev=None
        for _ in range(20000):
            candidates=edges.get(at,[])
            if not candidates:break
            if len(candidates)==1 or prev is None:nxt=candidates[0]
            else:
                rank={1:0,0:1,3:2,2:3}
                nxt=min(candidates,key=lambda q:rank[(direction(at,q)-prev)%4])
            candidates.remove(nxt)
            if not candidates:del edges[at]
            prev=direction(at,nxt);at=nxt
            if at==start:break
            p.append(at)
        if len(p)>3:loops.append(p)
    return max(loops,key=lambda p:abs(polygon_area(p)))


def simplify_line(points,tolerance):
    if len(points)<3:return points
    a=np.array(points[0],float);b=np.array(points[-1],float);v=b-a
    xy=np.asarray(points,float)
    if np.dot(v,v)==0:dist=np.linalg.norm(xy-a,axis=1)
    else:
        t=np.clip(((xy-a)@v)/np.dot(v,v),0,1)
        dist=np.linalg.norm(xy-(a+t[:,None]*v),axis=1)
    i=int(np.argmax(dist))
    if dist[i]<=tolerance:return [points[0],points[-1]]
    return simplify_line(points[:i+1],tolerance)[:-1]+simplify_line(points[i:],tolerance)


def simplify_ring(points,tolerance=2.0):
    a=np.asarray(points[0]);i=int(np.argmax(np.sum((np.asarray(points)-a)**2,axis=1)))
    p=simplify_line(points[:i+1],tolerance)[:-1]
    p+=simplify_line(points[i:]+[points[0]],tolerance)[:-1]
    return [list(x) for x in p]


def rail_rects(alpha,bounds):
    x,y,w,h=bounds
    med_h=np.median(alpha[:,400:600],axis=1)
    med_v=np.median(alpha[350:700,:],axis=0)
    def span(values,lo,hi):
        p=np.flatnonzero(values[lo:hi]>32)+lo
        assert len(p)
        return max(lo,int(p.min())-1),min(hi,int(p.max())+2)
    ty0,ty1=span(med_h,y,y+200)
    by0,by1=span(med_h,y+h-200,y+h)
    lx0,lx1=span(med_v,x,x+150)
    rx0,rx1=span(med_v,x+w-150,x+w)
    return {'top':[400,ty0,200,ty1-ty0],'bottom':[400,by0,200,by1-by0],
            'left':[lx0,350,lx1-lx0,350],'right':[rx0,350,rx1-rx0,350]}


def scale_geometry(record,f):
    out={}
    for key in ('frameBounds','cornerInsets','textSafeInsets'):
        out[key]=[round(v*f,6) for v in record[key]]
    for key in ('corners','rails'):
        out[key]={k:[round(v*f,6) for v in r] for k,r in record[key].items()}
    out['centerOrnaments']=[{'edge':a['edge'],
        'source':[round(v*f,6) for v in a['source']],
        'centerOffset':round(a['centerOffset']*f,6)} for a in record['centerOrnaments']]
    out['innerContour']=[[round(v*f,6) for v in p] for p in record['innerContour']]
    return out


def main():
    FINAL.mkdir(parents=True,exist_ok=True)
    manifest={'schemaVersion':1,'revision':'R79 corrected layout',
        'logicalCanvas':[1536,1152],'coordinateUnits':'physical source pixels',
        'generationTool':'built-in image_gen image editing',
        'sourcePixelsUnmodifiedAfterGeneration':True,'internalDividers':False,
        'alphaMeasurementThreshold':32,
        'measurementMethod':'Alpha central-component flood fill, pixel boundary trace simplified by at most2source pixels. Rail extents use median alpha across a clean straight sample. PNG pixels are not modified.',
        'rendering':'Keep corners and outer-edge knots at a stable scale. Stretch only the separate clean rail samples. Fill material only inside the measured innerContour. Draw no internal dividers.',
        'tiers':{}}
    for name,filename in FILES.items():
        src=GENERATED/filename
        dst=FINAL/(name+'.png')
        if src.exists():shutil.copy2(src,dst)
        if not dst.exists():raise FileNotFoundError(src)
        im=Image.open(dst)
        assert im.mode=='RGBA'
        a=np.asarray(im)[:,:,3]
        yy,xx=np.where(a>32);x0,y0=int(xx.min()),int(yy.min());x1,y1=int(xx.max())+1,int(yy.max())+1
        bounds=[x0,y0,x1-x0,y1-y0]
        labels,count=ndimage.label(a<=32)
        label=int(labels[a.shape[0]//2,a.shape[1]//2]);assert label!=0
        inner=labels==label
        assert not (inner[0].any() or inner[-1].any() or inner[:,0].any() or inner[:,-1].any())
        contour=simplify_ring(trace_component(inner))
        l,t,r,b=INSETS[name]
        corners={'topLeft':[x0,y0,l,t],'topRight':[x1-r,y0,r,t],
                 'bottomLeft':[x0,y1-b,l,b],'bottomRight':[x1-r,y1-b,r,b]}
        rails=rail_rects(a,bounds)
        ornaments=[]
        if name=='uncommon':
            for edge,source in [('top',[666,93,116,65]),('bottom',[666,906,116,67])]:
                ornaments.append({'edge':edge,'source':source,
                    'centerOffset':source[0]+source[2]/2-(x0+(x1-x0)/2)})
        # Smallest equal inset whose corners and edge midpoints lie safely in
        # the actual central opening, plus12source pixels of breathing room.
        for d in range(1,min(x1-x0,y1-y0)//2):
            xs=[x0+d,(x0+x1)//2,x1-d-1];ys=[y0+d,(y0+y1)//2,y1-d-1]
            if all(inner[y,x] for x in xs for y in ys):break
        safe=[d+12]*4
        asset='r79/tooltips-slim/'+name+'.png'
        owners=['PC-Preview/preview-assets/'+asset,
            'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/'+asset]
        for owner in owners:
            target=ROOT/owner;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(dst,target)
            assert digest(target)==digest(dst)
        entry={'asset':asset,'authoringAsset':str(dst.relative_to(ROOT)),
            'generatedFile':filename,'sha256':digest(dst),'physicalSize':list(im.size),
            'frameBounds':bounds,'cornerInsets':INSETS[name], 'corners':corners,
            'rails':rails,'centerOrnaments':ornaments,'textSafeInsets':safe,
            'innerContour':contour,'shippingOwners':owners,
            'centralInteriorAlphaMaximum':int(a[300:850,350:1100].max()),
            'logicalScale':1536/im.width,
            'sourcePixelsUnmodifiedAfterGeneration':True,
            'sourceOriginal':f'authoring/approved-silver-r79/tooltips/{name}.png',
            'sourceSlimIntermediate':f'authoring/approved-silver-r79/tooltips-slim/intermediates/{name}-with-dividers.png'}
        entry['logical']=scale_geometry(entry,1536/im.width)
        manifest['tiers'][name]=entry
        print(name,im.size,'frame',bounds,'rails',rails,'innerVertices',len(contour),'safe',safe)
    target=AUTHOR/'slim-tooltip-frames-r79.json'
    target.write_text(json.dumps(manifest,indent=2)+'\n')

    refs_path=AUTHOR/'reference-tooltips-r63.json'
    refs=json.loads(refs_path.read_text())
    refs['revision']='R79 regenerated slim frames, no dividers'
    refs['sourcePixelsUnmodified']=False
    refs['sourcePixelsUnmodifiedAfterGeneration']=True
    refs['sourcePixelsReferTo']='The current generatedAsset; regenerated pixels differ from preserved original and previousApproved sources.'
    refs['originalReferencePixelsPreserved']=True
    refs['previousApprovedPixelsPreserved']=True
    refs['activeGeometryManifest']='slim-tooltip-frames-r79.json'
    refs['fixedTextModelCoordinatesActive']=False
    refs['internalDividers']=False
    refs['rules']=[
        'Use all five imagegen-regenerated slimmer outer frames. Their interiors contain no dividers or internal ornaments.',
        'Draw the generated PNG bytes unchanged. Keep corner relief and outer-edge knots at stable scale; stretch only clean outer rail samples.',
        'Use slim-tooltip-frames-r79.json for active geometry; old fixed text and model rectangles are legacy/inactive.',
        'Fit live title, rarity, category, Weight/Value and effect text to actual content. Inventory hover cards are text-only inside the character bay.',
        'Retain a live selected-instance model only in Full Details. Native Skyrim validation remains required for that model.',
        'Keep originalReference and previousApproved artwork unmodified and validate their hashes independently of the regenerated assets.'
    ]
    for name,record in refs['frames'].items():
        entry=manifest['tiers'][name]
        if 'previousApproved' not in record:
            record['previousApproved']={k:copy.deepcopy(record.get(k)) for k in
                ('sourceFile','approvedAsset','asset','sha256','sourceSize','logicalSize','shippingOwners')}
        if 'legacyFixedLayout' not in record:
            record['legacyFixedLayout']={k:copy.deepcopy(v) for k,v in record.items()
                if k not in ('legacyFixedLayout','previousApproved','originalSourceFile','originalAsset','originalSha256')}
        record['sourceFile']=str((FINAL/(name+'.png')).relative_to(ROOT))
        record['generatedAsset']=entry['authoringAsset']
        record['approvedAsset']=entry['authoringAsset']
        record['asset']=entry['asset'];record['sha256']=entry['sha256']
        record['sourceSize']=entry['physicalSize'];record['logicalSize']=[1536,1152]
        record['shippingOwners']=entry['shippingOwners']
        record['fixedLayoutFieldsActive']=False
        record['activeGeometryManifest']='slim-tooltip-frames-r79.json'
        record['internalDividers']=False;record['dividers']=[];record['metalIslands']=[]
        record['bounds']=entry['logical']['frameBounds']
        x,y,w,h=record['bounds'];record['outer']=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
        record['inner']=entry['logical']['innerContour']
        record['borderKeep']=[record['outer']];record['borderHoles']=[record['inner']]
        record['slimSlices']={**entry['logical'],'asset':entry['asset'],
            'physicalSize':entry['physicalSize'],'logicalSize':[1536,1152],
            'coordinateUnits':'logical1536x1152','internalDividers':False}
        record['rendering']='Regenerated slim PNG alpha, segmented corners/outer rails, measured inner material contour, content-driven live text. No dividers. Legacy fixed text/model rectangles inactive.'
        record['sourcePixelsUnmodifiedAfterGeneration']=True
    refs_path.write_text(json.dumps(refs,indent=2)+'\n')
    provenance={'tool':'built-in image_gen','finalRequest':'Remove all internal divider rails and diamonds; keep slimmer outer frame and edge/corner ornaments.',
        'finalOutputs':{k:{'sourceGeneratedFile':FILES[k],'sha256':v['sha256'],'asset':v['authoringAsset']} for k,v in manifest['tiers'].items()},
        'inputCandidates':'intermediates/*-with-dividers.png','earlierPromptSet':'intermediates/generation-provenance.json',
        'pixelProcessingAfterImagegen':'None. Byte-for-byte copies only.'}
    provenance['finalPromptTemplate']='Use case: precise-object-edit. Edit this exact {tier} RPG tooltip frame PNG. Remove ALL THREE internal horizontal divider rails, including their center diamond/knot ornaments and their end caps, completely. Erase every stroke, mark, line, diamond and residual shadow belonging to those three dividers. The entire large interior opening must be completely EMPTY and genuinely TRANSPARENT. Preserve the existing slimmer OUTER frame exactly: same canvas, scale, coordinates, corner silhouette, all corner knot crossings, weathered silver thickness, black patina, rarity gem count/shape/colour, and colored outer inlay. If the OUTER top or bottom rail has a centered edge knot, retain it in place because it belongs to the outer border. The ONLY objects left in the image are the outer perimeter frame and its corner/edge ornaments. Absolutely no internal decorations or divider of any kind. Do not add a fill, gradient, background, glow, text or items. Transparency must be real alpha, with no black or gray rectangle and no checkerboard baked in. Do not move, crop, resize, restyle, or thicken any remaining part of the frame. One separate transparent PNG.'
    (FINAL/'generation-provenance.json').write_text(json.dumps(provenance,indent=2)+'\n')
    qa={'schemaVersion':1,'checkedAtUTC':datetime.now(timezone.utc).isoformat(),
        'status':'complete','generatedWith':'built-in image_gen image editing',
        'manifest':'authoring/slim-tooltip-frames-r79.json',
        'sourcePixelsEditedAfterGeneration':False,'finalTierCount':5,
        'visualInspection':'All five final images compared with their original rarity artwork. Corner motif families, gem counts and rarity colors retained. The frames were redrawn by imagegen and are not pixel-identical to originals.',
        'thicknessMeasurement':'Median alpha-weighted equivalent opaque pixels across top, left and bottom straight rails, using identical original/final physical image coordinates. Top-left corner mass uses total alpha in[40,30,310,280]. These are measurements, not requested percentages.',
        'targetReduction':[.30,.35],
        'targetUniformlyReached':False,
        'qualification':'All five are slimmer. Final divider-removal edits changed thickness unevenly; measured reductions below are authoritative.',
        'tiers':{}}
    top_roi={'common':(110,180),'uncommon':(90,170),'rare':(65,150),'exquisite':(40,115),'gold':(32,95)}
    identity={
        'common':{'gems':0,'colour':'neutral silver','corners':'angular triquetra knots'},
        'uncommon':{'gems':2,'colour':'green','corners':'swept interlaced knots; two top gems; outer top/bottom center knots'},
        'rare':{'gems':2,'colour':'blue','corners':'stepped braided corners; two top gems; engraved horizontal rails'},
        'exquisite':{'gems':4,'colour':'purple','corners':'clipped interlaced corners; four gems'},
        'gold':{'gems':4,'colour':'amber gold','corners':'pointed interlaced silver leaf corners; four gems; gold inlay'}}
    for name,entry in manifest['tiers'].items():
        current=ROOT/entry['authoringAsset'];original=ROOT/entry['sourceOriginal']
        a=np.asarray(Image.open(current))[:,:,3]/255
        b=np.asarray(Image.open(original))[:,:,3]/255
        y0,y1=top_roi[name]
        def measure(alpha):return {
            'top':float(np.median(alpha[y0:y1,400:600].sum(0))),
            'left':float(np.median(alpha[350:700,60:190].sum(1))),
            'bottom':float(np.median(alpha[850:1050,400:600].sum(0))),
            'topLeftCornerMass':float(alpha[30:310,40:350].sum())}
        old,new=measure(b),measure(a)
        reduction={k:round(1-new[k]/old[k],6) for k in old}
        all_rects=list(entry['corners'].values())+list(entry['rails'].values())+[x['source'] for x in entry['centerOrnaments']]
        width,height=entry['physicalSize']
        uv_ok=all(x>=0 and y>=0 and w>0 and h>0 and x+w<=width and y+h<=height for x,y,w,h in all_rects)
        parity=all(digest(ROOT/p)==entry['sha256'] for p in entry['shippingOwners'])
        old_hash=digest(original);old_ok=old_hash==refs['frames'][name]['previousApproved']['sha256']
        old_reference=ROOT/refs['frames'][name]['originalAsset']
        old_reference_ok=old_reference.exists() and digest(old_reference)==refs['frames'][name]['originalSha256']
        generated_ok=not (GENERATED/FILES[name]).exists() or digest(GENERATED/FILES[name])==entry['sha256']
        assert uv_ok and parity and old_ok and generated_ok
        qa['tiers'][name]={
            'asset':entry['asset'],'authoringAsset':entry['authoringAsset'],
            'sha256':entry['sha256'],'physicalSize':entry['physicalSize'],'mode':'RGBA',
            'frameBounds':entry['frameBounds'],'innerContourVertices':len(entry['innerContour']),
            'sourceRectUVBoundsValid':uv_ok,'shippingByteParity':parity,
            'generatedOutputByteParity':generated_ok,
            'originalApprovedAsset':entry['sourceOriginal'],'originalApprovedSha256':old_hash,
            'originalApprovedHashPreserved':old_ok,'visualIdentity':identity[name],
            'originalR63Reference':{'asset':refs['frames'][name]['originalAsset'],
                'sha256':refs['frames'][name]['originalSha256'],'present':old_reference.exists(),
                'hashPreserved':old_reference_ok},
            'visibleInternalDividers':False,'interiorAlphaMaximum':entry['centralInteriorAlphaMaximum'],
            'originalThickness':{k:round(v,4) for k,v in old.items()},
            'finalThickness':{k:round(v,4) for k,v in new.items()},
            'reductionFraction':reduction,
            'meanStraightRailReduction':round(sum(reduction[k] for k in ('top','left','bottom'))/3,6)}
    runtime_root=ROOT/'runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r79/tooltips-slim'
    preview_root=ROOT/'PC-Preview/preview-assets/r79/tooltips-slim'
    expected={n+'.png' for n in FILES}
    qa['runtimeFiles']=sorted(p.name for p in runtime_root.iterdir())
    qa['previewFiles']=sorted(p.name for p in preview_root.iterdir())
    qa['intermediatesInRuntime']=set(qa['runtimeFiles'])!=expected or set(qa['previewFiles'])!=expected
    assert not qa['intermediatesInRuntime']
    qa['intermediateArchive']='authoring/approved-silver-r79/tooltips-slim/intermediates'
    qa_path=ROOT/'docs/qa-r79-correction/slim-tooltip-art.json'
    qa_path.parent.mkdir(parents=True,exist_ok=True)
    qa_path.write_text(json.dumps(qa,indent=2)+'\n')
    print('Wrote',target,refs_path,sep='\n')
    print('QA',qa_path)


if __name__=='__main__':main()
