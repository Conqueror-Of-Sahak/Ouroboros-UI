// Black is permanent. The unchanged R40 movie supplies only reflected light.
// Its material multiply layer reveals texture only where that light exists.
class OuroborosLoadingBackdropR42 {
    var host:MovieClip;
    var frameFog:OuroborosLoadingFrameFogR43;
    var lightFog:OuroborosLoadingFrameFogR43;
    function OuroborosLoadingBackdropR42(mc:MovieClip) {
        host=mc;host.__OuroborosAnimatedBackdrop=true;
        host.__OuroborosLoadingLightOnlyR42=true;host.__OuroborosBackdrop=true;
        host.__OuroborosLoadingFrameAlphaR42=0;
        host.__OuroborosLoadingFrameProgressR43=0;
        var light:MovieClip=host.createEmptyMovieClip("WaterCaustics37",900);
        light.enabled=false;light.tabEnabled=false;light.hitTestDisable=true;
        light.loadMovie("Ouroboros/water_caustics_r37.swf");
        var self:OuroborosLoadingBackdropR42=this;
        host.__OuroborosResetLoadingR42=function():Void{
            self.host.__OuroborosLoadingFrameAlphaR42=0;
            self.host.__OuroborosLoadingFrameProgressR43=0;
            if(self.frameFog!=undefined)self.frameFog.clear();
            if(self.lightFog!=undefined)self.lightFog.clear();
            self.host.LoadingOuterFrameR42._alpha=0;
            self.host.WaterCaustics37.MetalResponse39._alpha=0;
        };
        host.onEnterFrame=function():Void{self.tick();};tick();
    }
    function tick():Void {
        var p:Number=Number(host.__OuroborosLoadingFrameProgressR43);
        if(isNaN(p))p=0;p=Math.max(0,Math.min(1,p));
        var frame:MovieClip=host.LoadingOuterFrameR42;
        var light:MovieClip=host.WaterCaustics37.MetalResponse39;
        var b:Object={xMin:0,yMin:0,xMax:1280,yMax:720};
        if(frameFog==undefined || frameFog.target!=frame)frameFog=new OuroborosLoadingFrameFogR43(frame,true);
        frameFog.apply(p,b);
        // Independent matching masks prevent highlight pixels preceding art.
        if(typeof(light)=="movieclip"){
            if(lightFog==undefined || lightFog.target!=light)lightFog=new OuroborosLoadingFrameFogR43(light,false);
            lightFog.apply(p,b);
        }
    }
    static function main(mc:MovieClip):Void{mc.__LoadingBackdropR42=new OuroborosLoadingBackdropR42(mc);}
}
