// Matches authoring/frame-art-r24/frame-spec.json. Never stretches a carving.
class OuroborosFrameR24 {
    function OuroborosFrameR24() {}
    static function scale(w:Number,h:Number,cap:Number,small:Boolean):Number {
        return small?Math.min(cap/100,Math.min(w/800,h/256)):Math.min(cap/80,Math.min(w/640,h/400));
    }
    static function draw(target:Object,w:Number,h:Number,cap:Number,small:Boolean,footer:Boolean):Void {
        if(!(w>0 && h>0 && cap>0))return;
        var s:Number=scale(w,h,cap,small),cw:Number=small?200:160,ch:Number=small?128:150;
        var prefix:String=small?"Control":"Panel",dw:Number=cw*s,dh:Number=ch*s;
        for(var right:Number=0;right<2;++right)for(var bottom:Number=footer?1:0;bottom<2;++bottom)
            target.piece(prefix+(bottom?"B":"T")+(right?"R":"L"),right?w-dw:0,bottom?h-dh:0,dw,dh,cw,ch,s,false);
        if(footer)return;
        var run:Number=small?600:432;
        for(var edge:Number=0;edge<2;++edge)for(var x:Number=dw;x<w-dw-.001;x+=run*s) {
            var rh:Number=small && edge==1?68:56,n:Number=Math.min(run*s,w-dw-x);
            target.piece(prefix+(edge?"B":"T"),x,edge?h-rh*s:0,n,rh*s,run,rh,s,false);
        }
        var side:Number=small?112:80,step:Number=small?64:188;
        for(var edge:Number=0;edge<2;++edge)for(var y:Number=dh;y<h-dh-.001;y+=step*s) {
            var n:Number=Math.min(step*s,h-dh-y);
            target.piece(prefix+(edge?"R":"L"),edge?w-side*s:0,y,side*s,n,side,step,s,false);
        }
    }
}
