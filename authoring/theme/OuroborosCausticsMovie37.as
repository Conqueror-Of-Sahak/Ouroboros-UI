// R40: interpolated irradiance from water reflected onto a vertical receiver.
// This is an offline lighting simulation played on the UI, not live-world rays.
class OuroborosCausticsMovie37 {
    var host:MovieClip;
    var layers:Array;
    var elapsed:Number;
    var previous:Number;
    var last:Number;
    var tint:Number;
    function OuroborosCausticsMovie37(mc:MovieClip) {
        host=mc;host.blendMode="screen";host.enabled=false;host.tabEnabled=false;host.hitTestDisable=true;
        elapsed=0;previous=getTimer();last=-1;tint=-1;layers=[host.LayerA,host.LayerB];
        host.__OuroborosCausticMethod38="Directional reflected-water bands; 96 frames; 20 seconds";
        for(var i:Number=0;i<layers.length;++i){layers[i].stop();layers[i].enabled=false;layers[i].tabEnabled=false;layers[i].hitTestDisable=true;layers[i].blendMode='screen';}
        var mask:MovieClip=host.createEmptyMovieClip('Bounds',10);
        mask.beginFill(0xFFFFFF);mask.moveTo(0,0);mask.lineTo(1280,0);mask.lineTo(1280,720);mask.lineTo(0,720);mask.lineTo(0,0);mask.endFill();
        var kind:String="main",ancestor=host,currentMetal:Boolean=false;
        for(var k:Number=0;ancestor!=undefined && k<24;++k){if(String(ancestor._name)=="RealFog")kind="intro";if(String(ancestor._url).indexOf("loading_backdrop")>=0)kind="loading";if(ancestor.__OuroborosCurrentMetal70==true)currentMetal=true;ancestor=ancestor._parent;}
        var book:MovieClip=host.BookLight51;
        if(book!=undefined){
            book.enabled=false;book.tabEnabled=false;book.hitTestDisable=true;
            book._visible=kind!="loading";book.blendMode="screen";book.Weight.blendMode="multiply";
            book.A.stop();book.B.stop();
            if(book._visible){book.A.blendMode="screen";book.B.blendMode="screen";layers.push(book.A,book.B);}
        }
        for(var receiver:Number=0;receiver<3;++receiver){var key:String=["Main","Intro","Loading"][receiver];var material:MovieClip=host["Material"+key];material.blendMode="multiply";material.enabled=false;material.hitTestDisable=true;material._visible=key.toLowerCase()==kind;}
        // The diffuse projection stops at the inner edge; metal has its own receiver.
        var insetX:Number=kind=="intro"?44:kind=="loading"?10:20;
        var insetY:Number=kind=="intro"?28:kind=="loading"?10:20;
        mask.clear();mask.beginFill(0xFFFFFF);mask.moveTo(insetX,insetY);mask.lineTo(1280-insetX,insetY);mask.lineTo(1280-insetX,720-insetY);mask.lineTo(insetX,720-insetY);mask.lineTo(insetX,insetY);mask.endFill();
        layers[0].setMask(mask);
        var maskB:MovieClip=host.createEmptyMovieClip("BoundsB",11);maskB.beginFill(0xFFFFFF);maskB.moveTo(insetX,insetY);maskB.lineTo(1280-insetX,insetY);maskB.lineTo(1280-insetX,720-insetY);maskB.lineTo(insetX,720-insetY);maskB.lineTo(insetX,insetY);maskB.endFill();layers[1].setMask(maskB);
        var glint:MovieClip=host.createEmptyMovieClip("MetalResponse39",12);glint.enabled=false;glint.tabEnabled=false;glint.hitTestDisable=true;
        // Current loading plaques receive the unchanged field in the foreground
        // pass. There is no old full-screen rim to illuminate behind the model.
        if(currentMetal&&kind=="loading")glint._visible=false;
        else glint.loadMovie("Ouroboros/light_"+kind+(currentMetal?"_r70.swf":"_r39.swf"));
        var self:OuroborosCausticsMovie37=this;
        host.onEnterFrame=function():Void{self.tick();};tick();
    }
    function visible():Boolean {
        var n=host;for(var i:Number=0;n!=undefined && i<24;++i){if(n._visible==false || n._alpha<=0)return false;n=n._parent;}return true;
    }
    function tick():Void {
        var now:Number=getTimer(),delta:Number=Math.min(80,Math.max(0,now-previous));previous=now;
        if(!visible()){var clock:Object=OuroborosWaterClock39.state();if(clock.owner==host)clock.previous=now;return;}
        var colour:Number=Number(host.__OuroborosCausticColour37);if(isNaN(colour))colour=0xEEF7FF;
        elapsed=OuroborosWaterClock39.advance(host,colour);var f:Number=Math.floor(elapsed/50);if(f==last)return;last=f;
        if(tint!=colour){tint=colour;for(var j:Number=0;j<layers.length;++j){var c:Color=new Color(layers[j]);c.setTransform({ra:((colour>>16)&255)/255*100,ga:((colour>>8)&255)/255*100,ba:(colour&255)/255*100,aa:100,rb:0,gb:0,bb:0,ab:0});}}
        var phase:Number=(elapsed%20000)/20000*96,index:Number=Math.floor(phase),blend:Number=phase-index;
        layers[0].gotoAndStop(index+1);layers[1].gotoAndStop((index+1)%96+1);
        layers[0]._alpha=95*(1-blend);layers[1]._alpha=95*blend;
        if(layers.length==4){
            layers[2].gotoAndStop(index+1);layers[3].gotoAndStop((index+1)%96+1);
            layers[2]._alpha=layers[0]._alpha;layers[3]._alpha=layers[1]._alpha;
        }
    }
    static function main(mc:MovieClip):Void {var controller:OuroborosCausticsMovie37=new OuroborosCausticsMovie37(mc);mc.__OuroborosCaustics37=controller;}
}
