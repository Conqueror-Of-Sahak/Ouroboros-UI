// Passive System/Stats chrome. No world screenshot or sample data enters Skyrim.
// The shared library contains independent whole-image decorations only.
class OuroborosSystemChrome82 {
    var fit:OuroborosConceptSystem62;
    var page:MovieClip;
    var layer:MovieClip;
    var library:MovieClip;
    var loader:MovieClipLoader;
    var listener:Object;
    var ready:Boolean=false;
    var route:String="";
    function OuroborosSystemChrome82(f:OuroborosConceptSystem62,p:MovieClip){
        fit=f;page=p;
        // Decorations belong beneath existing save screenshots and text.
        // Optical placement keeps the complete PNG, including any faint edge
        // pixels outside its measured ink, so it must not cover native data.
        layer=fit.layer(p,"__SystemChromeArtwork82");
        if(!OuroborosTheme.clip(layer))return;
        layer.__OuroborosConcept62=true;OuroborosConceptArt62.passive(layer);
        library=layer.createEmptyMovieClip("Library82",1);
        loader=new MovieClipLoader();listener={};
        var self:OuroborosSystemChrome82=this;
        listener.onLoadInit=function(target:MovieClip):Void {self.ready=true;self.render(self.route);};
        loader.addListener(listener);loader.loadClip("Ouroboros/r82/system-chrome.swf",library);
    }
    function image(name:String,symbol:String,r:Array,alpha:Number,shown:Boolean):Void {
        if(!ready)return;
        var mc:MovieClip=library[name];
        if(mc==undefined)mc=library.attachMovie(symbol,name,library.getNextHighestDepth());
        if(!OuroborosTheme.clip(mc))return;
        OuroborosConceptArt62.passive(mc);mc._visible=shown;mc._alpha=alpha;
        var meta:Object=OuroborosR82ArtMetadata.info(symbol);
        if(meta==undefined||!(meta.optical instanceof Array))return;
        var a:Array=meta.optical,b:Object=fit.rectangle(r,library),s:Number=Math.min(b.w/a[2],b.h/a[3]);
        if(!(s>0))return;
        // Optical placement changes the destination, never the source crop.
        mc._x=b.x+(b.w-a[2]*s)/2-a[0]*s;mc._y=b.y+(b.h-a[3]*s)/2-a[1]*s;
        mc._xscale=mc._yscale=s*100;
    }
    function render(type:String):Void {
        route=type;if(!OuroborosTheme.clip(layer))return;layer._visible=type=="stats"||type=="system";
        if(!layer._visible)return;
        if(layer.Heading==undefined)layer.createTextField("Heading",layer.getNextHighestDepth(),0,0,1,1);
        if(layer.Heading.text!="System")layer.Heading.text="System";
        fit.field(layer.Heading,OuroborosSystemLayout82.SidebarHeading,32,"left");
        var save:MovieClip=fit.first(page,["SaveLoadPanel","SaveLoadListHolder","SaveLoadPanel_mc","SaveLoadList"]);
        var savePage:Boolean=type=="system"&&OuroborosTheme.clip(save)&&fit.visible(save);
        for(var i:Number=0;i<3;++i)image("HeaderRule"+i,"Divider82",OuroborosSystemLayout82.HeaderRules[i],100,i<2||type=="stats"||savePage);
        for(var j:Number=0;j<2;++j)image("Banner"+j,"Banner82",OuroborosFrameMount83.banner(OuroborosSystemLayout82.Banners[j]),100,j==0||type=="stats"||savePage);
        image("StandingStone","StandingStone82",OuroborosSystemLayout82.StandingStone,62,true);
        image("Landscape","Landscape82",OuroborosSystemLayout82.Landscape,20,savePage);
        for(var k:Number=0;k<4;++k)image("SectionRule"+k,"Divider82",OuroborosSystemLayout82.StatsDividers[k],100,type=="stats");
        image("DetailsRule","Divider82",OuroborosSystemLayout82.SaveDetailsRule,80,savePage);
    }
}
