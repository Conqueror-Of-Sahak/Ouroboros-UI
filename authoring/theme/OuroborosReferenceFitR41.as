// Passive artwork only. Rebuild corners/rails in global stage coordinates so
// native menus with changing widths/heights cannot distort bitmap carvings.
class OuroborosReferenceFitR41 {
    var mc:MovieClip;
    var cfg:Object;
    var layer:MovieClip;
    var sx:Number;
    var sy:Number;
    var depth:Number;
    var key:String;
    function OuroborosReferenceFitR41(target:MovieClip,config:Object) {
        mc=target;cfg=config;key="";mc.__OuroborosStableArt=true;
        var self:OuroborosReferenceFitR41=this;
        mc.__OuroborosFitArtwork=function(w:Number,h:Number):Void {self.fit(w,h);};
    }
    function rect(node:MovieClip,x:Number,y:Number,w:Number,h:Number,colour:Number):Void {
        node.beginFill(colour,100);node.moveTo(x/sx,y/sy);
        node.lineTo((x+w)/sx,y/sy);node.lineTo((x+w)/sx,(y+h)/sy);
        node.lineTo(x/sx,(y+h)/sy);node.lineTo(x/sx,y/sy);node.endFill();
    }
    function piece(name:String,x:Number,y:Number,w:Number,h:Number,iw:Number,ih:Number,s:Number,leather:Boolean):Void {
        if(!(w>0&&h>0&&s>0))return;
        var shell:MovieClip=layer.createEmptyMovieClip("part"+depth,depth++);
        shell._x=x/sx;shell._y=y/sy;shell.hitTestDisable=true;
        shell.enabled=false;shell.tabEnabled=false;
        var image:MovieClip=shell.attachMovie(name,"image",1);
        image._xscale=s/sx*100;image._yscale=s/sy*100;
        image.hitTestDisable=true;image.enabled=false;image.tabEnabled=false;
        if(leather){var colour:Color=new Color(image);colour.setTransform({ra:52,ga:52,ba:52,aa:100,rb:0,gb:0,bb:0,ab:0});}
        if(w<iw*s-.001||h<ih*s-.001){
            var mask:MovieClip=shell.createEmptyMovieClip("clip",2);
            rect(mask,0,0,w,h,0xFFFFFF);mask.hitTestDisable=true;image.setMask(mask);
        }
    }
    function fit(nw:Number,nh:Number):Void {
        var o:Object={x:0,y:0},a:Object={x:1,y:0},b:Object={x:0,y:1};
        mc.localToGlobal(o);mc.localToGlobal(a);mc.localToGlobal(b);
        sx=Math.sqrt((a.x-o.x)*(a.x-o.x)+(a.y-o.y)*(a.y-o.y));
        sy=Math.sqrt((b.x-o.x)*(b.x-o.x)+(b.y-o.y)*(b.y-o.y));
        if(!(sx>0&&sy>0&&nw>0&&nh>0))return;
        var next:String=[nw,nh,sx,sy].join(":");if(next==key)return;key=next;
        if(layer!=undefined)layer.removeMovieClip();
        layer=mc.createEmptyMovieClip("ArtworkR41",100);layer.hitTestDisable=true;
        layer.enabled=false;layer.tabEnabled=false;depth=1;
        var w:Number=nw*sx,h:Number=nh*sy;
        if(cfg.single){
            var railScale:Number=cfg.scale;
            for(var rx:Number=0;rx<w-.001;rx+=cfg.rw*railScale)
                piece("T41",rx,0,Math.min(cfg.rw*railScale,w-rx),cfg.edge*railScale,cfg.rw,cfg.edge,railScale,false);
            return;
        }
        if(cfg.fill){
            var grain:Number=1/3,tw:Number=cfg.iw*grain,th:Number=cfg.ih*grain;
            for(var yy:Number=4;yy<h-4-.001;yy+=th)for(var xx:Number=4;xx<w-4-.001;xx+=tw)
                piece("Detail41",xx,yy,Math.min(tw,w-4-xx),Math.min(th,h-4-yy),cfg.iw,cfg.ih,grain,true);
        }
        if(!cfg.frame)return;
        var s:Number=Math.min(cfg.scale,Math.min(w/(cfg.corner*3),h/(cfg.corner*3)));
        var d:Number=cfg.corner*s,t:Number=cfg.edge*s;
        for(var bottom:Number=0;bottom<2;++bottom)for(var x:Number=d;x<w-d-.001;x+=cfg.rw*s)
            piece(bottom?"B41":"T41",x,bottom?h-t:0,Math.min(cfg.rw*s,w-d-x),t,cfg.rw,cfg.edge,s,false);
        for(var right:Number=0;right<2;++right)for(var y:Number=d;y<h-d-.001;y+=cfg.rh*s)
            piece(right?"R41":"L41",right?w-t:0,y,t,Math.min(cfg.rh*s,h-d-y),cfg.edge,cfg.rh,s,false);
        for(var right:Number=0;right<2;++right)for(var bottom:Number=0;bottom<2;++bottom)
            piece((bottom?"B":"T")+(right?"R":"L")+"41",right?w-d:0,bottom?h-d:0,d,d,cfg.corner,cfg.corner,s,false);
    }
}
