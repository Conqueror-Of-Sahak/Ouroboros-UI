// CNO owns its live objectives, ordering, fades and visibility. Skyrim owns
// journal active flags and input. This class only adds passive decoration.
class OuroborosQuestTracking {
    var owner:OuroborosTheme;
    var lists:Array;

    function OuroborosQuestTracking(theme:OuroborosTheme) {
        owner=theme;
        lists=[];
    }

    function registerList(list:MovieClip, role:String):Void {
        if(!OuroborosTheme.clip(list) || typeof(list.GetClipByIndex)!="function") return;
        if(list.__crQuestListRole==undefined) lists.push(list);
        list.__crQuestListRole=role;
        syncList(list);
    }

    function discover(node:MovieClip):Void {
        if(!OuroborosTheme.clip(node)) return;
        if(owner.journal()) {
            owner.layout.questPage(node);
            var titles=node.TitleList;
            if(!OuroborosTheme.clip(titles) && OuroborosTheme.clip(node.TitleList_mc)) titles=node.TitleList_mc.List_mc;
            if(OuroborosTheme.clip(titles)) {
                registerList(titles,"titles");
                var objectives=node.ObjectiveList;
                if(!OuroborosTheme.clip(objectives)) objectives=node.objectiveList;
                if(OuroborosTheme.clip(objectives)) objectives.__crQuestTitles=titles;
                registerList(objectives,"objectives");
            }
        }
    }

    function restoreTitleText(field:TextField):Void {
        if(!OuroborosTheme.text(field) || field.__crTitleBox58==undefined)return;
        var saved:Object=field.__crTitleBox58;
        if(Math.abs(field._x-saved.appliedX)<.05)field._x=saved.x;
        if(Math.abs(field._width-saved.appliedWidth)<.05)field._width=saved.w;
        delete field.__crTitleBox58;
    }

    function titleTextBox(field:TextField,item:MovieClip):Object {
        var box:Object=owner.fieldBox(field,item);
        var fullX:Number=field._x,fullW:Number=field._width,unit:Number=box.w/field._width;
        if(field.__crTitleBox58!=undefined) {
            var saved:Object=field.__crTitleBox58;
            if(Math.abs(field._x-saved.appliedX)<.05)fullX=saved.x;
            if(Math.abs(field._width-saved.appliedWidth)<.05)fullW=saved.w;
            box.x+=(fullX-field._x)*unit;box.w=fullW*unit;
        }
        if(unit>0) {
            // Reuse the left icon gutter for text. Every title reserves the
            // same right gutter, so tracking toggles never shift its name.
            var inset:Number=(OuroborosTheme.clamp(box.h*.83,16,26)+10)/unit;
            var textX:Number=Math.max(5,fullX-inset);
            var textW:Number=Math.max(20,fullX+fullW-inset-textX);
            field.__crTitleBox58={x:fullX,w:fullW,appliedX:textX,appliedWidth:textW};
            field._x=textX;field._width=textW;
        }
        return box;
    }

