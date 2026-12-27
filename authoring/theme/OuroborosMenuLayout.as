// Presentation guards for native controls. Positions use the visible label or
// glyph, never the bounds of a parent containing our added decoration.
class OuroborosMenuLayout {
    var owner:OuroborosTheme;
    var host:MovieClip;
    var modalButtons:Array;
    var modalText:TextField;
    var modalOwner:MovieClip;
    var modalPrompt:MovieClip;
    var modalInputPlatform:Number;
    var lastModal:String;
    var headers:Array;
    var loadingLayout:OuroborosLoadingLayout61;
    function OuroborosMenuLayout(theme:OuroborosTheme) {
        owner=theme;host=theme.host;modalButtons=[];lastModal="";headers=[];
        loadingLayout=new OuroborosLoadingLayout61(theme);
    }
    function visible(node):Boolean {
        for(var i:Number=0;i<24 && node!=undefined;++i) {
            if(node._visible==false || node._alpha<=0)return false;
            if(node==host)return true;
            node=node._parent;
        }
        return false;
    }
    function attached(node):Boolean {
        for(var i:Number=0;i<24 && node!=undefined;++i) {
            if(node==host)return true;
            if(node._parent==undefined || node._parent[node._name]!=node)return false;
            node=node._parent;
        }
        return false;
    }
    function markers(node:MovieClip):Void {
        // These are the native tab/list selection arrows, not platform glyphs.
        var names:Array=["SelectionMarkers_mc","SelectionMarkers","selectionMarkers","SelectionIndicatorHolder",
            "LeftArrow","RightArrow","leftArrow","rightArrow","Left","Right","left","right",
            "LeftIndicator","RightIndicator","leftIndicator","rightIndicator"];
        for(var i:Number=0;i<names.length;++i) {
            var part:MovieClip=node[names[i]];
            if(OuroborosTheme.clip(part) && !part.__crInputGlyph && !owner.containsText(part,0)) {
                if(part._alpha!=0)part._alpha=0;
                var layer:MovieClip=node.__OuroborosOrnaments;
                var skin:MovieClip=OuroborosTheme.clip(layer)?layer["__OuroborosArt"+part._name]:undefined;
                if(OuroborosTheme.clip(skin))skin._visible=false;
            }
        }
    }
    function register(node:MovieClip):Void {
        if(owner.journal() && String(node._name).toLowerCase()=="objectivesheader" && node.__crHeaderOwner59!=owner.driver) {
            node.__crHeaderOwner59=owner.driver;headers.push(node);
        }
        if(owner.kind.indexOf("messagebox")<0)return;
        var text:TextField=OuroborosTheme.text(node.MessageText)?node.MessageText:node.messageText;
        if(!OuroborosTheme.text(text))text=node.MessageTextField;
        if(OuroborosTheme.text(text)) {
            modalText=text;modalOwner=node;
            hookModal(node,"setupButtons");hookModal(node,"SetMessage");hookModal(node,"resetDimensions");hookModal(node,"ResetDimensions");
        }
        var name:String=String(node._name).toLowerCase();
        var field:TextField=OuroborosTheme.text(node.textField)?node.textField:node.label;
        if(!OuroborosTheme.text(field))field=node.ButtonText;
        if((name.indexOf("button")>=0 || name.indexOf("entry")==0) && OuroborosTheme.text(field) &&
            node.__crModalOwner59!=owner.driver) {
            node.__crModalOwner59=owner.driver;modalButtons.push(node);hookChoice(node);
        }
    }
    function hookModal(node:MovieClip,name:String):Void {
        var marker:String="__crModalHook59"+name;
        if(node[marker]!=undefined || typeof(node[name])!="function")return;
        var original=node[name],self:OuroborosMenuLayout=this;
        node[marker]=original;
        node[name]=function() {
            var result=original.apply(this,arguments);
            self.register(this);
            if(OuroborosTheme.clip(this.Buttons))for(var key:String in this.Buttons) {
                var button=this.Buttons[key];
                if(OuroborosTheme.clip(button) && button._parent==this.Buttons)self.register(button);
            }
            self.modal();self.owner.messagePanel(this);
            return result;
        };
    }
    function hideChoiceGlyphs(node:MovieClip):Void {
        var keys:Array=node.buttonArt instanceof Array?node.buttonArt:[node.ButtonArt,node.ButtonArt_mc];
        for(var i:Number=0;i<keys.length;++i)if(OuroborosTheme.clip(keys[i]))keys[i]._alpha=0;
    }
    function choiceFocus(node:MovieClip,step:Number):Void {
        var live:Array=[];
        for(var i:Number=0;i<modalButtons.length;++i)
            if(attached(modalButtons[i]) && visible(modalButtons[i]))live.push(modalButtons[i]);
        if(live.length==0)return;
        var index:Number=0;
        for(var j:Number=0;j<live.length;++j)if(live[j]==node)index=j;
        Selection.setFocus(live[(index+step+live.length)%live.length]);
    }
    function hookChoice(node:MovieClip):Void {
        var original=node.handleInput,self:OuroborosMenuLayout=this;
        if(typeof(original)=="function")node.handleInput=function(event,path) {
            var nav:String=String(event.navEquivalent).toLowerCase();
            // Observe the active input without replacing native activation.
            if(nav.indexOf("gamepad_")==0 || Number(event.code)>=266)self.modalInputPlatform=1;
            else if(Number(event.code)>0)self.modalInputPlatform=0;
            var previous:Boolean=nav=="left" || nav=="up" || nav=="gamepad_left" || nav=="gamepad_up";
            var next:Boolean=nav=="right" || nav=="down" || nav=="gamepad_right" || nav=="gamepad_down";
            if(previous || next) {
                if(event.value!="keyUp")self.choiceFocus(this,previous?-1:1);
                return true;
            }
            return original.apply(this,arguments);
        };
    }
    function modalPlate(node:MovieClip):MovieClip {
        // Decoration remains outside the native measurement tree.
        var layer:MovieClip=owner.ornamentLayer(host),box:Object=node.__crChoiceBox;
        if(!OuroborosTheme.clip(layer) || box==undefined)return undefined;
        var a:Object={x:box.x,y:box.y},z:Object={x:box.x+box.w,y:box.y+box.h};
        modalOwner.localToGlobal(a);host.globalToLocal(a);
        modalOwner.localToGlobal(z);host.globalToLocal(z);
        var skin:MovieClip=owner.loadArt(layer,"__OuroborosModalPrompt"+node._name,"prompt_plate",
            {x:a.x,y:a.y,w:z.x-a.x,h:z.y-a.y,nativeW:180,nativeH:36},false);
        var focus:Boolean=Selection.getFocus()==String(node) || node.hitTest(_root._xmouse,_root._ymouse,true);
        if(OuroborosTheme.clip(skin)) {
            // The metal never changes brightness on hover or selection.
            skin._visible=visible(node);skin._alpha=node._alpha*.82;
            var face:MovieClip=node.__crModalFace;
            if(!OuroborosTheme.clip(face)) {
                face=layer.createEmptyMovieClip("__OuroborosModalFace"+node._name,layer.getNextHighestDepth());
                node.__crModalFace=face;
                owner.live.passive(face);
            }
            var ix:Number=8*(z.x-a.x)/box.w,iy:Number=8*(z.y-a.y)/box.h;
            // A fine inset underline matches the accepted confirmation.
            // The face stays text-only; platform hints sit below the panel.
            var weight:Number=Math.max(1,1.5*(z.y-a.y)/box.h);
            face.clear();face.beginFill(0xDBE8EB,100);
            face.moveTo(a.x+ix,z.y-iy-weight);face.lineTo(z.x-ix,z.y-iy-weight);
            face.lineTo(z.x-ix,z.y-iy);face.lineTo(a.x+ix,z.y-iy);
            face.lineTo(a.x+ix,z.y-iy-weight);face.endFill();
            face._visible=visible(node) && skin.__crLoaded;
            face._alpha=node._alpha*(focus ? .9 : 0);
        }
        node.__crModalPlate59=skin;
        return skin;
    }
    function messagePanel(node:MovieClip):Void {
        var label:TextField=OuroborosTheme.text(node.MessageText)?node.MessageText:node.messageText;
        var back:MovieClip=OuroborosTheme.clip(node.Background_mc)?node.Background_mc:node.background;
        var box:Object=node.__crCompactBox;
        if(!OuroborosTheme.text(label) || box==undefined)return;
        var a:Object={x:box.x,y:box.y},z:Object={x:box.x+box.w,y:box.y+box.h};
        node.localToGlobal(a);host.globalToLocal(a);node.localToGlobal(z);host.globalToLocal(z);
        var layer:MovieClip=owner.ornamentLayer(host);
        var panel:MovieClip=owner.loadArt(layer,"__OuroborosMessage","message_panel",
            {x:a.x,y:a.y,w:z.x-a.x,h:z.y-a.y,nativeW:480,nativeH:300},true);
        if(OuroborosTheme.clip(panel)) {
            panel._visible=visible(node);panel._alpha=node._alpha;
            if(panel.__crLoaded && OuroborosTheme.clip(back))back._alpha=0;
        }
    }
    function safeBox(parent:MovieClip):Object {
        var stage:Object=Stage,box:Object=stage.safeRect;
        if(box==undefined || !(box.width>0 && box.height>0))box=stage.visibleRect;
        if(box==undefined || !(box.width>0 && box.height>0))box={x:0,y:0,width:Stage.width,height:Stage.height};
        var a:Object={x:box.x+24,y:box.y+24},b:Object={x:box.x+box.width-24,y:box.y+box.height-24};
        parent.globalToLocal(a);parent.globalToLocal(b);
        return {x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y};
    }
    function modalHint(items:Array,box:Object):Void {
        if(items.length==0 || !visible(modalOwner)) {
            if(OuroborosTheme.clip(modalPrompt))modalPrompt._visible=false;
            return;
        }
        var layer:MovieClip=owner.ornamentLayer(host);
        if(!OuroborosTheme.clip(layer))return;
        if(!OuroborosTheme.clip(modalPrompt)) {
            modalPrompt=layer.createEmptyMovieClip("__OuroborosModalHint61",layer.getNextHighestDepth());
            owner.live.passive(modalPrompt);
            modalPrompt.createTextField("label",1,0,0,1,24);
            owner.live.passive(modalPrompt.label);
            modalPrompt.label.selectable=false;modalPrompt.label.multiline=false;
            modalPrompt.label.wordWrap=false;modalPrompt.label.__crPoetry60=true;
        }
        // Native platform properties distinguish Xbox A from PlayStation
        // Cross. If not yet published, only the observed input is used.
        var candidates:Array=[items[0].node,modalOwner,modalOwner._parent,host];
        var platform;
        for(var i:Number=0;i<candidates.length;++i) {
            var node=candidates[i],p=node.CurrentPlatform;
            if(p==undefined)p=node._platform;
            if(p==undefined)p=node.platform;
            if(p==0 || p==1 || p==2){platform=p;break;}
        }
        if(platform==undefined)platform=modalInputPlatform;
        var text:String=platform==2?"Cross  Select    ·    D-pad  Navigate":
            platform==1?"A  Select    ·    D-pad  Navigate":
            platform==0?"Enter  Select    ·    Arrow keys  Navigate":"Select a choice    ·    Move left / right";
        var a:Object={x:box.x,y:box.y+box.h+9},z:Object={x:box.x+box.w,y:box.y+box.h+35};
        modalOwner.localToGlobal(a);host.globalToLocal(a);
        modalOwner.localToGlobal(z);host.globalToLocal(z);
        modalPrompt._x=a.x;modalPrompt._y=a.y;
        var field:TextField=modalPrompt.label;
        field._width=z.x-a.x;field._height=z.y-a.y;
        var style:TextFormat=new TextFormat("Ouroboros Reference",16,0xD8DFDE);
        style.align="center";style.bold=false;
        field.setNewTextFormat(style);field.text=text;field.setTextFormat(style);
        field.textAutoSize="shrink";
        modalPrompt._visible=true;modalPrompt._alpha=modalOwner._alpha;
    }
    function modal():Void {
        if(!OuroborosTheme.text(modalText) || !OuroborosTheme.clip(modalOwner) || !attached(modalOwner) || !visible(modalOwner)) {
            if(OuroborosTheme.clip(modalPrompt))modalPrompt._visible=false;
            return;
        }
        var items:Array=[],safe:Object=safeBox(modalOwner);
        var panelW:Number=Math.min(570,safe.w),innerW:Number=panelW-52;
        for(var i:Number=0;i<modalButtons.length;++i) {
            var button:MovieClip=modalButtons[i];
            if(!OuroborosTheme.clip(button) || !attached(button)) {
                if(OuroborosTheme.clip(button.__crModalPlate59))button.__crModalPlate59._visible=false;
                if(OuroborosTheme.clip(button.__crModalFace))button.__crModalFace._visible=false;
                modalButtons.splice(i--,1);continue;
            }
            if(!visible(button)) {
                if(OuroborosTheme.clip(button.__crModalPlate59))button.__crModalPlate59._visible=false;
                if(OuroborosTheme.clip(button.__crModalFace))button.__crModalFace._visible=false;
                continue;
            }
            hideChoiceGlyphs(button);markers(button);
            var box:Object=owner.promptBounds(button);if(box==undefined)continue;
            var a:Object={x:box.x,y:box.y},b:Object={x:box.x+box.w,y:box.y+box.h};
            button._parent.localToGlobal(a);modalOwner.globalToLocal(a);
            button._parent.localToGlobal(b);modalOwner.globalToLocal(b);
            items.push({node:button,x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y,
                width:Math.min(innerW,Math.max(114,b.x-a.x+32)),height:Math.max(36,b.y-a.y+14)});
        }
        // Native button order is retained; wrap long/localized choices into rows.
        var rows:Array=[],row:Array=[],rowW:Number=0,rowH:Number=0,totalH:Number=0;
        for(var n:Number=0;n<items.length;++n) {
            var entry:Object=items[n];
            if(row.length>0 && rowW+14+entry.width>innerW) {
                rows.push({items:row,w:rowW,h:rowH});totalH+=rowH+12;row=[];rowW=0;rowH=0;
            }
            if(row.length>0)rowW+=14;
            row.push(entry);rowW+=entry.width;rowH=Math.max(rowH,entry.height);
        }
        if(row.length>0){rows.push({items:row,w:rowW,h:rowH});totalH+=rowH;}
        modalText.wordWrap=true;modalText.multiline=true;modalText.autoSize=false;
        owner.font(modalText,18);
        var fmt:TextFormat=modalText.getTextFormat();fmt.align="center";
        modalText.setTextFormat(fmt);modalText.setNewTextFormat(fmt);modalText._width=innerW;
        var measured:Number=isNaN(modalText.textHeight)?modalText._height:modalText.textHeight;
        var promptH:Number=items.length?36:0;
        var textH:Number=Math.min(Math.max(28,measured+8),Math.max(40,safe.h-totalH-88-promptH));
        modalText._height=textH;modalText.textAutoSize="shrink";
        var panelH:Number=textH+52+(items.length?totalH+24:0);
        var panelX:Number=safe.x+(safe.w-panelW)/2,panelY:Number=safe.y+(safe.h-panelH-promptH)/2;
        modalText._x=panelX+26;modalText._y=panelY+26;
        modalOwner.__crCompactBox={x:panelX,y:panelY,w:panelW,h:panelH};
        if(OuroborosTheme.clip(modalOwner.Divider))modalOwner.Divider._alpha=0;
        var y:Number=panelY+26+textH+24;
        for(var r:Number=0;r<rows.length;++r) {
            var line:Object=rows[r],x:Number=panelX+(panelW-line.w)/2;
            for(var j:Number=0;j<line.items.length;++j) {
                var item:Object=line.items[j];
                var target:Object={x:x+(item.width-item.w)/2,y:y+(line.h-item.h)/2};
                var old:Object={x:item.x,y:item.y};
                modalOwner.localToGlobal(target);modalOwner.localToGlobal(old);
                item.node._parent.globalToLocal(target);item.node._parent.globalToLocal(old);
                item.node._x+=target.x-old.x;item.node._y+=target.y-old.y;
                item.node.__crChoiceBox={x:x,y:y,w:item.width,h:line.h};
                // Entire plate clicks through the real gfx Button callback.
                var lo:Object={x:x,y:y},hi:Object={x:x+item.width,y:y+line.h};
                modalOwner.localToGlobal(lo);item.node.globalToLocal(lo);
                modalOwner.localToGlobal(hi);item.node.globalToLocal(hi);
                var hit:MovieClip=item.node.__crChoiceHit;
                if(!OuroborosTheme.clip(hit))hit=item.node.createEmptyMovieClip("__crChoiceHit",item.node.getNextHighestDepth());
                hit.clear();hit.beginFill(0,0);hit.moveTo(lo.x,lo.y);hit.lineTo(hi.x,lo.y);
                hit.lineTo(hi.x,hi.y);hit.lineTo(lo.x,hi.y);hit.lineTo(lo.x,lo.y);hit.endFill();
                hit._visible=false;item.node.hitArea=hit;
                modalPlate(item.node);x+=item.width+14;
            }
            y+=line.h+12;
        }
        messagePanel(modalOwner);
        modalHint(items,modalOwner.__crCompactBox);
    }
    function loadingLevel(menu:MovieClip):Void {loadingLayout.level(menu);}
    function loading():Void {loadingLayout.tick();}
    function objectiveHeader(node:MovieClip):Void {
        if(host.__OuroborosConceptWorld62==true || host.__OuroborosConceptSystem62==true)return;
        if(!OuroborosTheme.clip(node) || !OuroborosTheme.clip(node._parent))return;
        var field:TextField=node.textField;
        if(!OuroborosTheme.text(field))for(var key:String in node)
            if(OuroborosTheme.text(node[key]) && node[key]._parent==node){field=node[key];break;}
        if(!OuroborosTheme.text(field))return;
        owner.font(field,22);
        var b:Object=node.getBounds(node._parent),text:Object=owner.visibleTextBox(field,node._parent);
        if(text==undefined || b.xMax-b.xMin<text.w+40)return;
        var stamp:String=[b.xMin,b.xMax,b.yMin,b.yMax,text.x,text.y,text.w,text.h,field.text,field.getTextFormat().size,node._visible,node._alpha].join("|");
        if(node.__crHeaderState59==stamp)return;
        var layer:MovieClip=owner.ornamentLayer(node._parent);if(!OuroborosTheme.clip(layer))return;
        var name:String="__OuroborosHeader"+node._name;
        var holder:MovieClip=layer[name];
        if(!OuroborosTheme.clip(holder)) {
            holder=layer.createEmptyMovieClip(name,layer.getNextHighestDepth());owner.live.passive(holder);
            holder.createTextField("caption",1,0,0,1,1);owner.live.passive(holder.caption);
        }
        var y:Number=text.y+text.h*.5-6;
        var left:MovieClip=owner.loadArt(holder,"left","ornate_rail_h",{x:b.xMin,y:y,w:text.x-b.xMin-12,h:12,nativeW:400,nativeH:20},false);
        var right:MovieClip=owner.loadArt(holder,"right","ornate_rail_h",{x:text.x+text.w+12,y:y,w:b.xMax-text.x-text.w-12,h:12,nativeW:400,nativeH:20},false);
        if(node.__crHeaderAlpha59==undefined || node._alpha!=0)node.__crHeaderAlpha59=node._alpha;
        var ready:Boolean=OuroborosTheme.clip(left) && left.__crLoaded && OuroborosTheme.clip(right) && right.__crLoaded;
        holder._visible=node._visible && ready;holder._alpha=node.__crHeaderAlpha59;
        node._alpha=ready?0:node.__crHeaderAlpha59;
        var copy:TextField=holder.caption;
        copy._x=text.x;copy._y=text.y;copy._width=text.w+4;copy._height=text.h+4;
        if(copy.text!=field.text)copy.text=field.text;
        var format:TextFormat=field.getTextFormat();format.align="left";format.color=0xFFFFFF;
        copy.setTextFormat(format);copy.setNewTextFormat(format);
        node.__crHeaderState59=ready?[b.xMin,b.xMax,b.yMin,b.yMax,text.x,text.y,text.w,text.h,field.text,field.getTextFormat().size,node._visible,node._alpha].join("|"):undefined;
    }
    static var interiorMotion59:Boolean=false;

