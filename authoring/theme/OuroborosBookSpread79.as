// Open quest book: fixed binding and pages; all quest records remain native.
class OuroborosBookSpread79 {
    static function page(mc:MovieClip,x:Number,y:Number,w:Number,h:Number,left:Boolean):Void {
        mc.lineStyle(1,0x77776B,90);mc.beginFill(0xC8C5B6,100);
        mc.moveTo(x,y+10);mc.curveTo(x+w*.5,y-5,x+w,y+10);
        mc.lineTo(x+w,y+h);mc.curveTo(x+w*.5,y+h-13,x,y+h);mc.lineTo(x,y+10);mc.endFill();
        // Binding shadows and fine page edges preserve their own dimensions.
        for(var i:Number=0;i<8;++i){mc.lineStyle(1,0x3B3932,12+i*3);var sx:Number=left?x+w-i:x+i;mc.moveTo(sx,y+11);mc.lineTo(sx,y+h-2);}
        mc.lineStyle(1,0x736F61,38);mc.moveTo(x+24,y+102);mc.lineTo(x+w-24,y+102);
    }
    static function draw(parent:MovieClip,r:Object):MovieClip {
        var mc:MovieClip=parent.__QuestBook79;if(mc!=undefined)return mc;
        mc=parent.createEmptyMovieClip("__QuestBook79",parent.getNextHighestDepth());
        OuroborosConceptArt62.passive(mc);mc.__OuroborosStationaryFrame79=true;
        mc._x=r.x;mc._y=r.y;
        var w:Number=r.w,h:Number=r.h,u:Number=Math.min(w/1160,h/700);
        mc.lineStyle(1,0x8B8B81,100);mc.beginFill(0x171815,100);mc.moveTo(0,0);mc.lineTo(w,0);mc.lineTo(w,h);mc.lineTo(0,h);mc.lineTo(0,0);mc.endFill();
        OuroborosNordicFrame71.draw(mc,0,0,w,h,18*u,"Inner");
        page(mc,18*u,14*u,w/2-24*u,h-32*u,true);page(mc,w/2+6*u,14*u,w/2-24*u,h-32*u,false);
        for(var i:Number=0;i<3;++i){var x:Number=(80+i*42)*u;mc.lineStyle(1,0x90918A,80);mc.beginFill(i==0?0x562A2C:0x353A3C,100);mc.moveTo(x,-20*u);mc.lineTo(x+29*u,-20*u);mc.lineTo(x+29*u,26*u);mc.lineTo(x+14*u,19*u);mc.lineTo(x,26*u);mc.lineTo(x,-20*u);mc.endFill();}
        return mc;
    }
}
