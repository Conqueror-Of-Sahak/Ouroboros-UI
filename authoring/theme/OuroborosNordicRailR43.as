// Continuous measured silver profile shared with the complete corner frames.
// Parent transforms are compensated; no bitmap is tiled or stretched.
class OuroborosNordicRailR43 {
    var host:MovieClip;
    var cfg:Object;
    var layer:MovieClip;
    var key:String;
    function OuroborosNordicRailR43(mc:MovieClip,config:Object) {
        host=mc;cfg=config;key="";host.__OuroborosStableArt=true;
        var self:Object=this;
        host.__OuroborosFitArtwork=function(w:Number,h:Number):Void {self.fit(w,h);};
    }
    function fit(w:Number,h:Number):Void {
        var metrics:Object=OuroborosBookCoverFrameRaster.metrics(host);
        var unit:Number=OuroborosBookCoverFrameRaster.unit();
        if(!(w>0&&h>0&&metrics.sx>0&&metrics.sy>0&&unit>0))return;
        var next:String=[w,h,metrics.sx,metrics.sy,unit].join(":");if(next==key)return;key=next;
        if(layer!=undefined)layer.removeMovieClip();
        layer=host.createEmptyMovieClip("NordicRailR43",100);
        OuroborosBookCoverFrameRaster.passive(layer);
        layer._xscale=100/metrics.sx;layer._yscale=100/metrics.sy;
        w*=metrics.sx;h*=metrics.sy;
        var spec:Object=OuroborosBookCoverData.dynamicSpec().railStyle;
        var thickness:Number=Math.min(cfg.vertical?w:h,spec.referenceThickness*unit);
        var length:Number=cfg.vertical?h:w;
        var cross:Number=cfg.start?0:((cfg.vertical?w:h)-thickness)*.5;
        OuroborosBookCoverFrameRaster.paintRail(layer,{horizontal:!cfg.vertical,
            nodes:[[0,cross,thickness],[length,cross,thickness]],
            profile:spec.profilesRgba[cfg.vertical?"left":"top"]});
    }
}
