// One projected light field. All metal receivers sample its coordinates/time.
class OuroborosWaterClock39 {
    static function state():Object {
        if(_global.__OuroborosWaterLight39==undefined)_global.__OuroborosWaterLight39={elapsed:0,previous:getTimer(),owner:undefined,colour:0xEEF7FF};
        return _global.__OuroborosWaterLight39;
    }
    static function advance(owner:MovieClip,colour:Number):Number {
        var s:Object=state(),now:Number=getTimer();
        if(now-s.previous>=50){s.elapsed+=Math.min(80,Math.max(0,now-s.previous));s.previous=now;}
        s.owner=owner;s.colour=colour;return s.elapsed;
    }
    static function value(frame:Number,x:Number,y:Number):Number {
        var xx:Number=Math.max(0,Math.min(127,x*128-.5)),yy:Number=Math.max(0,Math.min(71,y*72-.5));
        var ix:Number=Math.floor(xx),iy:Number=Math.floor(yy),fx:Number=xx-ix,fy:Number=yy-iy;
        var data:String=String(state().owner["__LightFrame"+frame]),ix2:Number=Math.min(127,ix+1),iy2:Number=Math.min(71,iy+1);
        var a:Number=parseInt(data.substr((iy*128+ix)*2,2),16),b:Number=parseInt(data.substr((iy*128+ix2)*2,2),16);
        var c:Number=parseInt(data.substr((iy2*128+ix)*2,2),16),d:Number=parseInt(data.substr((iy2*128+ix2)*2,2),16);
        return ((a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy)/255;
    }
    static function sample(x:Number,y:Number):Number {
        var phase:Number=(state().elapsed%20000)/20000*96,i:Number=Math.floor(phase),f:Number=phase-i;
        return (value(i,x,y)*(1-f)+value((i+1)%96,x,y)*f);
    }
}
