// Already-dark authored material. No RGB tint, filter, dark overlay or tiling.
// Its one physical-density crop stays sharp inside a small control or full page.
class OuroborosBookCoverRaster {
    var mc:MovieClip;
    var layer:MovieClip;
    var surfaces:Object;
    var key:String;
    function OuroborosBookCoverRaster(target:MovieClip,regions:Object) {
        mc=target;surfaces=regions;key="";OuroborosBookCoverFrameRaster.passive(mc);
        mc.__OuroborosStableArt=true;var self:Object=this;
        mc.__OuroborosFitArtwork=function(w:Number,h:Number,role:String):Void {self.fit(w,h,role);};
    }
    function fit(nw:Number,nh:Number,role:String):Void {
        if(role!="crest")role="material";
        var region:Array=surfaces[role];if(region==undefined)return;
        var m:Object=OuroborosBookCoverFrameRaster.metrics(mc),u:Number=OuroborosBookCoverFrameRaster.unit();
        if(!(m.sx>0&&m.sy>0&&nw>0&&nh>0&&u>0))return;
        var next:String=[nw,nh,m.sx,m.sy,u,role].join(":");if(next==key)return;key=next;
        if(layer!=undefined)layer.removeMovieClip();layer=mc.createEmptyMovieClip("authoredMaterial",100);
        OuroborosBookCoverFrameRaster.passive(layer);layer._xscale=100/m.sx;layer._yscale=100/m.sy;
        var w:Number=nw*m.sx,h:Number=nh*m.sy;
        var scale:Number=role=="crest"?Math.min(w/region[0],h/region[1]):
            Math.max(Math.max(1642.9333333333/region[0],865/region[1])*u,Math.max(w/region[0],h/region[1]));
        var art:MovieClip=layer.attachMovie(role=="crest"?"Crest":"Material","image",1);
        OuroborosBookCoverFrameRaster.passive(art);
        art._x=(w-region[0]*scale)/2;art._y=(h-region[1]*scale)/2;
        art._xscale=art._yscale=scale*100;
        if(role=="crest") {
            // Existing optional emblem treatment is independent of the new
            // authored-dark background. No material pixels use this transform.
            var colour:Color=new Color(art);colour.setTransform({ra:40,ga:40,ba:40,aa:100,rb:0,gb:0,bb:0,ab:0});
        }else {
            var clip:MovieClip=layer.createEmptyMovieClip("bounds",2);
            clip.beginFill(0xFFFFFF,100);clip.moveTo(0,0);clip.lineTo(w,0);clip.lineTo(w,h);
            clip.lineTo(0,h);clip.lineTo(0,0);clip.endFill();art.setMask(clip);
            OuroborosBookCoverFrameRaster.passive(clip);
        }
    }
}