    function row(list:MovieClip, item:MovieClip, data:Object):Void {
        if(list.__crQuestListRole==undefined || !OuroborosTheme.clip(item)) return;
        owner.layout.questRow(list,item);
        var active:Boolean=data!=undefined && data.text!=undefined && data.active==true &&
            data.completed!=true && data.failed!=true && data.divider!=true;
        var group:Object=list.__crQuestTitles==undefined ? undefined : list.__crQuestTitles.selectedEntry;
        if(list.__crQuestListRole=="objectives" && group!=undefined && group.formID==0 && group.active!=true)
            active=false;
        var field:TextField=item.textField;
        var title:Boolean=list.__crQuestListRole=="titles";
        if(!title || data==undefined || data.text==undefined)restoreTitleText(field);
        var knot:MovieClip=item.__OuroborosTrackedQuest;
        var icon:MovieClip=item.EquipIcon;
        if(OuroborosTheme.text(field)) {
            field.__crQuestInk=data!=undefined && data.completed==true ? 0x808080 : 0xFFFFFF;
            owner.font(field,18);
        }
        var box:Object;
        if(OuroborosTheme.text(field))box=title && data!=undefined && data.text!=undefined ? titleTextBox(field,item) : owner.fieldBox(field,item);
        if(!active || !OuroborosTheme.text(field)) {
            if(OuroborosTheme.clip(knot)) knot._visible=false;
            if(OuroborosTheme.clip(icon) && icon.__crQuestOriginalAlpha!=undefined)
                icon._alpha=icon.__crQuestOriginalAlpha;
            return;
        }
        var size:Number=OuroborosTheme.clamp(box.h*.83,16,26);
        var x:Number=box.x-size-5;
        var y:Number=box.y+(box.h-size)*.5;
        if(title) {
            x=box.x+box.w-size-5;
        } else if(OuroborosTheme.clip(icon)) {
            var b:Object=icon.getBounds(item);
            if(b.xMax-b.xMin>1 && b.xMax-b.xMin<80 && b.yMax-b.yMin>1 && b.yMax-b.yMin<80) {
                x=(b.xMin+b.xMax-size)*.5;
                y=(b.yMin+b.yMax-size)*.5;
            }
        }
        knot=item.createEmptyMovieClip("__OuroborosTrackedQuest",item.getNextHighestDepth());
        knot._x=x;knot._y=y;
        knot.lineStyle(1,0xBED7DF,100);knot.beginFill(0xBED7DF,90);
        knot.moveTo(size*.5,size*.18);knot.lineTo(size*.8,size*.5);knot.lineTo(size*.5,size*.82);knot.lineTo(size*.2,size*.5);knot.lineTo(size*.5,size*.18);knot.endFill();
        knot.__crLoaded=true;owner.live.passive(knot);
        if(!OuroborosTheme.clip(knot)) {restoreTitleText(field);return;}
        knot._visible=knot.__crLoaded==true;
        if(title && !knot.__crLoaded)restoreTitleText(field);
        // Row fades and native list masks are inherited. Never brighten the
        // row itself or change its hit rectangle/selection behavior.
        if(knot.__crLoaded && OuroborosTheme.clip(icon)) {
            if(icon.__crQuestOriginalAlpha==undefined) icon.__crQuestOriginalAlpha=icon._alpha;
            icon._alpha=0;
        }
    }

    function syncList(list:MovieClip):Void {
        if(!OuroborosTheme.clip(list) || list.__crQuestListRole==undefined) return;
        var count:Number=Number(list.maxEntries);
        if(isNaN(count) || count<1) count=Number(list.iMaxItemsShown);
        if(isNaN(count) || count<1) count=32;
        count=Math.min(64,count);
        for(var i:Number=0;i<count;++i) {
            var item:MovieClip=list.GetClipByIndex(i);
            if(!OuroborosTheme.clip(item)) continue;
            var data:Object=item.itemIndex==undefined || list.entryList==undefined ? undefined : list.entryList[item.itemIndex];
            row(list,item,data);
        }
    }

    function cnoFont(field:TextField, heading:Boolean):Void {
        if(!OuroborosTheme.text(field))return;
        var key:String=field.text+":"+field._width+":"+heading;
        if(field.__crCNOFit==key)return;
        field.__crPoetry60=true;field.__crConceptFace63="Ouroboros System Reference";
        field.__crConceptFont62=heading?26:21;field.__crStableSize=heading?26:21;
        field.autoSize="none";field.textAutoSize="none";field.wordWrap=true;field.multiline=true;field.hscroll=0;
        var style:TextFormat=new TextFormat("Ouroboros System Reference",heading?26:21,heading?0xE7E5DE:0xCCD2D6);
        style.bold=false;style.letterSpacing=0;style.align="left";style.leading=4;
        field.setNewTextFormat(style);field.setTextFormat(style);
        field._height=Math.max(heading?37:29,field.textHeight+5);
        field.__crCNOFit=key;field.__crCNOSize=style.size;
    }

