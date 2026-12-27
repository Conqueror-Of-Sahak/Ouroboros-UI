// Loading presentation only. Native data, controls and completion keep ownership.
// The R40 water clock/model/indicator never enter these masks.
class OuroborosLoadingRevealR42 {
    var owner:OuroborosTheme;
    var host:MovieClip;
    var headers:OuroborosFogReveal;
    var lore:OuroborosFogReveal;
    var phaseMs:Number;
    var frameMs:Number;
    var started:Number;
    var token:Number;
    var running:Boolean;
    var waitingForVisible:Boolean;

    function OuroborosLoadingRevealR42(theme:OuroborosTheme) {
        owner=theme;host=theme.host;
        headers=new OuroborosFogReveal(theme,true);
        lore=new OuroborosFogReveal(theme,true);
        phaseMs=Number(host.__OuroborosFogDurationMs);
        if(isNaN(phaseMs))phaseMs=1075;
        phaseMs=Math.max(0,Math.min(5000,phaseMs));frameMs=phaseMs;
        host.__OuroborosLoadingOwnedR42=true;
        var self:OuroborosLoadingRevealR42=this;
        host.__OuroborosLoadingSeekR42=function(ms:Number):Void{self.seek(ms);};
        host.__OuroborosLoadingResetR42=function():Void{self.restart();};
        host.__OuroborosLoadingCancelR42=function():Void{self.cancel();};
        // A real engine handoff must never wait for these decorative phases.
        host.__OuroborosBeginExternalExit=function():Void{
            self.cancel();self.host.__OuroborosExitFinished=true;
        };
        restart();
        // The compiled foreground starts with empty masks, preventing a flash
        // while the shared theme movie loads. Our masks now own the same clips.
        var early:Object=host.__OuroborosLoadingEarlyGateR42;
        if(early!=undefined){
            for(var i:Number=0;i<early.nodes.length;++i)early.nodes[i].mask.removeMovieClip();
            early.driver.removeMovieClip();delete host.__OuroborosLoadingEarlyGateR42;
        }
    }
    function entryToken():Number {
        var n:Number=Number(host.__OuroborosLoadingEntryTokenR42);return isNaN(n)?0:n;
    }
    function restart():Void {
        headers.stop();lore.stop();
        // Settle the real lore field and prompt positions before getBounds()
        // captures the source-pixel masks for this entry.
        owner.layout.loading();
        token=entryToken();started=getTimer();running=true;waitingForVisible=host._visible==false;
        host.__OuroborosLoadingSeenTokenR42=token;
        host.__OuroborosLoadingFrameActiveR43=true;
        resetFrames();render(0);
    }
    function cancel():Void {
        headers.stop();lore.stop();running=false;waitingForVisible=false;
        host.__OuroborosLoadingFrameActiveR43=false;
        resetFrames();
        host.__OuroborosLoadingPhaseR42="closed";
    }
    function syncFrameGates(node:MovieClip,depth:Number):Void {
        if(!OuroborosTheme.clip(node) || depth>5)return;
        if(node.__LoadingFrameGateR42!=undefined)node.__LoadingFrameGateR42.tick();
        for(var key:String in node){
            var child:MovieClip=node[key];
            if(OuroborosTheme.clip(child) && child._parent==node)syncFrameGates(child,depth+1);
        }
    }
    function resetFrames():Void {
        host.__OuroborosLoadingFrameAlphaR42=0;
        host.__OuroborosLoadingFrameProgressR43=0;
        // An engine open/close event can land between advances. Clear passive
        // foreground art synchronously, including the separate lore frame.
        syncFrameGates(host,0);
    }
    function progress(ms:Number,offset:Number,duration:Number):Number {
        return duration<=0?1:Math.max(0,Math.min(1,(ms-offset)/duration));
    }
    function ease(t:Number):Number{return t*t*t*(t*(t*6-15)+10);}
    function mask(fog:OuroborosFogReveal,items:Array,p:Number):Void {
        if(p>=1){fog.stop();return;}
        // Exact progress bypasses the older helper's cubic easing, matching
        // the existing browser fog curve without shortening either phase.
        fog.localVisibility(items,ease(p),true);
    }
    function render(ms:Number):Void {
        var menu:MovieClip=OuroborosTheme.clip(host.Menu_mc)?host.Menu_mc:host;
        var h:Number=progress(ms,0,phaseMs),l:Number=progress(ms,phaseMs,phaseMs);
        mask(headers,[menu.LevelMeterRect,menu.LocationFader],h);
        mask(lore,[menu.LoadingTextFader],l);
        var f:Number=progress(ms,phaseMs*2,frameMs);
        // The frame becomes visible through its fog mask, never a whole-frame fade.
        host.__OuroborosLoadingFrameProgressR43=f;
        host.__OuroborosLoadingFrameAlphaR42=f>0?100:0;
        syncFrameGates(host,0);
        host.__OuroborosLoadingHeaderProgressR42=h;
        host.__OuroborosLoadingLoreProgressR42=l;
        host.__OuroborosLoadingElapsedR42=ms;
        host.__OuroborosLoadingPhaseR42=ms<phaseMs?"headers":ms<phaseMs*2?"lore":f<1?"frames":"steady";
    }
    function seek(ms:Number):Void {
        if(isNaN(ms))return;
        headers.stop();lore.stop();running=true;host.__OuroborosLoadingFrameActiveR43=true;
        started=getTimer()-Math.max(0,ms);
        render(Math.max(0,ms));
    }
    function tick():Void {
        if(entryToken()!=token)restart();
        if(!running)return;
        if(host._visible==false){
            // A reused movie can receive its open event while still hidden.
            // Keep entry pending; native cancel remains the only terminal stop.
            headers.stop();lore.stop();waitingForVisible=true;
            resetFrames();
            host.__OuroborosLoadingPhaseR42="pending";return;
        }
        if(waitingForVisible){waitingForVisible=false;started=getTimer();}
        render(Math.max(0,getTimer()-started));
    }
}
