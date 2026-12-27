// The selected authored-dark material and shared silver frame have independent
// owners. Only material opacity changes; neither layer receives RGB darkening.
class OuroborosBookCoverSurface {
    var mc:MovieClip;
    var paper:MovieClip;
    var art:MovieClip;
    var frame:MovieClip;
    var clip:MovieClip;
    var materialLoader:MovieClipLoader;
    var frameLoader:MovieClipLoader;
    var materialListener:Object;
    var frameListener:Object;
    var theme:String;
    var family:String;
    var mode:String;
    var width:Number;
    var height:Number;
    var loaded:Boolean;
    var frameLoaded:Boolean;
    function OuroborosBookCoverSurface(target:MovieClip,role:String,drawMode:String) {
        mc=target;theme="";width=0;height=0;loaded=false;frameLoaded=false;
        family=role==undefined?"wide":role;mode=drawMode==undefined?"all":drawMode;
        mc.__OuroborosStableArt=true;OuroborosBookCoverFrameRaster.passive(mc);
        if(mode!="frame") {
            paper=mc.createEmptyMovieClip("bookMaterial",1);OuroborosBookCoverFrameRaster.passive(paper);
            clip=mc.createEmptyMovieClip("materialBoundary",2);OuroborosBookCoverFrameRaster.passive(clip);
            paper.setMask(clip);
        }
        var self:Object=this;
        mc.__OuroborosFitArtwork=function(w:Number,h:Number):Void {self.fit(w,h);};
    }
    function selected():String {return "ash-silver";}
    function backing(w:Number,h:Number):Void {
        // A failed asset has a readable solid ground, never retired artwork.
        paper.clear();paper.beginFill(0x140E09,100);paper.moveTo(0,0);paper.lineTo(w,0);
        paper.lineTo(w,h);paper.lineTo(0,h);paper.lineTo(0,0);paper.endFill();
    }
    function loadMaterial():Void {
        var next:String=selected();if(theme==next)return;
        theme=next;loaded=false;if(art!=undefined)art.removeMovieClip();
        art=paper.createEmptyMovieClip("selectedMaterial",1);OuroborosBookCoverFrameRaster.passive(art);
        var self:Object=this,requested:String=theme;
        materialLoader=new MovieClipLoader();materialListener={};
        materialListener.onLoadInit=function(target:MovieClip):Void {
            if(self.theme!=requested||target!=self.art)return;
            if(typeof(target.__OuroborosFitArtwork)!="function"){self.mc.__OuroborosBookCoverFailed=true;return;}
            self.loaded=true;self.paper.clear();self.mc.__OuroborosBookCoverFailed=false;
            self.fit(self.width,self.height);
        };
        materialListener.onLoadError=function():Void {if(self.theme==requested)self.mc.__OuroborosBookCoverFailed=true;};
        materialLoader.addListener(materialListener);
        materialLoader.loadClip("Ouroboros/book-covers/"+theme+".swf",art);
    }
    function loadFrame():Void {
        if(frame!=undefined)return;
        frame=mc.createEmptyMovieClip("bookSharedFrame",100);OuroborosBookCoverFrameRaster.passive(frame);
        var self:Object=this;frameLoader=new MovieClipLoader();frameListener={};
        frameListener.onLoadInit=function(target:MovieClip):Void {
            if(target!=self.frame||typeof(target.__OuroborosFitArtwork)!="function")return;
            self.frameLoaded=true;self.fit(self.width,self.height);
        };
        frameListener.onLoadError=function():Void {self.mc.__OuroborosBookFrameFailed=true;};
        frameLoader.addListener(frameListener);
        frameLoader.loadClip("Ouroboros/book-covers/shared-silver-frame.swf",frame);
    }
    function fit(w:Number,h:Number):Void {
        if(!(w>0&&h>0))return;width=w;height=h;
        var m:Object=OuroborosBookCoverFrameRaster.metrics(mc),u:Number=OuroborosBookCoverFrameRaster.unit();
        if(!(m.sx>0&&m.sy>0&&u>0))return;
        var framed:Boolean=family!="material"&&family!="crest";
        var shaped:Boolean=family=="upper";
        var layout:Object=shaped?OuroborosBookCoverFrameRaster.geometry(family,w*m.sx,h*m.sy,u,
            OuroborosBookCoverFrameRaster.spare(mc,w*m.sx,h*m.sy)):undefined;
        if(mode!="frame") {
            var box:Object=shaped?layout.box:{x:0,y:0,w:w*m.sx,h:h*m.sy};
            paper._x=box.x/m.sx;paper._y=box.y/m.sy;
            var pw:Number=box.w/m.sx,ph:Number=box.h/m.sy;
            paper._alpha=family=="upper"?80:family=="crest"?100:
                (_root.__OuroborosSurfaceAlpha==undefined?90:Math.max(70,Math.min(90,_root.__OuroborosSurfaceAlpha)));
            if(shaped)OuroborosBookCoverFrameRaster.mask(clip,layout,m.sx,m.sy);
            else {
                clip.clear();clip.beginFill(0xFFFFFF,100);clip.moveTo(0,0);clip.lineTo(w,0);
                clip.lineTo(w,h);clip.lineTo(0,h);clip.lineTo(0,0);clip.endFill();
            }
            loadMaterial();
            if(loaded) {paper.clear();art.__OuroborosFitArtwork(pw,ph,family=="crest"?"crest":"material");}
            else backing(pw,ph);
        }
        if(framed&&mode!="material") {
            if(frame==undefined){frame=mc.createEmptyMovieClip("bookSharedFrame",100);OuroborosConceptArt62.passive(frame);}
            var stamp:String=w+":"+h+":"+m.sx+":"+m.sy+":"+u;
            if(frame.__nordicStamp71!=stamp){frame.__nordicStamp71=stamp;OuroborosNordicFrame71.draw(frame,0,0,w,h,44*u/Math.max(m.sx,m.sy));}
        }
    }
}
