// Retain vanilla queue, completion callbacks and native letter timelines.
// Replace only an accepted sound and morph the complete notice locally.
class OuroborosQuestNotifications {
    var owner:OuroborosTheme;
    var base:MovieClip;
    var fog:OuroborosFogReveal;
    var objectives:Array;
    function OuroborosQuestNotifications(theme:OuroborosTheme) {
        owner=theme;fog=new OuroborosFogReveal(theme,true);objectives=[];
    }
    function invoke(node,original:Function,args,quest:Boolean) {
        // The upstream notification and objective code both call PlaySound
        // synchronously. Scope the interceptor to that call, including throws.
        var bridge=_global.gfx.io.GameDelegate;
        if(!quest || typeof(bridge.call)!="function" || typeof(owner.host.__OuroborosQuestSound)!="function")return original.apply(node,args);
        var saved=bridge.call,self:OuroborosQuestNotifications=this;
        var wrapped:Function=function() {
            if(arguments[0]=="PlaySound" && typeof(arguments[1][0])=="string" &&
               self.owner.host.__OuroborosQuestSound(arguments[1][0])==true)return;
            return saved.apply(this,arguments);
        };
        bridge.call=wrapped;
        try {return original.apply(node,args);} finally {if(bridge.call==wrapped)bridge.call=saved;}
    }
    function objectiveHooks():Void {
        var node:MovieClip=base.ObjectiveLineInstance;
        if(!OuroborosTheme.clip(node))node=base.ObjText;
        if(!OuroborosTheme.clip(node)||typeof(node.ShowObjectives)!="function"||node.__crObjectiveSoundOwner==owner.driver)return;
        var original=node.ShowObjectives,self:OuroborosQuestNotifications=this;
        node.__crObjectiveSoundOwner=owner.driver;
        node.ShowObjectives=function(){return self.invoke(this,original,arguments,true);};
    }
    function objectiveFog():Void {
        for(var key:String in base) {
            if(key.substr(0,9)!="objective" || isNaN(Number(key.substr(9))))continue;
            var node:MovieClip=base[key];
            if(!OuroborosTheme.clip(node)||node.__crObjectiveReveal!=undefined || node._visible==false || node._alpha<=0)continue;
            var content:MovieClip=node.ObjectiveTextFieldInstance;
            if(!OuroborosTheme.clip(content))continue;
            node.__OuroborosLocalReveal=true;
            var local:OuroborosFogReveal=new OuroborosFogReveal(owner,true);
            node.__crObjectiveReveal=local;local.reveal([node]);objectives.push(node);
        }
        for(var i:Number=objectives.length-1;i>=0;--i) {
            var target:MovieClip=objectives[i],effect:OuroborosFogReveal=target.__crObjectiveReveal;
            if(base[target._name]!=target || target._visible==false || base._visible==false){effect.stop();objectives.splice(i,1);}
            else {effect.advanceLocal();if(!effect.active)objectives.splice(i,1);}
        }
    }
    function letter(node:MovieClip):Void {
        if(!OuroborosTheme.clip(node)||!OuroborosTheme.clip(node.Letter_mc))return;
        var field:TextField=node.Letter_mc.LetterTextInstance;
        if(!OuroborosTheme.text(field))return;
        field.__crQuestFont=true;field.__crLarge50=true;
        field.__crStableSize=15; // 21px after display-role gain, 16.8px in the compact notice.
        owner.font(field,42);
        // Keep the native letters and their timelines alive, but paint the
        // requested two-line copy once instead of the old inline sentence.
        if(base.__crQuestNotification==true) {
            if(field.__crNoticeVisible57==undefined)field.__crNoticeVisible57=field._visible;
            field._visible=false;
        } else if(field.__crNoticeVisible57!=undefined) {
            field._visible=field.__crNoticeVisible57;
            delete field.__crNoticeVisible57;
        }
    }
    function attach(node:MovieClip):Void {
        if(!OuroborosTheme.clip(node)||typeof(node.ShowNotification)!="function")return;
        base=node;
        if(node.__crNotificationOwner==owner.driver)return;
        node.__crNotificationOwner=owner.driver;
        var self:OuroborosQuestNotifications=this;
        var original=node.ShowNotification;
        node.ShowNotification=function() {
            self.begin(this,arguments);
            return self.invoke(this,original,arguments,arguments[4]==undefined || Number(arguments[4])==0);
        };
        // Preload once; notification arrival never waits for an artwork fetch.
        var art:MovieClip=owner.loadArt(node,"__OuroborosNoticeEmblems","quest_emblems",
            {x:-104,y:0,w:550,h:100,nativeW:550,nativeH:100},false);
        if(OuroborosTheme.clip(art)){art._visible=false;art.__OuroborosLocalReveal=true;}
        objectiveHooks();
    }
    function begin(node:MovieClip,args):Void {
        fog.stop();node.__crNoticeRevealed=false;node.__crNoticeOpacity=0;node.__crNoticeExiting=false;
        var quest:Boolean=(args[4]==undefined || Number(args[4])==0) && String(args[0]).length>0;
        // Some HUD replacements identify typed announcements by the engine
        // sound ID. Localized words and objective / skill sounds are unrelated.
        if(!quest && args[0]!=undefined && String(args[0]).length>0) {
            var sound:String=String(args[2]).toLowerCase();
            quest=sound=="uiquestnew" || sound=="uiquestcomplete" || sound=="uiquestupdate" ||
                  sound=="uiquestfailed" || sound=="uiquestfail";
        }
        node.__crQuestNotification=quest;
        if(node.__crNoticeOriginal==undefined)
            node.__crNoticeOriginal={x:node._x,y:node._y,sx:node._xscale,sy:node._yscale};
        if(!quest) {
            var originalBox:Object=node.__crNoticeOriginal;
            node._x=originalBox.x;node._y=originalBox.y;
            node._xscale=originalBox.sx;node._yscale=originalBox.sy;
        }
        node.__crNoticeStarted=getTimer();
        var art:MovieClip=node.__OuroborosNoticeEmblems;
        if(OuroborosTheme.clip(art))art._visible=false;
        // The same animated template is used for non-quest announcements;
        // styling its text retains their native animation too. Dragon glyphs
        // live on the distinct ShoutAnimatedLetter and are never changed.
        letter(node.AnimatedLetter_mc);
        if(!quest)return;
        node.__crNoticeQuestName=String(args[0]);
        var status:String="";
        if(args[1]!=undefined)status=String(args[1]);
        while(status.length>0 && (status.charAt(status.length-1)==":" || status.charAt(status.length-1)==" "))status=status.substr(0,status.length-1);
        node.__crNoticeStatus=status;
        var type:Number=0;
        if(typeof(owner.host.__OuroborosQuestType)=="function")type=Number(owner.host.__OuroborosQuestType(String(args[0])));
        var categories:Array=["Misc","Main","MagesGuild","ThievesGuild","DarkBrotherhood","Companion","Favor","Daedric","Misc","CivilWar","DLC01","DLC02"];
        node.__crNoticeCategory=categories[type]==undefined?"Misc":categories[type];
        if(typeof(owner.host.__OuroborosQuestNotice)=="function")
            owner.host.__OuroborosQuestNotice(status,node.__crNoticeQuestName,node.__crNoticeCategory);
        var animation:MovieClip=node.AnimatedLetter_mc;
        if(OuroborosTheme.clip(animation) && animation.__crShowLetterOwner!=owner.driver && typeof(animation.ShowLetter)=="function") {
            var original=animation.ShowLetter;
            animation.__crShowLetterOwner=owner.driver;
            var self:OuroborosQuestNotifications=this;
            animation.ShowLetter=function() {
                self.letter(this);
                var index:Number=Number(this.QuestNameIndex);
                var result=original.apply(this,arguments);
                self.letter(this._parent["letter"+index]);
                return result;
            };
        }
    }
    function tick():Void {
        if(owner.kind.indexOf("hudmenu")<0)return;
        var hud:MovieClip=owner.host.HUDMovieBaseInstance;
        var node:MovieClip=OuroborosTheme.clip(hud)?hud.QuestUpdateBaseInstance:owner.host.QuestUpdateBaseInstance;
        if(node!=base || (OuroborosTheme.clip(node) && node.__crNotificationOwner!=owner.driver))attach(node);
        if(!OuroborosTheme.clip(base)){fog.stop();return;}
        objectiveHooks();objectiveFog();
        if(typeof(owner.host.__OuroborosQuestNotice)=="function" && owner.host.__OuroborosQuestNotice(this)==true)return;
        if(base.__crQuestNotification!=true)return;
        var art:MovieClip=base.__OuroborosNoticeEmblems;
        if(!OuroborosTheme.clip(art)||!art.__crLoaded)return;
        var opacity:Number=0;
        for(var key:String in base) {
            if(key.substr(0,6)!="letter" || isNaN(Number(key.substr(6))))continue;
            var glyph:MovieClip=base[key];
            if(!OuroborosTheme.clip(glyph)||glyph._visible==false)continue;
            letter(glyph);
            var alpha:Number=glyph._alpha;
            if(OuroborosTheme.clip(glyph.Letter_mc))alpha*=glyph.Letter_mc._alpha/100;
            if(OuroborosTheme.text(glyph.Letter_mc.LetterTextInstance))alpha*=glyph.Letter_mc.LetterTextInstance._alpha/100;
            opacity=Math.max(opacity,alpha);
        }
        var animation:MovieClip=base.AnimatedLetter_mc;
        if(OuroborosTheme.clip(animation)) {
            art._x=animation._x-(isNaN(Number(animation.EndPosition))? 104 : Number(animation.EndPosition));
            var field:TextField=animation.Letter_mc.LetterTextInstance;
            if(OuroborosTheme.text(field)) {
                var box:Object=owner.fieldBox(field,base);
                art._y=box.y+box.h*.5;
            }
        }
        art.art.gotoAndStop(base.__crNoticeCategory);
        copy(art.art);
        fitNotice(art);
        var falling:Boolean=base.__crNoticeRevealed==true && opacity<base.__crNoticeOpacity;
        if(falling)base.__crNoticeExiting=true;
        art._alpha=fog.duration<=0?opacity:100;art._visible=opacity>0 && base._visible!=false;
        if(art._visible && base.__crNoticeRevealed!=true) {
            base.__crNoticeRevealed=true;
            // One local mask keeps the exact paired family ornaments and
            // the two live text lines in the same reveal phase.
            fog.reveal([art]);
        }
        if(art._visible){
            if(base.__crNoticeExiting==true)fog.localVisibility([art],opacity/100);
            else fog.advanceLocal();
        }else if(base.__crNoticeRevealed==true)fog.stop();
        base.__crNoticeOpacity=opacity;
        if(opacity<=0 && getTimer()-base.__crNoticeStarted>1000){base.__crQuestNotification=false;fog.stop();}
    }