    function wideBookTab(menu:MovieClip):Boolean {
        // A System subpage may temporarily lock tab navigation while its own list stays visible.
        return menu.iCurrentTab===1 || menu.iCurrentTab===2 ||
            (menu.iCurrentTab===0 && (menu.QuestsTab==undefined || !menu.QuestsTab.disabled) && !menu.bTabsDisabled);
    }

    function compactBook():Void {
        if(host.__OuroborosConceptWorld62==true||host.__OuroborosConceptSystem62==true)return;
        if(!owner.journal())return;
        // The original 1280 x 720 journal coordinate space remains intact for
        // native hitTest, list masks, popups and MCM. Transform its common owner once.
        if(!host.__crCompact59 && host._xscale>0 && host._yscale>0){
            host._x+=640*host._xscale/100*.22;host._y+=360*host._yscale/100*.22;
            host._xscale*=.78;host._yscale*=.78;host.__crCompact59=true;
        }
        var fader:MovieClip=host.QuestJournalFader;
        var menu:MovieClip=fader.Menu_mc;
        // Keep paper, list masks and cursor hit testing in the same coordinate space.
        // The compact transform may already include the player's own menu transform.
        var paperOwner:MovieClip=fader==undefined?undefined:fader.__OuroborosPanel;
        var paper:MovieClip=paperOwner==undefined?undefined:paperOwner.art;
        var edgeOwner:MovieClip=fader==undefined?undefined:fader.__OuroborosEdging;
        var edging:MovieClip=edgeOwner==undefined?undefined:edgeOwner.art;
        var config:MovieClip=host.ConfigPanelFader==undefined?undefined:host.ConfigPanelFader.configPanel;
        var wide:Boolean=host.__crCompact59 && paperOwner!=undefined && paperOwner.__crLoaded && menu!=undefined &&
            wideBookTab(menu) &&
            !(config!=undefined && config._visible && config._alpha>0 && host.ConfigPanelFader._visible && host.ConfigPanelFader._alpha>0);
        if(wide && !host.__OuroborosQuestWide) {
            host.__crBookX=host._x;host.__crBookY=host._y;
            host.__crBookSX=host._xscale;host.__crBookSY=host._yscale;
            host._x-=host._xscale*96/100;
            host._y+=host._yscale*(39.6/.78-54)/100;
            host._xscale*=1.15;host._yscale*=1.15;
        } else if(!wide && host.__OuroborosQuestWide) {
            host._x=host.__crBookX;host._y=host.__crBookY;
            host._xscale=host.__crBookSX;host._yscale=host.__crBookSY;
        }
        host.__OuroborosQuestWide=wide;
        var frame:Number=wide?2:1;
        if(paper!=undefined && paper._totalframes==2 && paper._currentframe!=frame)paper.gotoAndStop(frame);
        if(edging!=undefined && edging._totalframes==2 && edging._currentframe!=frame)edging.gotoAndStop(frame);
        if(!OuroborosTheme.clip(menu))return;
        // Reserve a real band for the engraving. Only the page bodies move;
        // the stock bottom bar, tabs, confirmation owner and open/close routing stay in place.
        var pages:Array=[menu.QuestsFader.Page_mc,menu.StatsFader.Page_mc,menu.SystemFader.Page_mc];
        for(var i:Number=0;i<pages.length;++i){
            var page:MovieClip=pages[i];
            if(!OuroborosTheme.clip(page)||page.__crFolioFit59)continue;
            var origin:Object={x:0,y:0};page.localToGlobal(origin);host.globalToLocal(origin);
            origin.x=76.8+.88*origin.x;origin.y=86+.88*origin.y;
            host.localToGlobal(origin);page._parent.globalToLocal(origin);
            page._x=origin.x;page._y=origin.y;page._xscale*=.88;page._yscale*=.88;
            page.__crFolioFit59=true;
        }
        var back:MovieClip=fader.__OuroborosPanel;
        if(!OuroborosTheme.clip(back)||!back.__crLoaded)return;
        var index:Number=Number(menu.iCurrentTab);
        var files:Array=["folio_journal_r59","folio_stats_r59","folio_system_r59"];
        if(isNaN(index)||index<0||index>=files.length)return;
        if(back.__crFolio59!=index || !OuroborosTheme.clip(back["__folio59_"+index])){
            var a:Object={x:34,y:77},b:Object={x:1246,y:172};
            host.localToGlobal(a);back.globalToLocal(a);host.localToGlobal(b);back.globalToLocal(b);
            for(var j:Number=0;j<files.length;++j)if(OuroborosTheme.clip(back["__folio59_"+j]))back["__folio59_"+j]._visible=false;
            var art:MovieClip=owner.loadArt(back,"__folio59_"+index,files[index],{x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y,nativeW:1212,nativeH:95},false);
            if(OuroborosTheme.clip(art)){
                art._visible=true;back.__crFolio59=index;
                if(art.title59==undefined){
                    var titles:Array=["Quest journal","Character records","System"];
                    var chapters:Array=["CHAPTER I","CHAPTER II","CHAPTER III"];
                    for(var k:Number=0;k<2;k++){
                        var key:String=k==0?"chapter59":"title59";
                        art.createTextField(key,20+k,24,k==0?14:34,322,k==0?22:45);
                        var label:TextField=art[key];label.selectable=false;label.text=k==0?chapters[index]:titles[index];
                        label.setTextFormat(new TextFormat("Ouroboros Reference",k==0?14:30,k==0?0xACACAC:0xE9E9E9,false));
                    }
                }
            }
        }
    }
    function tick():Void { compactBook();modal();loading();for(var i:Number=0;i<headers.length;++i)objectiveHeader(headers[i]); }
    function footerPrompt(node:MovieClip):Void {
        if(!owner.journal() || !visible(node))return;
        var parent:MovieClip=node,footer:Boolean=false;
        for(var i:Number=0;i<8 && OuroborosTheme.clip(parent);++i) {
            var name:String=String(parent._name).toLowerCase();
            if(name.indexOf("bottombar")>=0 || name.indexOf("bottomribbon")>=0)footer=true;
            parent=parent._parent;
        }
        if(!footer)return;
        var b:Object=owner.promptBounds(node);if(b==undefined)return;
        var a:Object={x:b.x,y:b.y},z:Object={x:b.x+b.w,y:b.y+b.h};
        node._parent.localToGlobal(a);host.globalToLocal(a);
        node._parent.localToGlobal(z);host.globalToLocal(z);
        var dx:Number=Math.max(68-a.x,Math.min(0,1212-z.x));
        var dy:Number=Math.max(650-a.y,Math.min(0,676-z.y));
        if(Math.abs(dx)<.05 && Math.abs(dy)<.05)return;
        var p:Object={x:a.x+dx,y:a.y+dy};host.localToGlobal(p);node._parent.globalToLocal(p);
        node._x+=p.x-b.x;node._y+=p.y-b.y;
    }
    function questPage(page:MovieClip):Void {
        if(host.__OuroborosConceptWorld62==true)return;
        if(!owner.journal())return;
        if(page.__crQuestPage59==true) {
            var oldLayer:MovieClip=owner.ornamentLayer(page);
            var old:MovieClip=OuroborosTheme.clip(oldLayer)?oldLayer.__OuroborosQuestList:undefined;
            if(OuroborosTheme.clip(oldLayer) && (!OuroborosTheme.clip(old) || !old.__crLoaded))owner.loadArt(oldLayer,"__OuroborosQuestList","journal_well",page.__crQuestBox59,false);
            return;
        }
        var list:MovieClip=page.TitleList;
        if(!OuroborosTheme.clip(list) && OuroborosTheme.clip(page.TitleList_mc))list=page.TitleList_mc.List_mc;
        if(!OuroborosTheme.clip(list) || typeof(list.GetClipByIndex)!="function")return;
        var viewport:MovieClip=OuroborosTheme.clip(list.border)?list.border:list;
        var b:Object=viewport.getBounds(list),w:Number=b.xMax-b.xMin;
        if(!(w>=120 && w<=500))return;
        var delta:Number=w*.25;
        list.__crQuestWidth59=delta;page.__crQuestPage59=true;
        var a:Object={x:0,y:0},z:Object={x:delta,y:0};
        list.localToGlobal(a);page.globalToLocal(a);list.localToGlobal(z);page.globalToLocal(z);
        var move:Number=z.x-a.x;
        var bounds:Object=viewport.getBounds(page);
        // Resize geometry proxies only. Ornamental art is refitted from
        // proportional pieces; the list, rows and scroll controls are unscaled.
        var proxies:Array=[list.border,list.mask,list.Mask_mc,list.ListMask];
        for(var i:Number=0;i<proxies.length;++i) {
            var proxy:MovieClip=proxies[i];
            if(OuroborosTheme.clip(proxy) && proxy.__crWideProxy59!=true) {
                proxy._width+=delta;proxy.__crWideProxy59=true;
            }
        }
        var scrolls:Array=[list.scrollbar,list.scrollBar,list.ScrollBar,page.TitleList_mc==undefined?undefined:page.TitleList_mc.scrollbar];
        for(var j:Number=0;j<scrolls.length;++j)if(OuroborosTheme.clip(scrolls[j]) && scrolls[j].__crWideProxy59!=true) {
            scrolls[j]._x+=delta;scrolls[j].__crWideProxy59=true;
        }
        var layer:MovieClip=owner.ornamentLayer(page);
        page.__crQuestBox59={x:bounds.xMin-10,y:bounds.yMin-8,w:bounds.xMax-bounds.xMin+move+20,h:bounds.yMax-bounds.yMin+16,nativeW:720,nativeH:480};
        if(OuroborosTheme.clip(layer))owner.loadArt(layer,"__OuroborosQuestList","journal_well",page.__crQuestBox59,false);
        var fields:Array=[page.questTitleText,page.QuestTitleText,page.questDescriptionText,page.DescriptionText,page.NoQuestsText];
        for(var k:Number=0;k<fields.length;++k) {
            var field:TextField=fields[k];
            if(OuroborosTheme.text(field) && field.__crDetailMoved59!=true) {
                field._x+=move;field._width=Math.max(100,field._width-move);field.__crDetailMoved59=true;
            }
        }
        var parts:Array=[page.Divider,page.ObjectiveList,page.objectiveList];
        for(var n:Number=0;n<parts.length;++n)if(OuroborosTheme.clip(parts[n]) && parts[n].__crDetailMoved59!=true) {
            parts[n]._x+=move;parts[n].__crDetailMoved59=true;
            if(parts[n]!=page.Divider)parts[n].__crQuestNarrow59=move;
        }
        var centers:Array=[page.questTitleEndpieces,page.ObjectivesHeader,page.objectivesHeader];
        for(var c:Number=0;c<centers.length;++c)if(OuroborosTheme.clip(centers[c]) && centers[c].__crDetailMoved59!=true) {
            centers[c]._x+=move*.5;centers[c].__crDetailMoved59=true;
        }
    }
    function questRow(list:MovieClip,item:MovieClip):Void {
        var field:TextField=item.textField;
        if(!OuroborosTheme.text(field))return;
        if(list.__crQuestListRole=="titles")field.__crQuestListText59=true;
        var delta:Number=list.__crQuestWidth59;
        if(delta==undefined && list.__crQuestNarrow59!=undefined)delta=-list.__crQuestNarrow59;
        if(delta==undefined)return;
        owner.quests.restoreTitleText(field);
        var saved:Object=field.__crWideField59;
        var width:Number=field._width;
        if(saved!=undefined && Math.abs(width-saved.applied)<.05)width=saved.original;
        field._width=Math.max(30,width+delta);
        field.__crWideField59={original:width,applied:field._width};
        var hit:MovieClip=OuroborosTheme.clip(item.hitArea)?item.hitArea:item.HitRect;
        if(OuroborosTheme.clip(hit) && hit.__crWideProxy59!=true){hit._width=Math.max(30,hit._width+delta);hit.__crWideProxy59=true;}
    }
    function journalContent(node:MovieClip):Void {
        if (!OuroborosTheme.clip(node)) return;
        // These timeline instances may be non-enumerable in replacement SWFs.
        // Explicit anchors make the System page and the MCM tree independent
        // of for-in enumeration and of the fader's current animation frame.
        var anchors:Array=[node.Menu_mc,node.QuestJournal,node.questJournal,
            node.configPanel,node.QuestsFader,node.StatsFader,node.SystemFader,
            node.Page_mc,node.BottomBar,node.BottomBar_mc,node.CategoryList_mc,
            node.SettingsPanel,node.SystemSettingsPage,node.SystemPage,node.SystemList,
            node.InputMappingPanel,node.OptionsListsPanel,
            node.QuestsTab,node.StatsTab,node.SystemTab,node.contentHolder,node.modListPanel,
            node.optionsPanel,node.infoPanel,node.titlebar,node.bottomBar,
            node.MainListHolder,node.MainList,node.SaveLoadPanel_mc,node.SaveLoadListHolder,
            node.SettingsPanel_mc,node.ConfirmPanel_mc,node.MessageMenu,node.MessageBoxMenu,
            node.Buttons,node.ButtonContainer,node.TopicListHolder,node.List_mc,
            node.SelectionIndicatorHolder,node.SelectionIndicator,node.scrollbar,
            node.scrollBar,node.ScrollBar,node.Scrollbar,node.ScrollBar_mc,
            node.ListScrollbar,node.upArrow,node.downArrow,node.thumb,node.track,
            node.ButtonArt,node.ButtonArt_mc,node.ExitButton,node.HUDMovieBaseInstance,
            node.MessageHolder,node.MessageTextHolder,node.Fader,node.BottomButtons_mc,
            node.modListFader,node.subListFader,node.list,node.optionsList,node.buttonPanel,
            node.leftButtonPanel,node.rightButtonPanel,node.buttonPanelL,node.buttonPanelR,
            node.objectiveList,node.objectivesHeader,node.headerDecor,node.decorTitle,
            node.textHolder,node.TextHolder];
        for (var i:Number=0;i<anchors.length;++i)
            if (OuroborosTheme.clip(anchors[i]) && anchors[i]!=node) owner.queueWalk(anchors[i],1,16);
    }

}
