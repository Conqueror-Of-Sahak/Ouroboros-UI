// Live text keeps its measured rectangle. Shared complete corners sit outside
// its safe margins, with one selected material sample and continuous rails.
class OuroborosBookCoverFramedPanel {
    var mc:MovieClip;
    var cover:Object;
    function OuroborosBookCoverFramedPanel(target:MovieClip,config:Object) {
        mc=target;cover=new OuroborosBookCoverSurface(mc,"dynamic-dialogue","all");
        var self:Object=this;
        mc.__OuroborosFitArtwork=function(w:Number,h:Number):Void {self.fit(w,h);};
    }
    function fit(w:Number,h:Number):Void {cover.fit(w,h);}
}
