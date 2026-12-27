"""Register the existing portal over its weathered book and author SaveLoad-only fittings."""
from pathlib import Path
import math
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageOps
from build_material_r49 import INK,PLATE,INTRO,COVER
OUT=INK/'r51';OUT.mkdir(exist_ok=True)
SIZE=(3840,2160);PANEL=(920,382)
RES=Image.Resampling.LANCZOS

def band(draw,points,width):
    draw.line(points,fill=215,width=width,joint='curve')

def carving():
    # A two-strand interlaced stamp impressed into the owner's cover. The
    # smaller angular cuts and boss share its height field, so they catch light.
    w,h=SIZE;mask=Image.new('L',SIZE);d=ImageDraw.Draw(mask);cx,cy=w*.746,h*.51
    for sign in [-1,1]:
        pts=[]
        for t in np.linspace(0,2*math.pi,1500):
            rad=424+sign*29*math.sin(6*t);pts.append((cx+rad*math.cos(t),cy+rad*math.sin(t)))
        band(d,pts,12)
    for a in np.linspace(0,2*math.pi,9)[:-1]:
        def p(r,offset=0):return (cx+r*math.cos(a+offset),cy+r*math.sin(a+offset))
        band(d,[p(118,-.10),p(248),p(118,.1)],9)
        band(d,[p(263,-.115),p(315),p(263,.115)],9)
    for rad in (103,78):d.ellipse((cx-rad,cy-rad,cx+rad,cy+rad),outline=190,width=8)
    return mask.filter(ImageFilter.GaussianBlur(2.25))

def main_cover():
    h,w=SIZE[::-1];cover=Image.open(INK/COVER).convert('RGB').resize(SIZE,RES)
    stamp=np.asarray(carving(),dtype='float32')/255
    raw=np.asarray(cover,dtype='float32')
    # Incised lower-right lip catches grazing light. Leather grain survives through the cut.
    lip=np.roll(stamp,3,axis=0)-np.roll(stamp,-3,axis=0)
    yy,xx=np.ogrid[:h,:w]
    shade=.65+.18*np.clip((xx/w-.39)*2.5,0,1)-.105*((yy-h*.49)/(h*.55))**2
    book=np.clip(raw*shade[:,:,None]+(lip*12-stamp*5)[:,:,None],0,255).astype('uint8')
    base=Image.open(INK/PLATE).convert('RGB')
    small=np.asarray(base.convert('L'))
    # The black cutout is bounded by the silver silhouette. Fill only to its
    # right; dark engravings and openings within the portal keep their original pixels.
    edge=(small[:,:915]>7).shape[1]-1-np.argmax((small[:,:915]>7)[:,::-1],axis=1)
    edge=np.interp(np.arange(h)*base.height/h,np.arange(base.height),edge)*w/base.width
    dist=xx-edge[:,None]
    matte=np.clip((dist-1.5)/2.0,0,1)
    contact=.73+.27*(1-np.exp(-np.maximum(dist,0)/24))
    for src,name,exposure in [(PLATE,'portal-book',1.),(INTRO,'intro-book',.73)]:
        source=np.asarray(Image.open(INK/src).convert('RGB').resize(SIZE,RES))
        bg=np.clip(book.astype('float32')*(contact*exposure)[:,:,None],0,255).astype('uint8')
        out=Image.fromarray(np.round(source*(1-matte[:,:,None])+bg*matte[:,:,None]).astype('uint8'));out.resize((2560,1440),RES).save(OUT/(name+'.png'))
    # The receivers use the original 1280x720 projector coordinate domain.
    # Leather has a broad diffuse response; incised grooves catch the narrower specular crest.
    cut=Image.fromarray(((matte>0)*255).astype('uint8')).resize((1280,720),RES)
    mask=np.array(cut,dtype='float32')/255
    def smooth(v):
        v=np.clip(v,0,1);return v*v*(3-2*v)
    y,x=np.ogrid[:720,:1280]
    weight=mask*smooth((x-470)/280)*(.08+.82*(1-smooth((y-170)/330)))
    alpha=Image.fromarray((255*weight).round().astype('uint8'))
    web=Image.new('RGBA',(1280,720),'white');web.putalpha(alpha);web.save(OUT/'upper-response.png')
    alpha.convert('RGB').save(OUT/'upper-weight.png')
    for label,src in [('main','portal-book'),('intro','intro-book')]:
        im=Image.open(OUT/(src+'.png')).convert('L').resize((1280,720),RES)
        lum=np.array(im,dtype='float32');dy,dx=np.gradient(lum);density=np.abs(dy)+np.abs(dx)
        old=np.clip(density*.94+np.maximum(lum-65,0)*.20,0,105)
        facets=old*(1-mask)+np.clip(12+density*3.0+lum*.52,12,106)*mask
        diffuse=np.clip(lum*.50,0,85)*(1-mask)+np.clip(27+lum*1.45+density*1.6,27,110)*mask
        for folder,suffix,channel in [('caustics-r39','relief',facets),('caustics-r40','response',diffuse)]:
            a=Image.new('RGBA',(1280,720),'white');a.putalpha(Image.fromarray(channel.round().astype('uint8')));a.save(INK/folder/(label+'-'+suffix+'.png'))

