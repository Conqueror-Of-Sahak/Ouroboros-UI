// R79 dark landscape, below the untouched native MistMenu 3D model.
// Caustics retain their separate original timeline and receiver owners.
class OuroborosBookCoverLoading {
    var mc:MovieClip;
    var loader:MovieClipLoader;
    var listener:Object;
    function OuroborosBookCoverLoading(root:MovieClip) {
        mc=root;OuroborosConceptArt62.passive(mc);mc.__OuroborosBackdrop=true;
        mc.beginFill(0x080C11,100);mc.moveTo(0,0);mc.lineTo(1280,0);
        mc.lineTo(1280,720);mc.lineTo(0,720);mc.lineTo(0,0);mc.endFill();
        var image:MovieClip=mc.createEmptyMovieClip("DarkLandscape79",1);
        OuroborosConceptArt62.passive(image);loader=new MovieClipLoader();listener={};
        listener.onLoadInit=function(target:MovieClip):Void {
            var b:Object=target.getBounds(target),w:Number=b.xMax-b.xMin,h:Number=b.yMax-b.yMin;
            if(!(w>0&&h>0))return;
            var s:Number=Math.min(1280/w,720/h);target._xscale=target._yscale=s*100;
            target._x=(1280-w*s)/2-b.xMin*s;target._y=(720-h*s)/2-b.yMin*s;
        };
        loader.addListener(listener);loader.loadClip("Ouroboros/concepts-v2/loading-world-r79.png",image);
        if(mc._parent.LoadingOuterFrameR42!=undefined)mc._parent.LoadingOuterFrameR42._visible=false;
        if(mc._parent.WaterCaustics37!=undefined)mc._parent.WaterCaustics37._visible=true;
    }
    static function main(mc:MovieClip):Void {mc.__bookLoading=new OuroborosBookCoverLoading(mc);}
}
