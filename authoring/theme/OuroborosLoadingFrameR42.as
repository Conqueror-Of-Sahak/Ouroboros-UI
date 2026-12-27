// Keep original location/fader callbacks. Gate only passive frame and glints.
// The same tiny initializer also hides the three incoming content groups
// before the asynchronously loaded theme can install their proper fog masks.
class OuroborosLoadingFrameR42 {
    var host:MovieClip;
    var original:Function;
    var artFog:OuroborosLoadingFrameFogR43;
    var lightFog:OuroborosLoadingFrameFogR43;
    function OuroborosLoadingFrameR42(mc:MovieClip) {
        host=mc;original=mc.onEnterFrame;
        var self:OuroborosLoadingFrameR42=this;
        mc.onEnterFrame=function():Void{
            if(typeof(self.original)=="function")self.original.apply(this,arguments);
            self.tick();
        };
        tick();
    }
    function tick():Void {
        var p:Number=Number(_root.__OuroborosLoadingFrameProgressR43);
        if(isNaN(p))p=0;p=Math.max(0,Math.min(1,p));
        var art:MovieClip=host.__LoadingFrameArtR42,light:MovieClip=host.__WaterMetal39;
        if(_root.__OuroborosLoadingFrameActiveR43==false){
            if(artFog!=undefined)artFog.clear();if(lightFog!=undefined)lightFog.clear();
            art._alpha=0;light._alpha=0;return;
        }
        var b:Object=art.getBounds(host);
        if(artFog==undefined || artFog.target!=art)artFog=new OuroborosLoadingFrameFogR43(art,true);
        artFog.apply(p,b);
        if(typeof(light)=="movieclip"){
            if(lightFog==undefined || lightFog.target!=light)lightFog=new OuroborosLoadingFrameFogR43(light,false);
            lightFog.apply(p,b);
        }
    }
    static function early(host:MovieClip):Void {
        if(host.__OuroborosLoadingOwnedR42==true)return;
        var state:Object=host.__OuroborosLoadingEarlyGateR42;
        if(state==undefined){
            var driver:MovieClip=host.createEmptyMovieClip("__LoadingEarlyDriverR42",host.getNextHighestDepth());
            driver.enabled=false;driver.tabEnabled=false;driver.hitTestDisable=true;
            state={nodes:[],driver:driver};host.__OuroborosLoadingEarlyGateR42=state;
            driver.onEnterFrame=function():Void{OuroborosLoadingFrameR42.early(host);};
        }
        var menu:MovieClip=host;
        if(typeof(host.Menu_mc)=="movieclip")menu=host.Menu_mc;
        var clips:Array=[menu.LevelMeterRect,menu.LocationFader,menu.LoadingTextFader];
        for(var i:Number=0;i<clips.length;++i){
            var target:MovieClip=clips[i];if(typeof(target)!="movieclip")continue;
            var known:Boolean=false;
            for(var j:Number=0;j<state.nodes.length;++j)if(state.nodes[j].target==target)known=true;
            if(known)continue;
            var mask:MovieClip=target._parent.createEmptyMovieClip("__LoadingEarlyMaskR42_"+i,target._parent.getNextHighestDepth());
            mask.enabled=false;mask.tabEnabled=false;mask.hitTestDisable=true;
            target.setMask(mask);state.nodes.push({target:target,mask:mask});
        }
    }
    static function main(mc:MovieClip):Void{
        if(typeof(mc.__LoadingFrameArtR42)=="movieclip")mc.__LoadingFrameGateR42=new OuroborosLoadingFrameR42(mc);
        else early(mc);
    }
}
