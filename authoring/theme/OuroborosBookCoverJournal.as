// Keep the existing R60 journal controller and its expanded registration.
// Both the full panel and masked subpanels sample the same host-aligned book.
class OuroborosBookCoverJournal {
    var mc:MovieClip;
    var paper:MovieClip;
    var cover:Object;
    var clipped:Boolean;
    var width:Number;
    var height:Number;
    var headerRule:MovieClip;
    function OuroborosBookCoverJournal(target:MovieClip,isClipped:Boolean) {
        mc=target;clipped=isClipped;width=0;height=0;
        mc.__OuroborosStableArt=true;mc.hitTestDisable=true;
        mc.enabled=false;mc.tabEnabled=false;
        paper=mc.createEmptyMovieClip("journalBook",1);
        cover=new OuroborosBookCoverSurface(paper,"wide","material");
        var self:Object=this;
        mc.__OuroborosFitArtwork=function(w:Number,h:Number):Void {self.fit(w,h);};
        // The original controller changes the host registration when switching
        // Quest/Stats/System and MCM. No rebuild of that controller is needed.
        mc.onEnterFrame=function():Void {if(self.width>0)self.fit(self.width,self.height);};
    }
    function clip(value):Boolean {return typeof(value)=="movieclip";}
    function point(parent:MovieClip,x:Number,y:Number):Object {
        // All clearances are authored in the same 1536x864 reference space as
        // the native menu; the original journal controller uses 1280x720.
        var p:Object={x:x/1.2,y:y/1.2};
        _root.localToGlobal(p);parent.globalToLocal(p);return p;
    }
    function position(field:TextField,x:Number,y:Number,wide:Boolean,right:Boolean):Void {
        if(!(field instanceof TextField))return;
        var saved:Object=field.__OuroborosBookPosition;
        if(saved==undefined){
            saved={x:field._x,y:field._y,align:field.getTextFormat().align};
            field.__OuroborosBookPosition=saved;
        }
        if(!wide){
            field._x=saved.x;field._y=saved.y;
            if(right){var old:TextFormat=new TextFormat();old.align=saved.align;field.setTextFormat(old);}
            return;
        }
        var p:Object=point(field._parent,x,y);
        field._x=p.x-(right?field._width:0);field._y=p.y;
        if(right){var format:TextFormat=new TextFormat();format.align="right";field.setTextFormat(format);}
    }
    function delta(parent:MovieClip,amount:Number):Number {
        var a:Object=point(parent,0,0),b:Object=point(parent,amount,0);return b.x-a.x;
    }
    function inset(node:MovieClip,amount:Number,wide:Boolean):Void {
        if(!clip(node))return;
        var saved:Object=node.__OuroborosBookInset;
        var base:Number=node._x;
        if(saved!=undefined && Math.abs(base-saved.applied)<.05)base=saved.base;
        node._x=base+(wide?delta(node._parent,amount):0);
        node.__OuroborosBookInset={base:base,applied:node._x};
    }
    function findDate(node:MovieClip,depth:Number,budget:Object):TextField {
        if(!clip(node)||depth<0||budget.count++>64)return undefined;
        var field:TextField=node.DateText;
        if(field instanceof TextField){
            // A skin may use the same name in a save list. Only the existing
            // date in the top journal band is a folio header, never a row.
            if(field.__OuroborosBookPosition!=undefined)return field;
            var p:Object={x:field._x,y:field._y};
            field._parent.localToGlobal(p);_root.globalToLocal(p);
            if(p.y>=0&&p.y<172)return field;
        }
        if(depth==0)return undefined;
        for(var key:String in node){
            if(key.indexOf("__")==0||key=="_parent")continue;
            var child:MovieClip=node[key];
            if(clip(child)&&child._parent==node){
                var found:TextField=findDate(child,depth-1,budget);
                if(found instanceof TextField)return found;
            }
        }
        return undefined;
    }
    function clearance(wide:Boolean):Void {
        // Only the full standard journal owns live layout. Masked background
        // copies, other menus and MCM cannot move any controls through here.
        if(clipped)return;
        var fader:MovieClip=_root.QuestJournalFader;
        if(!clip(fader)||mc._parent!=fader.__OuroborosPanel)return;
        var menu:MovieClip=fader.Menu_mc,back:MovieClip=fader.__OuroborosPanel;
        if(!clip(menu)||!clip(back))return;
        for(var i:Number=0;i<3;++i){
            var folio:MovieClip=back["__folio59_"+i];
            if(!clip(folio))continue;
            position(folio.chapter59,256,65.6,wide,false);
            position(folio.title59,322,62,wide,false);
            // Preserve the real native fonts. A localized chapter may be
            // wider than the preview label; keep its title beside the glyphs.
            if(wide&&folio.chapter59 instanceof TextField&&folio.title59 instanceof TextField){
                var chapter:TextField=folio.chapter59,title:TextField=folio.title59;
                var gap:Number=delta(folio,12);
                title._x=Math.max(title._x,chapter._x+chapter.textWidth+4+gap);
            }
        }
        position(findDate(menu,3,{count:0}),1271.6,66.8,wide,true);
        var quests:MovieClip=menu.QuestsFader;
        var page:MovieClip=clip(quests)?quests.Page_mc:undefined;
        if(clip(page)&&page.__crFolioFit59&&page.__crQuestPage59){
            var list:MovieClip=page.TitleList;
            if(!clip(list)&&clip(page.TitleList_mc))list=page.TitleList_mc.List_mc;
            if(clip(list)){
                var owner:MovieClip=clip(page.TitleList_mc)&&list._parent==page.TitleList_mc?page.TitleList_mc:list;
                inset(owner,40,wide);
            }
            var layer:MovieClip=page.__OuroborosOrnaments;
            var frame:MovieClip=clip(layer)?layer.__OuroborosQuestList:undefined;
            var box:Object=page.__crQuestBox59;
            if(clip(frame)&&box!=undefined){
                // The loader reuses this same box when the list is refreshed.
                // Shift it as well as its passive frame so they stay together.
                var saved:Object=box.__OuroborosBookInset;
                var base:Number=box.x;
                if(saved!=undefined&&Math.abs(base-saved.applied)<.05)base=saved.base;
                box.x=base+(wide?delta(frame._parent,40):0);
                box.__OuroborosBookInset={base:base,applied:box.x};
                frame.__crBox=box;frame._x=box.x;
            }
        }
        if(headerRule==undefined){
            headerRule=mc.createEmptyMovieClip("folioHeaderRule",5);
            headerRule.enabled=false;headerRule.tabEnabled=false;headerRule.hitTestDisable=true;
        }
        headerRule._visible=wide;headerRule.clear();
        if(wide){
            var a:Object=point(headerRule,258.4,116),b:Object=point(headerRule,1277.6,116);
            headerRule.lineStyle(.65,0x77736A,55);headerRule.moveTo(a.x,a.y);headerRule.lineTo(b.x,b.y);
        }
    }
    function frameOwner(x:Number,y:Number,w:Number,h:Number):Void {
        if(clipped)return;
        var parent:MovieClip=mc._parent._parent;
        if(parent!=_root.QuestJournalFader&&parent!=_root.ConfigPanelFader&&parent!=_root)return;
        var edging:MovieClip=parent.__OuroborosEdging;
        if(!clip(edging)||!clip(edging.art))return;
        // Preserve the original holder's live fade, depth, expanded/compact
        // registration and controller readiness. Only its old art is dormant.
        edging.art._visible=false;
        var current:MovieClip=edging.__OuroborosBookFrame;
        if(!clip(current)){
            current=edging.createEmptyMovieClip("__OuroborosBookFrame",edging.getNextHighestDepth());
            current.__bookFrame=new OuroborosBookCoverSurface(current,"wide","frame");
        }
        var a:Object={x:x,y:y},b:Object={x:x+w,y:y+h};
        mc.localToGlobal(a);mc.localToGlobal(b);edging.globalToLocal(a);edging.globalToLocal(b);
        current._x=a.x;current._y=a.y;
        current.__bookFrame.fit(b.x-a.x,b.y-a.y);
    }
    function fit(w:Number,h:Number):Void {
        if(!(w>0 && h>0))return;
        width=w;height=h;
        var wide:Boolean=_root.__OuroborosQuestWide==true;
        var x:Number=0,y:Number=0,bw:Number=w,bh:Number=h;
        if(clipped) {
            // Original holder is at host(51,36), with a 1178x648 stage.
            // Match the full panel at host(24,28), not a second local image.
            x=(wide?10/1.2-51:24-51)*w/1178;
            y=(wide?20/1.2-36:28-36)*h/648;
            bw=(wide?1516/1.2:1232)*w/1178;
            bh=(wide?800/1.2:652)*h/648;
        }else if(wide) {
            // Exact frame-two registration from fit_quest_journal_2k.py.
            // The old loader maps 1232x664 stage units to 1232x652 host units.
            x=(10/1.2-24)*w/1232;
            y=(20/1.2-28)*(664/652)*h/664;
            bw=(1516/1.2)*w/1232;
            bh=(800/1.2)*(664/652)*h/664;
        }
        paper._x=x;paper._y=y;cover.fit(bw,bh);frameOwner(x,y,bw,bh);clearance(wide);
    }
}
