// Compatibility entry point for live menu controls. The legacy resource
// names remain stable, but their old tiled atlas is no longer displayed.
class OuroborosReferenceFitR43 {
    var mc:MovieClip;
    var cover:Object;
    function OuroborosReferenceFitR43(target:MovieClip,config:Object) {
        mc=target;mc.__OuroborosStableArt=true;
        var framed:Boolean=config.frame!=false;
        var role:String=framed?"dynamic-roomy":"material";
        var mode:String=config.fill==true?(framed?"all":"material"):"frame";
        cover=new OuroborosBookCoverSurface(mc,role,mode);
        var self:Object=this;
        mc.__OuroborosFitArtwork=function(w:Number,h:Number):Void {self.fit(w,h);};
    }
    function fit(w:Number,h:Number):Void {
        if(w>0&&h>0)cover.fit(w,h);
    }
}