def rim(image,box,edge,scale):
    # The source border retains its unscaled joints and open center.
    region=Image.open(INK/'r50/soft/nordic-rim.png').convert('RGBA')
    xs=[0,64,192,256];x,y,w,h=[round(v*scale) for v in box];e=min(round(edge*scale),w//2,h//2)
    dx=[x,x+e,x+w-e,x+w];dy=[y,y+e,y+h-e,y+h]
    for j in range(3):
        for i in range(3):
            if i==j==1:continue
            dw,dh=dx[i+1]-dx[i],dy[j+1]-dy[j]
            if dw<=0 or dh<=0:continue
            piece=region.crop((xs[i],xs[j],xs[i+1],xs[j+1]))
            nx=max(1,round(dw/(2*e))) if i==1 else 1;ny=max(1,round(dh/(2*e))) if j==1 else 1
            for ix in range(nx):
                for iy in range(ny):
                    l=dx[i]+round(ix*dw/nx);r=dx[i]+round((ix+1)*dw/nx)
                    t=dy[j]+round(iy*dh/ny);b=dy[j]+round((iy+1)*dh/ny)
                    image.alpha_composite(piece.resize((r-l,b-t),RES),(l,t))

def load_art():
    s=2;w,h=PANEL
    leather=Image.open(INK/COVER).convert('RGB')
    source=ImageOps.fit(leather,(w*s,h*s),method=RES,centering=(.5,.55))
    base=np.asarray(source,dtype=float)
    yy,xx=np.ogrid[:h*s,:w*s];shadow=.51+.19*np.exp(-((xx-w*s*.25)/(w*s*.5))**2-((yy-h*s*.25)/(h*s*.75))**2)
    image=Image.fromarray(np.clip(base*shadow[:,:,None]+[3,4,5],0,255).astype('uint8')).convert('RGBA')
    d=ImageDraw.Draw(image)
    def box(b):return tuple(round(v*s) for v in b)
    # A panel header and footer are scored into the same cover. No words or native game data are baked.
    for y in (60,322):
        d.line(box((18,y,902,y)),fill=(29,27,25,255),width=3*s)
        d.line(box((18,y-1,902,y-1)),fill=(89,83,68,255),width=s)
    for x in (327,663):
        d.line(box((x,72,x,308)),fill=(65,60,51,255),width=s)
    well=Image.new("RGBA",(318*s,181*s));rim(well,(0,0,318,181),5,s);well.save(OUT/"load-well.png")
    rim(image,(0,0,w,h),12,s)
    # Reuse the portal's weathered fasteners in the four bindings.
    for x in [12,w-12]:
        for y in [12,h-12]:
            pts=[(x,y-3),(x+3,y),(x,y+3),(x-3,y)];d.polygon([(a*s,b*s) for a,b in pts],fill=(148,143,131),outline=(51,53,54))
    image.save(OUT/'load-cover.png')
    row=Image.new('RGBA',(296*s,26*s));pix=np.zeros((26*s,296*s,4),dtype='uint8')
    xs=np.linspace(0,1,296*s)[None,:];pix[:,:,:3]=[64,104,122];pix[:,:,3]=((1-xs)*108+22).astype('uint8')
    row=Image.fromarray(pix);rd=ImageDraw.Draw(row);rd.line(box((3,0,294,0)),fill=(145,175,176,230),width=s);rd.line(box((3,25,294,25)),fill=(83,107,112,200),width=s)
    gem=Image.open(INK/'ouroboros_portal_focus_r49.png').resize((26*s,26*s),RES);row.alpha_composite(gem,(-4*s,0));row.save(OUT/'load-selection.png')
if __name__ == "__main__":
    raise SystemExit("Historical release builder retired in R72; this module is retained only as a shared helper. See authoring/README-R72.txt for current commands.")
