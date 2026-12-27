// Reconnect the existing R60 water movie to the current artwork owners.
// The water reel, shared 20-second clock and frame-reveal gate remain original.
class OuroborosWaterRestore70 {
    static function attachMain(parent:MovieClip):Void {
        parent.__OuroborosCurrentMetal70=true;
        if(typeof(parent.WaterCaustics37)=="movieclip")return;
        var water:MovieClip=parent.createEmptyMovieClip("WaterCaustics37",3);
        water.enabled=false;water.tabEnabled=false;water.hitTestDisable=true;
        water.loadMovie("Ouroboros/water_caustics_r37.swf");
    }
    static function loadingReceiver(parent:MovieClip,art:MovieClip,source:Array):Void {
        if(parent==undefined)return;
        // Lore is frameless. Never recreate its retired luminous card through
        // a fallback receiver, including when a native loading record changes.
        if(source==undefined||(source[0]!=36&&source[0]!=1143)){
            if(typeof(parent.__WaterMetal39)=="movieclip")parent.__WaterMetal39.removeMovieClip();
            parent.__OuroborosReceiver70=undefined;return;
        }
        var name:String=source[0]==36?"level":"location";
        var light:MovieClip=parent.__WaterMetal39;
        if(typeof(light)!="movieclip")light=parent.createEmptyMovieClip("__WaterMetal39",parent.getNextHighestDepth());
        // Keep the load guard on the parent: loadMovie replaces child state.
        if(parent.__OuroborosReceiver70!=name){
            parent.__OuroborosReceiver70=name;
            light.swapDepths(parent.getNextHighestDepth());
            light.loadMovie("Ouroboros/light_"+name+"_r70.swf");
        }
        light._visible=true;light.enabled=false;light.tabEnabled=false;light.hitTestDisable=true;
        light._x=art._x;light._y=art._y;
        light._xscale=art._xscale;light._yscale=art._yscale;
        // The caller's existing LoadingFrameR42 gate masks both art and light.
    }
}
