// Semantic sizes in the shared 1280 x 720 menu space. Native data, hit targets
// and input handlers remain owned by Skyrim. MCM and symbol fonts are exempt.
class OuroborosTypographyR38 {
    static function localSize(owner:OuroborosTheme,field:TextField,size:Number):Number {
        var a:Object={x:0,y:0},b:Object={x:0,y:1};
        field._parent.localToGlobal(a);field._parent.localToGlobal(b);
        owner.host.globalToLocal(a);owner.host.globalToLocal(b);
        var scale:Number=Math.sqrt((b.x-a.x)*(b.x-a.x)+(b.y-a.y)*(b.y-a.y))*field._yscale/100;
        return scale>.01?size/scale:size;
    }
    static function size(owner:OuroborosTheme,field:TextField,fallback:Number):Number {
        if(field.__crBakedLabel || field.__crCNOSize!=undefined || owner.live.inMCM(field))return fallback;
        var kind:String=owner.kind,path:String="",node=field;
        for(var i:Number=0;i<7 && node!=undefined;++i){path+="/"+String(node._name).toLowerCase();node=node._parent;}
        var desired:Number=0;
        if(kind.indexOf("messagebox")>=0)desired=22;
        else if(kind.indexOf("dialogue")>=0)desired=path.indexOf("exit")>=0?18:18;
        else if(kind.indexOf("loadingmenu")>=0) {
            desired=path.indexOf("location")>=0 || path.indexOf("level")>=0?22:18;
            if(path.indexOf("xp")>=0 || path.indexOf("experience")>=0)desired=16;
        } else if(owner.journal()) {
            desired=18;
            if(field.__crQuestListText59 || path.indexOf("titlelist")>=0 || path.indexOf("categorylist")>=0)desired=20;
            else if(path.indexOf("questtitle")>=0)desired=26;
            else if(path.indexOf("objective")>=0)desired=22;
            else if(path.indexOf("description")>=0)desired=18;
            else if(field.__crOuroborosTab || path.indexOf("queststab")>=0 || path.indexOf("statstab")>=0 || path.indexOf("systemtab")>=0)desired=18;
            else if(path.indexOf("date")>=0 || path.indexOf("time")>=0 || path.indexOf("level")>=0)desired=16;
            else if(path.indexOf("header")>=0 || path.indexOf("heading")>=0)desired=22;
            if(path.indexOf("buttonart")>=0 || path.indexOf("keylabel")>=0)desired=16;
        }
        return desired>0?localSize(owner,field,desired):fallback;
    }
}
