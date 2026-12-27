// Same pixel coordinates and uniform-scale rule as frame_system_r25.py.
class OuroborosFrameR25 {
    static function scale(w:Number,h:Number,cap:Number):Number {
        return Math.min(cap*.4/40,Math.min(w/120,h/120));
    }
    static function draw(target:Object,w:Number,h:Number,cap:Number,prefix:String):Void {
        if(!(w>0 && h>0 && cap>0))return;
        var s:Number=scale(w,h,cap),d:Number=48*s,t:Number=40*s;
        for(var bottom:Number=0;bottom<2;++bottom)for(var x:Number=d;x<w-d-.001;x+=926*s) {
            var n:Number=Math.min(926*s,w-d-x);
            target.piece(prefix+(bottom?"B":"T"),x,bottom?h-t:0,n,t,926,40,s,false);
        }
        for(var right:Number=0;right<2;++right)for(var y:Number=d;y<h-d-.001;y+=1240*s) {
            var n:Number=Math.min(1240*s,h-d-y);
            target.piece(prefix+(right?"R":"L"),right?w-t:0,y,t,n,40,1240,s,false);
        }
        for(var right:Number=0;right<2;++right)for(var bottom:Number=0;bottom<2;++bottom)
            target.piece(prefix+(bottom?"B":"T")+(right?"R":"L"),right?w-d:0,bottom?h-d:0,d,d,48,48,s,false);
    }
}
