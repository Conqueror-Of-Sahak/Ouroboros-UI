// R19. Small, fixed vector effects; no screen-sized filters or particle allocation in tick.
class OuroborosTitleFX {
    var title:OuroborosTitleScreen;
    var mist:MovieClip;
    var motes:MovieClip;
    var wisps:Array;
    var dust:Array;
    var promptStars:Array;
    function OuroborosTitleFX(screen:OuroborosTitleScreen) {
        title=screen;wisps=[];dust=[];promptStars=[];
        mist=title.pivot.createEmptyMovieClip("__TitleMist19",-10);
        motes=title.pivot.createEmptyMovieClip("__TitleMotes19",title.pivot.getNextHighestDepth());
        title.owner.live.passive(mist);title.owner.live.passive(motes);
        for(var i:Number=0;i<5;++i){var w:MovieClip=mist.createEmptyMovieClip("W"+i,i);soft(w,32);wisps.push(w);}
        for(var n:Number=0;n<24;++n){var d:MovieClip=motes.createEmptyMovieClip("D"+n,n);star(d,1.2,2.2);dust.push(d);}
        for(var side:Number=0;side<2;++side){
            var p:MovieClip=title.prompt.createEmptyMovieClip("Spark"+side,side+3);p._x=side==0?-168:168;p._y=0;
            var halo:MovieClip=p.createEmptyMovieClip("Halo",1);soft(halo,15);halo._alpha=35;
            var core:MovieClip=p.createEmptyMovieClip("Core",2);star(core,3,3);promptStars.push(p);
        }
        mist._visible=motes._visible=false;
    }
    function soft(mc:MovieClip,r:Number):Void {
        mc.beginGradientFill("radial",[0xE2EDFA,0xC2D2E3,0x8BA5BE],[65,20,0],[0,72,255],{matrixType:"box",x:-r,y:-r,w:r*2,h:r*2,r:0});
        mc.moveTo(r,0);for(var n:Number=1;n<=24;++n)mc.lineTo(r*Math.cos(n*Math.PI/12),r*Math.sin(n*Math.PI/12));mc.endFill();
    }
    function star(mc:MovieClip,x:Number,y:Number):Void {
        mc.beginFill(0xEDF5FF,100);mc.moveTo(0,-y);mc.lineTo(x*.2,-y*.2);mc.lineTo(x,0);mc.lineTo(x*.2,y*.2);
        mc.lineTo(0,y);mc.lineTo(-x*.2,y*.2);mc.lineTo(-x,0);mc.lineTo(-x*.2,-y*.2);mc.lineTo(0,-y);mc.endFill();
    }
    function paint(pose:Object,ms:Number,visible:Boolean):Void {
        mist._visible=motes._visible=false;
        var progress:Number=Math.max(0,Math.min(1,pose.age/1300));
        var power:Number=pose.hitIndex==14?1:pose.idle?.24:.55;
        var active:Boolean=pose.hitIndex>=0 && pose.age<1300;
        for(var i:Number=0;i<wisps.length;++i){
            var w:MovieClip=wisps[i],sign:Number=i%2==0?-1:1;
            w._x=sign*(35+i*20+progress*38);w._y=8+i*5-progress*(18+i*3);
            w._xscale=160+i*30+progress*80;w._yscale=28+i*7+progress*18;
            w._alpha=active?pose.flash*(45+i*4)*power:0;
        }
        for(var n:Number=0;n<dust.length;++n){
            var d:MovieClip=dust[n],x:Number=-198+(n*73)%396;
            d._x=x+progress*(x<0?-1:1)*(12+(n*11)%31);
            d._y=-40+(n*31)%84-progress*(36+(n*17)%42);
            d._alpha=active?Math.sin(progress*Math.PI)*75*power:0;
            d._xscale=d._yscale=85+(n*17)%75;
        }
        var art:MovieClip=title.letters.art;
        var cursor:Number=-160+1320*Math.max(0,Math.min(1,pose.sweep));
        if(art.Specular!=undefined){art.Specular.Beam._x=cursor;art.Specular._alpha=pose.sweep<=1?95:0;}
        if(art.Glints!=undefined)for(var g:Number=0;g<6;++g){
            var spark:MovieClip=art.Glints["S"+g];
            var pass:Number=Math.max(0,1-Math.abs(spark._x-cursor)/75);
            var strength:Number=Math.max(pass*.95,pose.flash*(.55+(g*7)%10/25));
            spark._alpha=visible?strength*100:0;spark._xscale=spark._yscale=80+strength*70;
        }
        for(var k:Number=0;k<promptStars.length;++k)promptStars[k]._alpha=35+65*(pose.prompt-58)/42;
    }
    function dispose():Void {mist.removeMovieClip();motes.removeMovieClip();}
}