    function copy(parent:MovieClip):Void {
        // The approved notification floats over the world. Its original
        // family Ornament remains intact; only the separate old book skin is
        // hidden. Journal ornaments and the Player HUD are not changed.
        if(OuroborosTheme.clip(parent.BookContainer))parent.BookContainer._visible=false;
        var layer:MovieClip=parent.__OuroborosNoticeCopy;
        if(!OuroborosTheme.clip(layer)) {
            layer=parent.createEmptyMovieClip("__OuroborosNoticeCopy",parent.getNextHighestDepth());
            owner.live.passive(layer);
        }
        var stamp:String=base.__crNoticeStatus+"\n"+base.__crNoticeQuestName;
        if(layer.__crCopyStamp==stamp)return;
        layer.__crCopyStamp=stamp;
        for(var i:Number=0;i<2;++i) {
            var name:String=i==0?"NoticeHeading":"QuestName";
            var field:TextField=layer[name];
            if(!OuroborosTheme.text(field))layer.createTextField(name,i+1,i==0?-130:-110,0,i==0?260:220,i==0?24:50);
            field=layer[name];field.selectable=false;field.tabEnabled=false;
            // Exempt just this notification copy from the legacy HUD face.
            // All player-resource and tracker text keeps its existing owner.
            field.__crPoetry60=true;
            field.multiline=i!=0;field.wordWrap=i!=0;
            field.text=i==0?base.__crNoticeStatus:base.__crNoticeQuestName;
            var style:TextFormat=new TextFormat("Ouroboros Reference",i==0?18:21,0xF0EDE3);style.align="center";
            field.setNewTextFormat(style);field.setTextFormat(style);
            field.filters=[new flash.filters.DropShadowFilter(1.5,90,0x000000,.9,3,3,1.5,1)];
            // Preserve the full quest name, fitting only unusually long copy.
            var fitted:Number=Number(field.getTextFormat().size);
            for(var attempt:Number=0;attempt<12 && fitted>15;++attempt) {
                if(!(field.textHeight>(i==0?24:50) || (i==0 && field.textWidth>256)))break;
                fitted-=.5;style.size=fitted;field.setNewTextFormat(style);field.setTextFormat(style);
            }
            var height:Number=Number(field.textHeight);
            if(isNaN(height) || height<=0)height=fitted*1.2;
            field._height=height+4;field._y=(i==0?-20:18)-Math.min(height,i==0?height:50)*.5-2;
        }
    }

    function fitNotice(art:MovieClip):Void {
        // Scale the entire announcement, including native animated letters,
        // into a 660x120 frameless slot below the compass. The original title
        // gap stays proportional, rather than stretching the paired emblems.
        var original:Object=base.__crNoticeOriginal;
        base._xscale=original.sx*1.2;base._yscale=original.sy*1.2;
        var a:Object={x:-275,y:-50},b:Object={x:275,y:50};
        art.art.localToGlobal(a);art.art.localToGlobal(b);
        owner.host.globalToLocal(a);owner.host.globalToLocal(b);
        var w:Number=b.x-a.x,h:Number=b.y-a.y;
        if(!(w>0 && h>0))return;
        var gain:Number=Math.min(1,Math.min(660/w,120/h));
        base._xscale*=gain;base._yscale*=gain;
        var centre:Object={x:0,y:0};art.art.localToGlobal(centre);
        var target:Object={x:640,y:132};owner.host.localToGlobal(target);
        base._parent.globalToLocal(centre);base._parent.globalToLocal(target);
        base._x+=target.x-centre.x;base._y+=target.y-centre.y;
    }
}