    function cnoItem(item:MovieClip):Boolean {
        if(!OuroborosTheme.clip(item) || !OuroborosTheme.clip(item.Title)) return false;
        var title:MovieClip=item.Title;
        var field:TextField=title.TitleTextField;
        if(!OuroborosTheme.text(field)) return false;
        var changed:Boolean=false;
        if(field.__crWidth50==undefined) {
            changed=true;field.__crWidth50=field._width;field.__crHeight50=field._height;
            field._width=field.__crWidth50*1.4;field._height=field.__crHeight50;
            field.__crOriginalSize=24;field.__crLarge50=true;
        }
        var oldHeight:Number=field._height;cnoFont(field,true);if(field._height!=oldHeight)changed=true;
        // R70: this long decorative dragon tail was the marked obstruction.
        // The live quest, objective marker, focus, ordering and fade stay CNO-owned.
        if(OuroborosTheme.clip(title.EndPiece))title.EndPiece._visible=false;
        if(item.ObjectiveItemList instanceof Array && item.ObjectiveItemList.length>0) {
            var first:MovieClip=item.ObjectiveItemList[0];
            if(first.__crY50==undefined)first.__crY50=first._y;
            var gap:Number=Math.max(0,title._y+field._y+field._height+6-first.__crY50);
            var expanded:Number=0;
            for(var i:Number=0;i<item.ObjectiveItemList.length;++i) {
                var objective:MovieClip=item.ObjectiveItemList[i];
                if(objective.__crY50==undefined)objective.__crY50=objective._y;
                var copy:TextField=objective.Objective.textField;
                if(copy.__crOriginalHeight79==undefined)copy.__crOriginalHeight79=copy._height;
                cnoFont(copy,false);
                if(objective._y!=objective.__crY50+gap+expanded){objective._y=objective.__crY50+gap+expanded;changed=true;}
                expanded+=Math.max(0,copy._height-copy.__crOriginalHeight79);
            }
        }
        // A readable unframed heading retains the native bracket and objective
        // cue. No extra title plate or replacement category art is added.
        var panel:MovieClip=title.__OuroborosQuestHeading;
        if(OuroborosTheme.clip(panel))panel.removeMovieClip();
        if(OuroborosTheme.clip(title.Bracket) && title.Bracket.__crAlpha50!=undefined)
            title.Bracket._alpha=title.Bracket.__crAlpha50;
        return changed;
    }

    function hudLayout():String {
        // This tiny passive movie is installed by the same FOMOD layout choice
        // as the web HUD. Material/artwork options never replace it.
        var config:MovieClip=owner.loadArt(owner.driver,"__OuroborosHUDLayout","hud_layout",
            {x:0,y:0,w:1,h:1,nativeW:1,nativeH:1},false);
        if(!OuroborosTheme.clip(config))return "bars";
        config._visible=false;
        if(!config.__crLoaded && !config.__crFailed)return undefined;
        return config.__crLoaded && config.art.__OuroborosHUDLayout=="orb" ? "orb" : "bars";
    }

    function cno(list:MovieClip):Void {
        if(!OuroborosTheme.clip(list) || !(list.entries instanceof Array) || typeof(list.AddQuest)!="function") return;
        if(list.__crQuestAnchorChecked!=true && typeof(list.positionX0)=="number" && typeof(list.positionY0)=="number") {
            var layout:String=hudLayout();
            // Stack stock CNO below the corner HUD, at the same left edge.
            // Keep deliberately customized CNO positions and native fades.
            if(layout!=undefined && Math.abs(list.positionX0-Stage.width*.008)<2 && Math.abs(list.positionY0-Stage.height*.125)<2) {
                var x:Number=Stage.height*6/1080;
                var y:Number=Stage.height*(layout=="orb" ? .30 : .42);
                var point:Object={x:x,y:y};
                list._parent.globalToLocal(point);
                list._x=point.x;list._y=point.y;
                list.positionX0=x;list.positionY0=y;
                if(typeof(list.maxHeight)=="number") list.maxHeight=Math.min(list.maxHeight,Stage.height*.94-y);
            }
            if(layout!=undefined)list.__crQuestAnchorChecked=true;
        }
        if(list.__crQuestAddOriginal==undefined) {
            var original=list.AddQuest;
            var self:OuroborosQuestTracking=this;
            list.__crQuestAddOriginal=original;
            list.AddQuest=function() {
                var result=original.apply(this,arguments);
                if(self.cnoItem(this.questItem) && typeof(this.Update)=="function")this.Update();
                return result;
            };
        }
        var changed:Boolean=false;
        for(var i:Number=0;i<list.entries.length && i<64;++i) if(cnoItem(list.entries[i]))changed=true;
        if(changed && typeof(list.Update)=="function")list.Update();
    }

    function scan():Void {
        if(owner.kind.indexOf("hudmenu")>=0 && OuroborosTheme.clip(owner.host.HUDMovieBaseInstance))
            cno(owner.host.HUDMovieBaseInstance.QuestItemList);
        if(owner.journal()) for(var i:Number=0;i<lists.length;++i) syncList(lists[i]);
    }
}
