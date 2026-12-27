// Observe committed button actions while preserving native callback arguments,
// receiver, return value and exception behaviour. No input is manufactured.
class OuroborosButtonSounds {
    var owner:OuroborosTheme;
    var depth:Number;
    var lastCue:String;
    var lastAt:Number;
    function OuroborosButtonSounds(theme:OuroborosTheme) {
        owner=theme;depth=0;lastCue="";lastAt=-1000;
    }
    // Runs on the existing discovery cadence. Entry1 (New Game) is available
    // even when there are no saves. Do not start during the logo/loading fade.
    function mainReady():Void {
        if(owner.kind.indexOf("startmenu")<0 || owner.host.__OuroborosTitleActive==true)return;
        var menu=owner.host.Menu_mc;
        if(!OuroborosTheme.clip(menu))menu=owner.host;
        var list=menu.MainList;
        if(list==undefined && menu.MainListHolder!=undefined)list=menu.MainListHolder.List_mc;
        if(!OuroborosTheme.clip(list) || !OuroborosTheme.clip(list.Entry1))return;
        var node=list.Entry1;
        for(var depth:Number=0;node!=undefined && depth<8;++depth) {
            if(node._visible==false || node._alpha<95 || node.enabled==false)return;
            if(node._totalframes>0 && node._framesloaded<node._totalframes)return;
            if(node==owner.host)break;
            node=node._parent;
        }
        if(list.listAnimating==true)return;
        var plates=menu.MainRowBackground_mc;
        if(OuroborosTheme.clip(plates)) {
            var keys:Array=["continue","new_game","load","quit"];
            for(var i:Number=0;i<keys.length;++i) {
                var plate=plates["__OuroborosPlate"+keys[i]];
                if(OuroborosTheme.clip(plate)) {
                    var art=plate.__OuroborosEngraved;
                    if(!OuroborosTheme.clip(art) || (!art.__crLoaded && !art.__crFailed))return;
                }
            }
        }
        if(typeof(owner.host.__OuroborosMainMenuReady)=="function")
            // Native readiness is idempotent per menu generation. Repeating
            // this cheap notification also recovers a failed load/reused movie.
            owner.host.__OuroborosMainMenuReady();
    }
    function slug(value:String):String {
        value=value.toLowerCase();var out:String="";
        for(var i:Number=0;i<value.length && out.length<64;++i) {
            var c:String=value.charAt(i),n:Number=value.charCodeAt(i);
            if((n>=97&&n<=122)||(n>=48&&n<=57))out+=c;
            else if(out.length && out.charAt(out.length-1)!="_")out+="_";
        }
        while(out.charAt(out.length-1)=="_")out=out.substr(0,out.length-1);
        return out;
    }
    function cue(node,argument):String {
        var main:Boolean=owner.kind.indexOf("startmenu")>=0;
        var name:String=String(node._name).toLowerCase();
        if(name=="queststab")return "journal/journal";
        if(name=="statstab")return "journal/general_stats";
        if(name=="systemtab")return "journal/system";
        var entry=argument;
        if(entry!=undefined && entry.item!=undefined)entry=entry.item;
        if(entry!=undefined && entry.entry!=undefined)entry=entry.entry;
        var index=entry==undefined?undefined:entry.index;
        if(index==undefined && node.selectedIndex!=undefined)index=node.selectedIndex;
        if(index!=undefined && typeof(node.GetClipByIndex)=="function")entry=node.GetClipByIndex(index);
        var inMain:Boolean=false,inSaves:Boolean=false,inQuest:Boolean=false,ancestor=node;
        for(var level:Number=0;ancestor!=undefined && level<4;++level) {
            var ancestorName:String=String(ancestor._name).toLowerCase();
            if(ancestorName.indexOf("mainlist")>=0)inMain=true;
            if(ancestorName.indexOf("savelist")>=0)inSaves=true;
            if(ancestorName.indexOf("questlist")>=0||ancestorName.indexOf("titlelist")>=0)inQuest=true;
            ancestor=ancestor._parent;
        }
        if(main && inMain) {
            if(index==undefined && name.indexOf("entry")==0)index=Number(name.substr(5));
            var keys:Array=["continue","new_game","load","quit"];
            if(index>=0 && index<keys.length)return "main/"+keys[index];
        }
        if(inSaves)return main?"main/load_save":"journal/load_save";
        if(owner.journal() && inQuest)return "journal/quest_select";
        if(owner.journal() && (name=="uparrow"||name=="scrollup"||name=="upbutton"))return "journal/scroll_up";
        if(owner.journal() && (name=="downarrow"||name=="scrolldown"||name=="downbutton"))return "journal/scroll_down";
        var label=node.textField!=undefined?node.textField.text:node.label;
        if(entry!=undefined) {
            if(entry.textField!=undefined)label=entry.textField.text;
            else if(entry.text!=undefined)label=entry.text;
        }
        if(label!=undefined && typeof(label)=="object" && label.text!=undefined)label=label.text;
        var key:String=slug(label==undefined?name: String(label));
        if(key=="exit")key="quit";
        if(key=="mod_configuration")key="mcm";
        if(owner.journal() && (name.indexOf("questlist")>=0 || name.indexOf("questentry")>=0))key="quest_select";
        if(!key.length)key="select";
        return (main?"main/":owner.journal()?"journal/":"messages/")+key;
    }
    function play(soundKey:String):Void {
        var now:Number=getTimer();
        if(soundKey==lastCue && now-lastAt<90)return;
        lastCue=soundKey;lastAt=now;
        if(typeof(owner.host.__OuroborosButtonSound)=="function")owner.host.__OuroborosButtonSound(soundKey);
    }
    function wrap(node,name:String,acceptOnly:Boolean):Void {
        var marker:String="__crSound_"+name;
        if(typeof(node[name])!="function" || (node[marker]==owner.driver && node[name].__crSoundOwner==owner.driver))return;
        var original=node[name],self:OuroborosButtonSounds=this;
        node[marker]=owner.driver;
        node[name]=function() {
            var valid:Boolean=!acceptOnly || arguments[0]=="Accept" || arguments[0]=="Activate";
            // User-event callbacks mark released buttons false / zero.
            if(acceptOnly && arguments.length>1 && arguments[1]==false)valid=false;
            if(self.depth==0 && valid && this._visible!=false && this.enabled!=false)
                self.play(self.cue(this,arguments[0]));
            ++self.depth;
            try {return original.apply(this,arguments);} finally {--self.depth;}
        };
        node[name].__crSoundOriginal=original;node[name].__crSoundOwner=owner.driver;
    }
    function register(node):Void {
        if(owner.kind.indexOf("startmenu")<0 && !owner.journal() &&
            owner.kind.indexOf("dialoguemenu")<0 && owner.kind.indexOf("messagebox")<0 &&
            owner.kind.indexOf("quantitymenu")<0 && owner.kind.indexOf("textentrymenu")<0 &&
            owner.kind.indexOf("levelupmenu")<0 && owner.kind.indexOf("tutorialmenu")<0)return;
        if(!OuroborosTheme.clip(node) || node==owner.driver)return;
        // A single mouse callback per node avoids press+release double audio.
        if(typeof(node.onRelease)=="function")wrap(node,"onRelease",false);
        else if(typeof(node.onPress)=="function")wrap(node,"onPress",false);
        if(typeof(node.onItemPress)=="function")wrap(node,"onItemPress",false);
        else if(typeof(node.onItemClick)=="function")wrap(node,"onItemClick",false);
        if(typeof(node.ProcessUserEvent)=="function")wrap(node,"ProcessUserEvent",true);
    }
}
