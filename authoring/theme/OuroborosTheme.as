

// Native menus retain their input/data models. Optional sound observers
// forward existing callbacks exactly once; artwork remains passive.
class OuroborosTheme {
    var host:MovieClip;
    var driver:MovieClip;
    var kind:String;
    var ticks:Number;
    var budget:Number;
    var meters:Array;
    var retiredScrollArrows:Array;
    var needsScan:Boolean;
    var live:OuroborosThemeLive;
    var engraved:OuroborosEngravedLabels;
    var sounds:OuroborosButtonSounds;
    var quests:OuroborosQuestTracking;
    var notifications:OuroborosQuestNotifications;
    var layout:OuroborosMenuLayout;
    var conceptSystem:OuroborosConceptSystem62;
    var conceptWorld:OuroborosConceptWorld62;
    var fog:OuroborosFogReveal;
    var loading:OuroborosLoadingRevealR42;
    var intro:OuroborosTitleScreen;
    var surfaceLight:OuroborosSurfaceLightR28;
    var scanQueue:Array;
    var scanIndex:Number;
    var scanGeneration:Number;
    var scanning:Boolean;
    var timingReports:Number;
    var lastQuestFader:MovieClip;
    var lastConfigFader:MovieClip;

    function OuroborosTheme(mc:MovieClip) {
        driver = mc;
        host = mc._parent;
        kind = host.__OuroborosMenuKind == undefined ? String(host._url).toLowerCase() : String(host.__OuroborosMenuKind);
        host.__OuroborosThemeReady = 44;
        host.__OuroborosThemeLoading = false;
        ticks = 0;
        timingReports = 0;
        meters = [];
        retiredScrollArrows = [];
        needsScan = true;
        live = new OuroborosThemeLive(this);
        engraved = new OuroborosEngravedLabels(this);
        sounds = new OuroborosButtonSounds(this);
        quests = new OuroborosQuestTracking(this);
        notifications = new OuroborosQuestNotifications(this);
        layout = new OuroborosMenuLayout(this);
        conceptSystem = new OuroborosConceptSystem62(this);
        conceptWorld = new OuroborosConceptWorld62(this);
        fog = new OuroborosFogReveal(this);
        intro = new OuroborosTitleScreen(this);
        surfaceLight = new OuroborosSurfaceLightR28(this);
        if(kind.toLowerCase().indexOf("loadingmenu")>=0)loading=new OuroborosLoadingRevealR42(this);
        scanQueue=[];scanIndex=0;scanGeneration=0;scanning=false;
        live.passive(driver);
        var self:OuroborosTheme = this;
        host.__OuroborosRegisterMetalR28=function(node:MovieClip):Void {self.surfaceLight.register(node);};
        driver.onEnterFrame = function():Void { self.tick(); };
        // Apply the first presentation during construction, without waiting
        // for the next movie frame while the vanilla menu is visible.
        tick();
    }

    static function clip(value):Boolean {
        return typeof(value) == "movieclip";
    }

    static function text(value):Boolean {
        return value instanceof TextField;
    }

    static function clamp(n:Number, a:Number, b:Number):Number {
        return Math.max(a, Math.min(b, n));
    }

    function font(field:TextField,cap:Number):Boolean {return live.font(field,cap);}

    function scaleArt(target:MovieClip,box:Object):Void {
        target._xscale=box.w/box.nativeW*100;target._yscale=box.h/box.nativeH*100;
        if(box.uniform==true) {
            var o:Object={x:0,y:0},a:Object={x:1,y:0},b:Object={x:0,y:1};
            target._parent.localToGlobal(o);target._parent.localToGlobal(a);target._parent.localToGlobal(b);
            var sx:Number=Math.sqrt((a.x-o.x)*(a.x-o.x)+(a.y-o.y)*(a.y-o.y));
            var sy:Number=Math.sqrt((b.x-o.x)*(b.x-o.x)+(b.y-o.y)*(b.y-o.y));
            if(sx>0 && sy>0) {
                var s:Number=Math.min(box.w*sx/box.nativeW,box.h*sy/box.nativeH);
                target._xscale=s/sx*100;target._yscale=s/sy*100;
            }
        }
    }

    function fitArt(holder:MovieClip, box:Object):Void {
        var changed:Boolean=holder.__crFitW!=box.w || holder.__crFitH!=box.h;
        holder.__crBox = box;holder.__crFitW=box.w;holder.__crFitH=box.h;
        holder._x = box.x;
        holder._y = box.y;
        if (holder.__crLoaded) {
            scaleArt(holder.art,box);
            holder.art.__OuroborosButtonOutline=box.buttonOutline==true;
            if(typeof(holder.art.__OuroborosFitSelector)=="function")holder.art.__OuroborosFitSelector();
            if(typeof(holder.art.__OuroborosFitArtwork)=="function")holder.art.__OuroborosFitArtwork(box.nativeW,box.nativeH);
            if(changed)live.fitSurfaces();
        }
    }

    function loadArt(parent:MovieClip, name:String, asset:String, box:Object, behind:Boolean):MovieClip {
        return OuroborosThemeAssets.loadArt(this,parent,name,asset,box,behind);
    }

    function fieldBox(field:TextField, parent:MovieClip):Object {
        var a:Object = {x:field._x,y:field._y};
        var b:Object = {x:field._x+field._width,y:field._y+field._height};
        field._parent.localToGlobal(a); parent.globalToLocal(a);
        field._parent.localToGlobal(b); parent.globalToLocal(b);
        return {x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y};
    }

    function addBox(all:Object, box:Object):Object {
        if (all == undefined) return {x:box.x,y:box.y,w:box.w,h:box.h};
        var right:Number = Math.max(all.x+all.w,box.x+box.w);
        var bottom:Number = Math.max(all.y+all.h,box.y+box.h);
        all.x = Math.min(all.x,box.x); all.y = Math.min(all.y,box.y);
        all.w = right-all.x; all.h = bottom-all.y;
        return all;
    }

    function dialogueChoices(menu:MovieClip):Void {
        var parent:MovieClip = menu.TopicListHolder;
        if (!clip(parent) || !clip(parent.List_mc)) return;
        // Hide the native decorative arrows even during empty/copy transitions.
        if (clip(parent.ScrollIndicators)) parent.ScrollIndicators._alpha=0;
        var list:MovieClip = parent.List_mc;
        var count:Number = Number(list.maxEntries);
        if (isNaN(count) || count<1) count=8;
        count=Math.min(count,32);
        var changed:Boolean = false;
        for (var i:Number=0;i<count;++i) {
            var row:MovieClip = list["Entry"+i];
            if (clip(row) && text(row.textField)) {
                if (font(row.textField,14)) changed=true;
            }
        }
        // Reflow using the game's own multiline layout after changing font
        // metrics. Do not replace selection, scroll or click handlers.
        if (changed) list.__crReflow=true;
        if (list.__crReflow && !list.listAnimating && typeof(list.UpdateList)=="function") {
            list.__crReflow=false;
            list.UpdateList();
        }

        var bounds:Object;
        var selection:Object;
        var opacity:Number=0;
        for (var j:Number=0;j<count;++j) {
            var entry:MovieClip = list["Entry"+j];
            if (!clip(entry) || entry._visible==false || list._visible==false ||
                entry.itemIndex==undefined || !text(entry.textField)) continue;
            var field:TextField = entry.textField;
            var selected:Boolean = entry.itemIndex==list.selectedIndex;
            var data:Object = list.entryList[entry.itemIndex];
            if (data==undefined) data={};
            var disabled:Boolean = data.disabled==true || data.enabled==false;
            field.textColor = 0xFFFFFF;
            var b:Object = fieldBox(field,parent);
            bounds=addBox(bounds,b);
            if (selected) selection=b;
            opacity=Math.max(opacity,list._alpha);
        }
        var copy:MovieClip = parent.TextCopy_mc;
        if (clip(copy) && text(copy.textField)) {
            font(copy.textField,14);
            copy.textField.textColor=0xFFFFFF;
            if (copy._visible && copy._alpha>0) {
                var copied:Object = fieldBox(copy.textField,parent);
                bounds=addBox(bounds,copied);
                if (selection==undefined) selection=copied;
                opacity=Math.max(opacity,copy._alpha);
            }
        }
        if (bounds==undefined || !(bounds.w>0 && bounds.h>0)) {
            if (clip(parent.__OuroborosChoices)) parent.__OuroborosChoices._visible=false;
            return;
        }
        // The vanilla centered list moves every row to recenter selection.
        // Anchor the shell once to the holder, never to those moving bounds.
        // Normalize the visible rows back inside that same fixed viewport.
        if (parent.__crFixedBox==undefined) {
            parent.__crFixedBox={x:bounds.x-18,y:bounds.y-12,w:bounds.w+36,
                h:Math.max(160,bounds.h+24),nativeW:360,nativeH:200};
        }
        var box:Object=parent.__crFixedBox;
        var offset:Number=box.y+12-bounds.y;
        if (list._visible!=false) list._y+=offset;
        if (clip(copy) && copy._visible) copy._y+=offset;
        if (selection!=undefined) selection.y+=offset;
        // Long topics can grow the viewport downward without moving its top.
        box.h=Math.max(box.h,bounds.h+24);
        var panel:MovieClip=loadArt(parent,"__OuroborosChoices","dialogue_choices",box,true);
        if (!clip(panel)) return;
        panel._visible=true;
        panel._alpha=opacity>0 ? 100 : 0;
        // These two named clips are ONLY the vanilla line/knot artwork.
        // Leave the actual topic list, copy text and timeline intact.
        if (panel.__crLoaded) {
            if (clip(parent.ListPanel)) parent.ListPanel._alpha=0;
            if (clip(parent.PanelCopy_mc)) parent.PanelCopy_mc._alpha=0;
        }
        if (selection!=undefined) {
            var chosen:MovieClip=loadArt(panel,"__OuroborosSelection","dialogue_selection",
                {x:selection.x-panel._x-7,y:selection.y-panel._y-2,
                 w:selection.w+14,h:selection.h+4,nativeW:324,nativeH:32},false);
            if (clip(chosen)) chosen._visible=true;
        } else if (clip(panel.__OuroborosSelection)) panel.__OuroborosSelection._visible=false;
    }

    function dialogueExit(menu:MovieClip):Void { live.dialogueExit(menu); }

    function dialogue():Void {
        if(host.__OuroborosConceptWorld62==true)return;
        if (kind.indexOf("dialoguemenu")<0) return;
        var nodes:Array=[host.DialogueMenu_mc,host.DialogueMenu,host.Menu_mc,host];
        for (var i:Number=0;i<nodes.length;++i) {
            if (!clip(nodes[i])) continue;
            dialogueChoices(nodes[i]);
            dialogueExit(nodes[i]);
        }
    }

    function journalPanel(parent:MovieClip, full:Boolean):Void {
        if (!clip(parent) || parent.__OuroborosConceptShell69==true) return;
        var topLeft:Object = {x:24,y:28};
        var bottomRight:Object = {x:1256,y:680};
        host.localToGlobal(topLeft); parent.globalToLocal(topLeft);
        host.localToGlobal(bottomRight); parent.globalToLocal(bottomRight);
        var box:Object = {x:topLeft.x,y:topLeft.y,w:bottomRight.x-topLeft.x,
            h:bottomRight.y-topLeft.y,nativeW:1232,nativeH:664};
        // Re-evaluate after timeline fades and MCM's swapDepths. A failed or
        // occupied background depth must never mark the skin as completed.
        if (full) loadArt(parent,"__OuroborosPanel","journal_panel",box,true);
        var edge:MovieClip=loadArt(parent,"__OuroborosEdging","journal_frame",box,false);
        live.journalFooter(parent);
        journalSkinState(parent);
        if (clip(edge) && edge.__crLoaded && clip(parent.__OuroborosPanel) && parent.__OuroborosPanel.__crLoaded && (!clip(parent.__OuroborosFooter) || parent.__OuroborosFooter.__crLoaded)) host.__OuroborosJournalReady=44;
    }

    function journalSkinState(parent:MovieClip):Void {
        if(!clip(parent)) return;
        var content:MovieClip;
        var visible:Boolean=true;
        var alpha:Number=100;
        if(parent==host) {
            visible=!clip(host.QuestJournalFader) && !clip(host.ConfigPanelFader);
        } else {
            if(parent==host.QuestJournalFader) content=parent.Menu_mc;
            else if(parent==host.ConfigPanelFader) content=parent.configPanel;
            // SkyUI animates these direct children, not the fader parent.
            // Sibling skins must copy that live fade or the closed MCM layer
            // stays opaque over the journal. The fader's own opacity is
            // already inherited once and must not be multiplied a second time.
            visible=clip(content) && content._visible!=false && content._alpha>0;
            alpha=clip(content)?content._alpha:0;
        }
        if(parent.__OuroborosConceptShell69==true)visible=false;
        var skins:Array=[parent.__OuroborosPanel,parent.__OuroborosEdging,parent.__OuroborosFooter];
        for(var i:Number=0;i<skins.length;++i) if(clip(skins[i])) {
            skins[i]._visible=visible;
            skins[i]._alpha=alpha;
            skins[i].__crFadeOwner=content;
        }
    }

    function journal():Boolean {
        return kind.indexOf("quest_journal")>=0 || kind.indexOf("journal")>=0 ||
            clip(host.QuestJournalFader) || clip(host.ConfigPanelFader);
    }

    function journalNativeFrame(fader:MovieClip):Void {
        live.journalNativeFrame(fader);
    }

    function containsText(node:MovieClip, depth:Number):Boolean {
        if (depth>5) return true;
        var fields:Array=[node.textField,node.label,node.TitleText,node.QuestTitleText,node.questTitleText,
            node.MessageText,node.messageText,node.ButtonText,node.titleText,node.valueText,node.titleTextField,
            node.labelTextField,node.valueTextField];
        for(var i:Number=0;i<fields.length;++i) if(text(fields[i])) return true;
        if(clip(node.textHolder) && containsText(node.textHolder,depth+1)) return true;
        if(clip(node.TextHolder) && containsText(node.TextHolder,depth+1)) return true;
        for (var k:String in node) {
            if (k.indexOf("__cr")==0 || k.indexOf("__Ouroboros")==0) continue;
            var child=node[k];
            if (child==undefined || child._parent!=node) continue;
            if (text(child) || (clip(child) && containsText(child,depth+1))) return true;
        }
        return false;
    }

    function protectedArt(name:String):Boolean {
        return name.indexOf("mask")>=0 || name.indexOf("hit")>=0 ||
            name.indexOf("screenshot")>=0 || name.indexOf("preview")>=0;
    }

    function tintArt(node:MovieClip, red:Number, green:Number, blue:Number):Void {
        var tint:Color=new Color(node);
        var original:Object=tint.getTransform();
        // _alpha is the alpha multiplier of this SAME color transform.
        // Setting aa=100 resurrected invisible list masks and fills, producing
        // the full-list burgundy slabs seen in-game. Preserve live fades and
        // intentional zero alpha, including artwork hidden by this skin.
        tint.setTransform({ra:red,ga:green,ba:blue,rb:0,gb:0,bb:0,
            aa:original.aa,ab:original.ab});
    }

    function ornamentLayer(parent:MovieClip):MovieClip {
        if (clip(parent.__OuroborosOrnaments)) return parent.__OuroborosOrnaments;
        // Keep the full-page backing slot free while the native timeline is
        // opening. A small early ornament must not occupy that later slot.
        var first:Number=journal() && (parent==host || parent==host.QuestJournalFader ||
            parent==host.ConfigPanelFader) ? -16383 : -16384;
        for(var d:Number=first;d<=-16382;++d) {
            if(parent.getInstanceAtDepth(d)==undefined) {
                var layer:MovieClip=parent.createEmptyMovieClip("__OuroborosOrnaments",d);
                live.passive(layer);return layer;
            }
        }
        return undefined;
    }

    function journalBackground(node:MovieClip):Boolean {
        if (!journal()) return false;
        var parent:MovieClip=node._parent;
        var b:Object=node.getBounds(parent);
        if (b.xMax-b.xMin<110 || b.yMax-b.yMin<90) return false;
        // All surfaces use one host-aligned engraving. Native panels therefore
        // cannot stretch the artwork, and separate fills join without a seam.
        var a:Object={x:51,y:36},z:Object={x:1229,y:684};
        host.localToGlobal(a);parent.globalToLocal(a);
        host.localToGlobal(z);parent.globalToLocal(z);
        var left:Number=Math.max(a.x,b.xMin),right:Number=Math.min(z.x,b.xMax);
        var top:Number=Math.max(a.y,b.yMin),bottom:Number=Math.min(z.y,b.yMax);
        if (!(right>left && bottom>top)) return false;
        if(node.__crSurfaceOwner!=driver) {
            node.__crSurfaceOwner=driver;live.surfaceNodes.push(node);
        }
        var layer:MovieClip=ornamentLayer(parent);
        if (!clip(layer)) return false;
        var holderName:String="__OuroborosSurface"+node._name;
        var holder:MovieClip=layer[holderName];
        if (!clip(holder)) {
            holder=layer.createEmptyMovieClip(holderName,layer.getNextHighestDepth());
            live.passive(holder);
        }
        var skin:MovieClip=loadArt(holder,"surface","journal_surface",
            {x:a.x,y:a.y,w:z.x-a.x,h:z.y-a.y,nativeW:1178,nativeH:648},false);
        // One backdrop per visible fader. Subpanels retain their frames but
        // must not stack another translucent backing over that same image.
        var shared:MovieClip=journalBackdrop(parent);
        if (clip(skin)) skin._visible=!clip(shared);
        holder.__crSharedBackground=clip(shared);
        // Frame bounded content wells, not the full-screen background twice.
        var well:MovieClip=holder.well;
        if ((right-left)<(z.x-a.x)*.86 && (bottom-top)>96 && live.journalWellAllowed(node)) {
            well=loadArt(holder,"well","journal_well",
                {x:left,y:top,w:right-left,h:bottom-top,nativeW:720,nativeH:480},false);
            if (clip(well)) well._visible=true;
        } else if (clip(well)) well._visible=false;
        var maskName:String="__OuroborosSurfaceMask"+node._name;
        var mask:MovieClip=layer[maskName];
        if (!clip(mask)) {
            mask=layer.createEmptyMovieClip(maskName,layer.getNextHighestDepth());
            live.passive(mask);
        }
        mask.clear();mask.beginFill(0xFFFFFF,100);
        mask.moveTo(left,top);mask.lineTo(right,top);mask.lineTo(right,bottom);
        mask.lineTo(left,bottom);mask.lineTo(left,top);mask.endFill();
        holder.setMask(mask);holder._visible=node._visible;
        if (node._alpha!=0 || node.__crSurfaceAlpha==undefined) node.__crSurfaceAlpha=node._alpha;
        holder._alpha=node.__crSurfaceAlpha;
        // Keep the native fill until the replacement really exists. This also
        // leaves MCM handlers, list bounds, input masks and faders untouched.
        if (clip(shared) || (clip(skin) && skin.__crLoaded)) node._alpha=0;
        else node._alpha=node.__crSurfaceAlpha;
        return true;
    }

    function journalBackdrop(node:MovieClip):MovieClip {
        var current:MovieClip=node;
        for (var depth:Number=0;depth<16 && clip(current);++depth) {
            // A loaded shared surface remains available while its native
            // owner fades to zero. Do not switch on a local fallback between
            // styling ticks and briefly draw both textures when it fades in.
            if (clip(current.__OuroborosPanel) && current.__OuroborosPanel.__crLoaded &&
                (current.__OuroborosPanel._visible || clip(current.__OuroborosPanel.__crFadeOwner)))
                return current.__OuroborosPanel;
            if (current==host || current==host.QuestJournalFader || current==host.ConfigPanelFader) break;
            current=current._parent;
        }
        return undefined;
    }

    function connectedRailBox(node:MovieClip, box:Object):Object {
        if (!journal()) return box;
        var name:String=String(node._name).toLowerCase();
        if (name=="track" || box.w<180 || box.w<box.h*5) return box;
        var parent:MovieClip=node._parent;
        var first:Object={x:box.x,y:box.y+box.h*.5};
        var last:Object={x:box.x+box.w,y:first.y};
        parent.localToGlobal(first);host.globalToLocal(first);
        parent.localToGlobal(last);host.globalToLocal(last);
        if (first.y<42 || first.y>678) return box;
        var x0:Number=38,x1:Number=1242;
        var found:Boolean=last.x-first.x>=800;
        // The header spans the entire journal. Within a content panel, pick
        // the narrowest containing background whose sides enclose this rail.
        if (first.y>138 || last.x-first.x<750) {
            var current:MovieClip=parent;
            var best:Number=x1-x0;
            for (var depth:Number=0;depth<7 && clip(current);++depth) {
                var names:Array=["Background","Background_mc","background","background_mc","bg","bg_mc","PanelRect","panelrect"];
                for (var i:Number=0;i<names.length;++i) {
                    var bg:MovieClip=current[names[i]];
                    if (!clip(bg) || bg==node || containsText(bg,0)) continue;
                    var b:Object=bg.getBounds(host);
                    var left:Number=Math.max(38,b.xMin),right:Number=Math.min(1242,b.xMax);
                    var width:Number=right-left;
                    if (width>=(last.x-first.x)*.8 && width<best && b.yMin<=first.y && b.yMax>=first.y &&
                        left<=first.x+10 && right>=last.x-10) {
                        // journal_well uses a 26.4px corner slice at 720px.
                        // Its visible side rail lies about one third in.
                        var seam:Number=8.8*width/720;
                        x0=left+seam;x1=right-seam;best=width;found=true;
                    }
                }
                if (current==host || current==host.QuestJournalFader || current==host.ConfigPanelFader) break;
                current=current._parent;
            }
        }
        if (!found) return box;
        var a:Object={x:x0,y:first.y},z:Object={x:x1,y:first.y};
        host.localToGlobal(a);parent.globalToLocal(a);
        host.localToGlobal(z);parent.globalToLocal(z);
        // Join beneath the existing side-rail centre, without moving text.
        return {x:a.x-3,y:box.y,w:z.x-a.x+6,h:box.h,nativeW:96,nativeH:18};
    }

    function tiledRail(parent:MovieClip,name:String,box:Object):MovieClip {
        var holder:MovieClip=parent[name];
        if (!clip(holder)) {
            holder=parent.createEmptyMovieClip(name,parent.getNextHighestDepth());
            live.passive(holder);
        }
        holder.__crTiled=true;
        // A rail can grow from the single-strip renderer. Retire that strip
        // and keep this renderer when the same native line later contracts.
        if (clip(holder.art)) holder.art._visible=false;
        holder._x=box.x;holder._y=box.y;holder.__crBox=box;
        var step:Number=96*box.h/18;
        var count:Number=Math.min(64,Math.ceil(box.w/step));
        var ready:Boolean=true;holder.__crFailed=false;
        for (var i:Number=0;i<count;++i) {
            var width:Number=Math.min(step,box.w-i*step);
            var part:MovieClip=loadArt(holder,"tile"+i,"ornate_rail_tile",
                {x:i*step,y:0,w:width,h:box.h,nativeW:96,nativeH:18},false);
            if (clip(part)) part._visible=true;
            if (!clip(part) || !part.__crLoaded) ready=false;
            if(!clip(part) || part.__crFailed)holder.__crFailed=true;
        }
        for (var j:Number=count;j<Number(holder.__crTileCount);++j)
            if (clip(holder["tile"+j])) holder["tile"+j]._visible=false;
        holder.__crTileCount=count;
        var cw:Number=30*box.h/18,ch:Number=16*box.h/18;
        var centre:MovieClip=loadArt(holder,"centre","ornate_rail_centre",
            {x:(box.w-cw)*.5,y:(box.h-ch)*.5,w:cw,h:ch,nativeW:30,nativeH:16},false);
        // New tiles receive newer depths after a resize. Keep the centre leaf
        // above them without allocating another depth on every refresh.
        var top:Number=holder.getNextHighestDepth()-1;
        if (clip(centre) && centre.getDepth()<top) centre.swapDepths(top);
        holder.__crLoaded=ready && clip(centre) && centre.__crLoaded;
        if(!clip(centre) || centre.__crFailed)holder.__crFailed=true;
        return holder;
    }

    function spineScrollbar(parent:MovieClip,name:String,asset:String,box:Object):MovieClip {
        var holder:MovieClip=parent[name];
        if (!clip(holder)) {
            holder=parent.createEmptyMovieClip(name,parent.getNextHighestDepth());
            live.passive(holder);
        }
        holder._x=box.x;holder._y=box.y;holder.__crBox=box;
        var step:Number=box.nativeH*box.w/box.nativeW;
        var count:Number=Math.ceil(box.h/step);
        var ready:Boolean=true;holder.__crFailed=false;
        for (var i:Number=0;i<count;++i) {
            var part:MovieClip=loadArt(holder,"segment"+i,asset,
                {x:0,y:i*step,w:box.w,h:step,nativeW:box.nativeW,nativeH:box.nativeH},false);
            if (clip(part)) part._visible=true;
            if (!clip(part) || !part.__crLoaded) ready=false;
            if(!clip(part) || part.__crFailed)holder.__crFailed=true;
        }
        for (var j:Number=count;j<Number(holder.__crSpineCount);++j)
            if (clip(holder["segment"+j])) holder["segment"+j]._visible=false;
        holder.__crSpineCount=count;
        var mask:MovieClip=parent[name+"Mask"];
        if (!clip(mask)) {
            mask=parent.createEmptyMovieClip(name+"Mask",parent.getNextHighestDepth());
            live.passive(mask);
        }
        mask._x=box.x;mask._y=box.y;
        mask.clear();mask.beginFill(0xFFFFFF,100);
        mask.moveTo(0,0);mask.lineTo(box.w,0);mask.lineTo(box.w,box.h);
        mask.lineTo(0,box.h);mask.lineTo(0,0);mask.endFill();
        holder.setMask(mask);holder.__crLoaded=ready;
        return holder;
    }

    function ornament(node:MovieClip,asset:String,nw:Number,nh:Number):MovieClip {
        live.rememberArt(node,asset,nw,nh);
        var parent:MovieClip=node._parent;
        var layer:MovieClip=ornamentLayer(parent);
        if(!clip(layer)) return undefined;
        var b:Object=node.getBounds(parent);
        var w:Number=b.xMax-b.xMin,h:Number=b.yMax-b.yMin;
        if(!(w>0 && h>0 && w<3000 && h<2000)) return undefined;
        if(asset=="ornate_rail_h") h=Math.max(12,h);
        if(asset=="ornate_rail_v") w=Math.max(12,w);
        var box:Object={x:b.xMin,y:b.yMin,w:w,h:h,nativeW:nw,nativeH:nh};
        var spine:Boolean=asset=="scroll_track" || asset=="scroll_thumb";
        if (spine) {
            // Artwork only: native hit areas, drag position, wheel handling,
            // focus and the list viewport remain owned by the game.
            box.w=asset=="scroll_track"?12:18;
            box.x=b.xMin+(w-box.w)*.5;
        }
        var name:String="__OuroborosArt"+node._name;
        var prior:MovieClip=layer[name];
        var connected:Boolean=journal() && asset=="ornate_rail_h" && String(node._name).toLowerCase()!="track" &&
            (w>=180 || (clip(prior) && prior.__crTiled==true));
        var skin:MovieClip;
        if (spine) skin=spineScrollbar(layer,name,asset,box);
        else if (connected) skin=tiledRail(layer,name,String(node._name).toLowerCase()=="headerdecor"?box:connectedRailBox(node,box));
        else skin=loadArt(layer,name,asset,box,false);
        if(clip(skin)) {
            skin.__crNativeSource=node;
            skin._visible=node._visible && (!(connected || spine) || skin.__crLoaded);
            if(node._alpha!=0 || node.__crArtAlpha==undefined) node.__crArtAlpha=node._alpha;
            skin._alpha=node.__crArtAlpha;
            node._alpha=skin.__crFailed ? node.__crArtAlpha : 0;
        }
        return skin;
    }

    function visibleTextBox(field:TextField, parent:MovieClip):Object {
        if(!text(field) || field._visible==false || field._alpha<=0 || String(field.text).length==0) return undefined;
        var sx:Number=Number(field._xscale)/100,sy:Number=Number(field._yscale)/100;
        if(isNaN(sx) || sx==0) sx=1;
        if(isNaN(sy) || sy==0) sy=1;
        sx=Math.abs(sx);sy=Math.abs(sy);
        var width:Number=Number(field.textWidth)*sx+4*sx;
        var height:Number=Number(field.textHeight)*sy+4*sy;
        if(isNaN(width) || width<=4*sx) width=field._width;
        if(isNaN(height) || height<=4*sy) height=field._height;
        width=Math.min(width,field._width);height=Math.min(height,field._height);
        var fmt:TextFormat=field.getTextFormat();
        var x:Number=field._x;
        if(fmt.align=="right") x+=field._width-width;
        else if(fmt.align=="center") x+=(field._width-width)*.5;
        var a:Object={x:x,y:field._y},b:Object={x:x+width,y:field._y+height};
        field._parent.localToGlobal(a);parent.globalToLocal(a);
        field._parent.localToGlobal(b);parent.globalToLocal(b);
        return {x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y};
    }

    function promptBounds(node:MovieClip):Object {
        var fields:Array=[node.textField,node.label,node.ButtonText,node.buttonText,node.LabelText];
        var all:Object;
        for(var i:Number=0;i<fields.length;++i) {
            var b:Object=visibleTextBox(fields[i],node._parent);
            if(b!=undefined) all=addBox(all,b);
        }
        var keys:Array=node.buttonArt instanceof Array ? node.buttonArt : [node.ButtonArt,node.ButtonArt_mc];
        for(var j:Number=0;j<keys.length;++j) {
            if(node.buttonArt instanceof Array && node._keyCodes instanceof Array &&
                !(Number(node._keyCodes[j])>0)) continue;
            var key:MovieClip=keys[j];
            if(!clip(key) || key._visible==false || key._alpha<=0) continue;
            var k:Object=key.getBounds(node._parent);
            if(k.xMax>k.xMin && k.yMax>k.yMin)
                all=addBox(all,{x:k.xMin,y:k.yMin,w:k.xMax-k.xMin,h:k.yMax-k.yMin});
        }
        return all;
    }

    function controlPlate(node:MovieClip):MovieClip {
        if(journal() || kind.indexOf("dialogue")>=0 || kind.indexOf("messagebox")>=0)return undefined;
        if(kind.indexOf("messagebox")>=0)return layout.modalPlate(node);
        var layer:MovieClip=ornamentLayer(node._parent);
        if(!clip(layer)) return undefined;
        // A control's getBounds includes invisible hit rectangles and old
        // caption clips. Use the visible glyphs and measured label instead,
        // including a right-aligned MCM Exit label in a wide native field.
        var b:Object=promptBounds(node);
        var prior:MovieClip=layer["__OuroborosPrompt"+node._name];
        if(b==undefined || !(b.w>3 && b.w<650 && b.h>3 && b.h<100)) {
            if(clip(prior)) prior._visible=false;
            return undefined;
        }
        var skin:MovieClip=loadArt(layer,"__OuroborosPrompt"+node._name,"prompt_plate",
            {x:b.x-8,y:b.y-3,w:b.w+16,h:b.h+6,nativeW:180,nativeH:36},false);
        if(clip(skin)) {
            skin._visible=node._visible;skin._alpha=node._alpha;
            var bg:MovieClip=clip(node.background)?node.background:node.Background;
            if(skin.__crLoaded && clip(bg) && !containsText(bg,0)) bg._alpha=0;
        }
        return skin;
    }

    function questCard(holder:MovieClip,title:TextField):Void {
        if(!clip(holder.art.Ornament) || !clip(holder.art.BookContainer))return;
        // Measure just the original ornament, never the old full-width card.
        var b:Object=holder.art.Ornament.getBounds(holder);
        var half:Number=Math.max(Math.abs(b.xMin),Math.abs(b.xMax));
        var height:Number=b.yMax-b.yMin;
        var textBox:Object=visibleTextBox(title,holder);
        if(textBox!=undefined) {
            half=Math.max(half,Math.max(Math.abs(textBox.x),Math.abs(textBox.x+textBox.w)));
            height=Math.max(height,textBox.h);
        }
        var w:Number=half*2+24;
        var h:Number=Math.max(64*Math.abs(holder.art._yscale)/100,height+24);
        var card:MovieClip=loadArt(holder,"__OuroborosQuestCard","quest_tracker_heading",
            {x:-w*.5,y:-h*.5,w:w,h:h,nativeW:324,nativeH:32},true);
        // Keep the original backing until the fitted passive skin is ready.
        holder.art.BookContainer._visible=!clip(card) || !card.__crLoaded;
    }

    function questEmblems(node:MovieClip):Void {
        if(node==undefined || !journal())return;
        var page:MovieClip=node._parent;
        var name:String="__OuroborosQuestEnds2K"+node._name;
        var holder:MovieClip=page[name];
        var selected=page.TitleList==undefined?undefined:page.TitleList.selectedEntry;
        var type=selected==undefined?undefined:selected.type;
        var nativeFrame:Number=node._currentframe;
        // Match the original eleven-frame timeline. Custom categories keep their native art.
        if(node._totalframes==11 && nativeFrame>=1 && nativeFrame<=11 &&
           !(type<0 || type>11)) {
            var center:Object={x:0,y:17.5};
            node.localToGlobal(center);page.globalToLocal(center);
            holder=loadArt(page,name,"quest_emblems",{x:center.x,y:center.y,
                w:550,h:100,nativeW:550,nativeH:100},false);
            if(holder!=undefined) {
                var art:MovieClip=holder.art;
                if(holder.__crLoaded && art._totalframes==11) {
                    if(art._currentframe!=nativeFrame)art.gotoAndStop(nativeFrame);
                    if(art.BookContainer!=undefined && art.Ornament!=undefined) {
                        art.BookContainer._visible=false;
                        holder._rotation=node._rotation;
                        holder._xscale=node._xscale;holder._yscale=node._yscale;
                        if(node.__crQuestEndAlpha==undefined || node._alpha!=0)
                            node.__crQuestEndAlpha=node._alpha;
                        holder._alpha=node.__crQuestEndAlpha;holder._visible=node._visible;
                        node._alpha=0;
                        return;
                    }
                }
            }
        }
        if(holder!=undefined)holder._visible=false;
        if(node.__crQuestEndAlpha!=undefined) {
            if(node._alpha==0)node._alpha=node.__crQuestEndAlpha;
            node.__crQuestEndAlpha=undefined;
        }
    }

    function journalChrome(node:MovieClip, name:String):Void {
        if(node.__crInputGlyph) return;
        var scrollRole20:String=String(node._parent._name).toLowerCase();
        var scrollArrow:Boolean=name=="uparrow" || name=="downarrow" || name=="scrollup" || name=="scrolldown" ||
            ((name=="up" || name=="down" || name=="upbutton" || name=="downbutton") &&
             (scrollRole20.indexOf("scroll")>=0 || scrollRole20.indexOf("list")>=0 || scrollRole20.indexOf("arrow")>=0));
        if(scrollArrow){
            if(node.__crRetiredScrollArrow20!=true){node.__crRetiredScrollArrow20=true;retiredScrollArrows.push(node);}
            node._visible=false;node._alpha=0;node.enabled=false;node.hitTestDisable=true;return;
        }
        if (name=="questtitleendpieces" || name=="questtitleendpieces_mc") {
            questEmblems(node);
            return;
        }
        // Masks, hit areas, save thumbnails and whole controls are not art.
        if (protectedArt(name) || layoutProxy(node,name)) return;
        var background:Boolean=name=="background" || name=="background_mc" ||
            name=="bg" || name=="bg_mc" || name=="panelrect";
        var decoration:Boolean=background || name.indexOf("divider")>=0 ||
            name.indexOf("border")>=0 || name.indexOf("selectionindicator")>=0 ||
            name.indexOf("selectindicator")>=0 || name.indexOf("selector")>=0 || name.indexOf("decor")==0 ||
            name=="headerline" || name=="headerdecor" || name=="verticalline" || name=="horizontalline" ||
            name=="selectionbg" || name=="selectionbackground" ||
            name=="up" || name=="down" || name=="left" || name=="right" ||
            name=="leftarrow" || name=="rightarrow" || name=="uparrow" || name=="downarrow" || name=="thumb" || name=="track" ||
            name=="seperator" || name=="separator";
        if (!decoration || containsText(node,0)) return;
        live.observeDecoration(node,name);
        if (background) {
            // Loading's location frame is literally named 'background'.
            // A global black transform erased it, and also fought the message
            // replacement's alpha. Only journal surfaces belong to this pass.
            if (journal() && !live.shortJournalPanel(node)) journalBackground(node);
            return;
        }
        if(name.indexOf("select")>=0) {
            var sb:Object=node.getBounds(node._parent);
            var sw:Number=sb.xMax-sb.xMin,sh:Number=sb.yMax-sb.yMin;
            // A holder is the list viewport, not a row. Never turn it or a
            // full-height selection mask into an enormous button plate.
            if(name.indexOf("holder")>=0 || !(sw>3 && sh>3 && sh<=96)) return;
        }
        if(journal() && (name=="left" || name=="right" || name=="leftarrow" || name=="rightarrow")) {
            var role:String=String(node._parent._name).toLowerCase();
            if(role=="queststab" || role=="statstab" || role=="systemtab") { node._alpha=0; return; }
        }
        tintArt(node,68,24,31);
        // A blur/GlowFilter rasterizes the original vector edges. Keep them crisp.
        node.filters=[];
        if(name.indexOf("select")>=0) ornament(node,"selection_plate",324,32);
        else if(name=="thumb") ornament(node,"scroll_thumb",18,25.05);
        else if(name=="track") ornament(node,"scroll_track",12,16.7);
        else if(name=="decortop" || name=="decorbottom" || name=="decortitle" || name=="decornormal" ||
                name.indexOf("divider")>=0 || name.indexOf("line")>=0 || name=="headerdecor" ||
                name=="separator" || name=="seperator" || name=="track") {
            var b:Object=node.getBounds(node._parent);
            var vertical:Boolean=(b.yMax-b.yMin)>(b.xMax-b.xMin);
            ornament(node,vertical?"ornate_rail_v":"ornate_rail_h",vertical?20:400,vertical?400:20);
        }
    }

    function layoutProxy(node:MovieClip, name:String):Boolean {
        // BSScrollingList reads border._height as its viewport. These are
        // geometry proxies, not visible rails; never skin or recolour them.
        if(name=="border" && clip(node._parent) &&
            (typeof(node._parent.GetClipByIndex)=="function" ||
             node._parent.entryList instanceof Array || node._parent.EntriesA instanceof Array)) return true;
        return false;
    }

    function messagePanel(node:MovieClip):Void {
        if(kind.indexOf("messagebox")>=0){layout.messagePanel(node);return;}
        var label=node.MessageText;
        if (!text(label)) label=node.messageText;
        if (!text(label)) return;
        var back:MovieClip=clip(node.Background_mc)?node.Background_mc:node.background;
        if (!clip(back)) return;
        var b:Object=back.getBounds(node);
        var w:Number=b.xMax-b.xMin,h:Number=b.yMax-b.yMin;
        if (!(w>30 && h>30)) return;
        var panel:MovieClip=loadArt(node,"__OuroborosMessage","message_panel",
            {x:b.xMin,y:b.yMin,w:w,h:h,nativeW:480,nativeH:300},true);
        if (clip(panel) && panel.__crLoaded) back._alpha=0;
        font(label,18);
    }

    function controllerColour(label:String):Number {
        if (label=="A") return 0x64D666;
        if (label=="B") return 0xEE5056;
        if (label=="X") return 0x56A4F4;
        if (label=="Y") return 0xC9C9C9;
        return -1;
    }

    function controllerGlyph(key:MovieClip,label:String,gamepad:Boolean):Void {
        if(!clip(key)) return;
        key.__crInputGlyph=true;
        var rgb:Number=-1;
        if(gamepad) {
            if(label=="A") rgb=0x64D666;
            else if(label=="B") rgb=0xEE5056;
            else if(label=="X") rgb=0x56A4F4;
            else if(label=="Y") rgb=0xC9C9C9;
        }
        var tint:Color=new Color(key);
        var current:Object=tint.getTransform();
        if(rgb>=0) {
            if(key.__crInputTransform==undefined) key.__crInputTransform=current;
            // Multiply the native glyph: shading and transparent cut-outs survive.
            // The action label and the Ouroboros action plate stay white/crimson.
            tint.setTransform({ra:((rgb>>16)&255)*100/255,ga:((rgb>>8)&255)*100/255,
                ba:(rgb&255)*100/255,rb:0,gb:0,bb:0,
                aa:current.aa,ab:current.ab});
        } else if(key.__crInputTransform!=undefined) {
            var original:Object=key.__crInputTransform;
            tint.setTransform({ra:original.ra,ga:original.ga,ba:original.ba,
                rb:original.rb,gb:original.gb,bb:original.bb,aa:current.aa,ab:current.ab});
            delete key.__crInputTransform;
        }
    }

    function keyArt(node:MovieClip):Void {
        if(kind.indexOf("messagebox")>=0){layout.hideChoiceGlyphs(node);return;}
        var key:MovieClip=clip(node.ButtonArt)?node.ButtonArt:node.ButtonArt_mc;
        var mapped:Boolean=node.buttonArt instanceof Array;
        if(!clip(key) && !mapped) {
            // Timelines remove glyphs when an action disappears. Re-evaluate
            // an existing plate so it cannot survive as an empty footer box.
            if(clip(node._parent) && clip(node._parent.__OuroborosOrnaments) &&
                clip(node._parent.__OuroborosOrnaments["__OuroborosPrompt"+node._name])) controlPlate(node);
            return;
        }
        if(node.__crButtonOwner!=driver) {
            node.__crButtonOwner=driver;live.buttonNodes.push(node);
        }
        // Keep the native glyph and the game's key/action spacing. The old
        // caption replacement squeezed "Enter" into a narrow icon rectangle
        // and became part of the control's measured bounds on the next tick.
        if(text(node.textField)) {
            node.textField.__crFontCap=14;
            font(node.textField,14);
        }
        if(mapped) {
            for(var i:Number=0;i<node.buttonArt.length;++i) {
                var glyph:MovieClip=node.buttonArt[i];
                if(!clip(glyph)) continue;
                var code:Number=Number(node._keyCodes[i]);
                var face:String=code==276?"A":code==277?"B":code==278?"X":code==279?"Y":"";
                controllerGlyph(glyph,face,node._platform==1 || node._platform==2);
            }
        } else {
            var parts:Array=String(node.XBoxButton).split("_");
            var face:String=String(parts[parts.length-1]).toUpperCase();
            controllerGlyph(key,face,node.CurrentPlatform==1 || node.CurrentPlatform==2);
        }
        layout.footerPrompt(node);
        if(kind.indexOf("dialoguemenu")<0 || String(node._name).toLowerCase()!="exitbutton") controlPlate(node);
    }

    function journalContent(node:MovieClip):Void { layout.journalContent(node); }

    function xpTotals():String {
        if (typeof(host.__OuroborosReadXP)!="function") return "";
        var totals:Object;
        try {totals=host.__OuroborosReadXP();} catch(error:Object) {return "";}
        if (totals==undefined || totals.valid!=true ||
            typeof(totals.current)!="number" || typeof(totals.required)!="number" ||
            !isFinite(totals.current) || !isFinite(totals.required) ||
            totals.current<0 || totals.required<=0 || Math.round(totals.required)<=0) return "";
        // These are actual native totals. Pending level-up XP may legitimately
        // exceed its threshold; only the original animated fill is clamped.
        return String(Math.round(totals.current))+"/"+String(Math.round(totals.required));
    }

    function xpNumber(parent:MovieClip,box:Object,progress:Number,totals:String):Void {
        var label:MovieClip=parent.__OuroborosXPNumber;
        if (!clip(label)) {
            label=parent.createEmptyMovieClip("__OuroborosXPNumber",parent.getNextHighestDepth());
            live.passive(label);
        }
        label._x=box.x;label._y=box.y;label._visible=true;
        var value:String=String(Math.round(clamp(progress,0,100)))+"%";
        if (totals.length>0) value=totals;
        var size:Number=Math.min(14,box.h*.70);
        if (label.__crValue==value && label.__crWidth==box.w && label.__crHeight==box.h) return;
        label.__crValue=value;label.__crWidth=box.w;label.__crHeight=box.h;
        // Crisp vector copies make a one-pixel outline without raster filters.
        var offsets:Array=[[-1,0],[1,0],[0,-1],[0,1],[0,0]];
        for (var i:Number=0;i<offsets.length;++i) {
            var name:String="digit"+i;
            var field:TextField=label[name];
            if (!text(field)) {
                label.createTextField(name,i+1,0,0,box.w+4,size+8);
                field=label[name];field.selectable=false;field.tabEnabled=false;
                live.passive(field);
                field.mouseWheelEnabled=false;field.multiline=false;field.wordWrap=false;
            }
            var ink:Number=i==4?0xF5F5F5:0x120508;
            var face:String=kind.toLowerCase().indexOf("hudmenu")>=0?"Carolingia":"Ouroboros Reference";
            var style:TextFormat=new TextFormat(face,size,ink);
            style.bold=false;style.align="center";style.letterSpacing=0;
            field.setNewTextFormat(style);field.text=value;field.setTextFormat(style);
            var width:Number=Number(field.textWidth);
            if (isFinite(width) && width>box.w-4) {
                style.size=size*(box.w-4)/width;
                field.setNewTextFormat(style);field.setTextFormat(style);
            }
            field.textColor=ink;field._width=box.w+4;
            var height:Number=Number(field.textHeight);
            if (isNaN(height) || height<=0) height=style.size*1.2;
            // TextFields include a two-pixel gutter on each side. Centre the
            // measured text itself, including longer current/required totals.
            field._x=-2+offsets[i][0];field._height=height+4;
            field._y=(box.h-height)*.5-2+offsets[i][1];
        }
    }

    function loadingMeter(model:Object):Void {
        if (model==undefined || !clip(model.meterMovieClip)) return;
        var source:MovieClip=model.meterMovieClip;
        if (clip(source.__crXPOverlay)) return;
        // A sibling of the native bar cannot inherit its animated mask or
        // change its frame count. The existing Components.Meter still owns XP.
        var holder:MovieClip=source._parent.createEmptyMovieClip(
            "__OuroborosXPOverlay"+source._name,source._parent.getNextHighestDepth());
        live.passive(holder);holder._visible=false;
        holder.__crSource=source;holder.__crModel=model;holder.__crCaptionOnly=true;
        source.__crXPOverlay=holder;meters.push(holder);
    }

    function meter(model:Object):Void {
        if (model == undefined || !clip(model.meterMovieClip)) return;
        var source:MovieClip = model.meterMovieClip;
        if (source.__crMeter != undefined) return;
        var b:Object = source.getBounds(source);
        var w:Number = b.xMax-b.xMin;
        var h:Number = b.yMax-b.yMin;
        if (!(w>30 && h>2 && h<90)) return;
        var holder:MovieClip = loadArt(source._parent,"__OuroborosMeter"+source._name,
            "meter",{x:source._x,y:source._y,w:w,h:h,nativeW:320,nativeH:20},false);
        if (!clip(holder)) return;
        holder.__crSource = source;
        holder.__crModel = model;
        holder.__crX = b.xMin;
        holder.__crY = b.yMin;
        holder.__crAlpha = source._alpha;
        source.__crMeter = holder;
        meters.push(holder);
    }

    function updateMeters():Void {
        if(kind.indexOf("loadingmenu")>=0)layout.loadingLevel(clip(host.Menu_mc)?host.Menu_mc:host);
        // One scalar snapshot per update, shared by every meter in this movie.
        var totals:String=meters.length>0?xpTotals():"";
        for (var i:Number=0; i<meters.length; ++i) {
            var h:MovieClip = meters[i];
            var s:MovieClip = h.__crSource;
            if (h.__crCaptionOnly==true) {
                if (!clip(s)) {h._visible=false;continue;}
                var value:Number=Number(h.__crModel.CurrentPercent);
                if (isNaN(value)) {h._visible=false;continue;}
                h._x=s._x;h._y=s._y;h._xscale=s._xscale;h._yscale=s._yscale;
                h._rotation=s._rotation;h._visible=s._visible;h._alpha=s._alpha;
                // Match the unchanged 177px native fill, now inside the frame.
                xpNumber(h,{x:-88.75,y:-15.5,w:177,h:20},value,totals);
                continue;
            }
            if (!clip(s) || !h.__crLoaded) continue;
            var progress:Number = Number(h.__crModel.CurrentPercent);
            if (isNaN(progress)) {
                if (clip(h.__OuroborosXPNumber)) h.__OuroborosXPNumber._visible=false;
                continue;
            }
            h._x = s._x;
            h._y = s._y;
            h._xscale = s._xscale;
            h._yscale = s._yscale;
            h._rotation = s._rotation;
            h._visible = s._visible;
            h._alpha = h.__crAlpha;
            h.art._x = h.__crX;
            h.art._y = h.__crY;
            if(typeof(h.art.__OuroborosFitArtwork)=="function")h.art.__OuroborosFitArtwork(h.__crBox.nativeW,h.__crBox.nativeH);
            if(typeof(h.art.__OuroborosSetMeter)=="function")h.art.__OuroborosSetMeter(clamp(progress,0,100));
            else if(clip(h.art.Fill)) {
                // Legacy artwork also clips a full-size texture. Scaling Fill
                // itself would squash the crystal grain at every XP change.
                var fill:MovieClip=h.art.Fill;fill._xscale=100;
                var mask:MovieClip=h.art.__OuroborosXPClip;
                if(!clip(mask)) {
                    mask=h.art.createEmptyMovieClip("__OuroborosXPClip",h.art.getNextHighestDepth());
                    live.passive(mask);fill.setMask(mask);
                }
                var bounds:Object=fill.getBounds(h.art);
                var edge:Number=bounds.xMin+(bounds.xMax-bounds.xMin)*clamp(progress,0,100)/100;
                mask.clear();mask.beginFill(0xFFFFFF,100);mask.moveTo(bounds.xMin,bounds.yMin);
                mask.lineTo(edge,bounds.yMin);mask.lineTo(edge,bounds.yMax);
                mask.lineTo(bounds.xMin,bounds.yMax);mask.lineTo(bounds.xMin,bounds.yMin);mask.endFill();
            }
            // Place the number beside the fitted art, not inside its scaled
            // Fill clip. Only the existing fill continues to follow percent.
            xpNumber(h,{x:h.__crX,y:h.__crY,w:h.__crBox.w,h:h.__crBox.h},progress,totals);
            // Only hide once the replacement loaded and a real value exists.
            s._alpha = 0;
        }
    }

    function walk(node:MovieClip, depth:Number, cap:Number):Void {
        sounds.register(node);
        if (!clip(node) || node.__crInputGlyph || depth>14 || budget<=0) return;
        if(node.__OuroborosMetalR28==true)surfaceLight.register(node);
        // Exclude the whole subtree: skipping just its root still allowed a
        // nested 'Background' to paint over a native clipping/hit-test mask.
        if(protectedArt(String(node._name).toLowerCase())) return;
        // One replacement owns one native decorative subtree. Styling a
        // SystemDivider and its nested line produced two parallel rails.
        if(node.__crArtOwner==driver && !containsText(node,0)) return;
        if (node.__crWalkTick==ticks) return;
        node.__crWalkTick=ticks;
        quests.discover(node);
        live.presentation(node);
        layout.register(node);
        var labels:Array=[node.textField,node.label,node.TitleText,node.QuestTitleText,node.questTitleText,node.DateText,
            node.LevelNumberLabel,node.HelpTitleText,node.ConfirmTextField,node.MessageText,
            node.messageText,node.ButtonText,node.titleText,node.valueText,node.titleTextField,
            node.labelTextField,node.valueTextField];
        var role:String=String(node._name).toLowerCase();
        if (role=="questtitleendpieces" || role=="questtitleendpieces_mc") {
            questEmblems(node);
            return;
        }
        if(role=="queststab" || role=="statstab" || role=="systemtab") {
            if(text(node.textField)) node.textField.__crOuroborosTab=true;
            if(text(node.label)) node.label.__crOuroborosTab=true;
            engraved.register(node,role=="queststab"?"journal":role=="statstab"?"general_stats":"system");
        }
        if(node.buttons instanceof Array) for(var k:Number=0;k<node.buttons.length;++k)
            if(clip(node.buttons[k])) queueWalk(node.buttons[k],depth+1,cap);
        keyArt(node);
        messagePanel(node);
        for (var f:Number=0;f<labels.length;++f) if (text(labels[f])) font(labels[f],cap);
        if (kind.indexOf("loadingmenu")<0) {
            meter(node.LevelMeter_mc);
            meter(node.LevelUpMeter);
        } else {
            loadingMeter(node.LevelMeter_mc);
        }
        for (var key:String in node) {
            if (--budget<=0) break;
            if (key.indexOf("__cr")==0 || key.indexOf("__Ouroboros")==0) continue;
            var child = node[key];
            // Traverse actual display children, not controller/parent aliases.
            if (child == undefined || child._parent != node) continue;
            if (text(child)) font(child,cap);
            else if (clip(child)) {
                var lower:String = key.toLowerCase();
                journalChrome(child,lower);
                queueWalk(child,depth+1,cap);
            }
        }
        {
            var ornaments:Array=["Background","Background_mc","background","Border","border","SystemDivider","PanelRect",
                "SelectionIndicator","selectionIndicator","selectIndicator","leftArrow","rightArrow","upArrow","downArrow","thumb","track","decorTop","decorBottom","decorTitle","decorNormal","headerDecor","separator","seperator",
                "questTitleEndpieces","QuestTitleEndPieces","questTitleEndpieces_mc"];
            for (var j:Number=0;j<ornaments.length;++j)
                if (clip(node[ornaments[j]])) journalChrome(node[ornaments[j]],String(ornaments[j]).toLowerCase());
            journalContent(node);
        }
    }

    function suppress(field, active:Boolean):Void {
        if (!text(field) && !clip(field)) return;
        // Shared with the native bridge: either side may run first, and both
        // must restore the original alpha rather than saving a hidden zero.
        if (active) {
            if (field.__OuroborosDialogueSavedAlpha==undefined)
                field.__OuroborosDialogueSavedAlpha=field._alpha;
            field._alpha=0;
        } else if (field.__OuroborosDialogueSavedAlpha!=undefined) {
            field._alpha=field.__OuroborosDialogueSavedAlpha;
            delete field.__OuroborosDialogueSavedAlpha;
        }
    }

    function hideDuplicate():Void {
        var subtitles:Boolean=host.__OuroborosDialogueSubtitlesHidden==true;
        var speaker:Boolean=host.__OuroborosDialoguePanelActive==true;
        var nodes:Array = [host.HUDMovieBaseInstance,host.DialogueMenu_mc,host.DialogueMenu,host.Menu_mc,host];
        for (var i:Number=0;i<nodes.length;++i) {
            var n=nodes[i];
            if (n == undefined) continue;
            suppress(n.SubtitleText,subtitles);
            suppress(n.SubtitleTextHolder,subtitles);
            if (clip(n.SubtitleTextHolder)) suppress(n.SubtitleTextHolder.textField,subtitles);
            if (kind.indexOf("dialoguemenu")>=0) suppress(n.SpeakerName,speaker);
        }
    }

    function timing(start:Number, scanned:Boolean):Void {
        if(start<0 || timingReports>=8 || !(ticks<=3 || ticks%30==0)) return;
        timingReports++;
        host.__OuroborosThemeDiagnostic("tick="+ticks+" ms="+(getTimer()-start)+
            " scanned="+scanned+" fields="+live.fields.length+
            " art="+live.artNodes.length+" surfaces="+live.surfaceNodes.length+
            " buttons="+live.buttonNodes.length);
    }

    function suppressScrollArrows():Void {
        // Native timeline state changes cannot bring discovered arrow art back.
        // The small registry also drops controls destroyed by a page rebuild.
        for(var i:Number=retiredScrollArrows.length-1;i>=0;--i){
            var arrow:MovieClip=retiredScrollArrows[i];
            if(!clip(arrow) || !clip(arrow._parent)){retiredScrollArrows.splice(i,1);continue;}
            arrow._visible=false;arrow._alpha=0;arrow.enabled=false;arrow.hitTestDisable=true;
        }
    }

    function tick():Void {
        suppressScrollArrows();
        var started:Number=-1;
        if(typeof(host.__OuroborosThemeDiagnostic)=="function") started=getTimer();
        if (host.__OuroborosMenuKind!=undefined) kind=String(host.__OuroborosMenuKind);
        // Map chrome uses its verified existing owners. Never recursively
        // reskin marker clips, camera controls or an unfamiliar replacement map.
        if(kind.indexOf("mapmenu")>=0) {
            conceptWorld.map();
            ticks++;
            host.__OuroborosThemeReady=62;
            host.__OuroborosThemeLoading=false;
            timing(started,false);
            return;
        }
        var isJournal:Boolean = journal();
        if(isJournal) {
            if(lastQuestFader!=host.QuestJournalFader || lastConfigFader!=host.ConfigPanelFader) {
                lastQuestFader=host.QuestJournalFader;
                lastConfigFader=host.ConfigPanelFader;
                needsScan=true;
            }
            // Fade following is cheap and runs every frame, including frames
            // skipped by the heavier display-list styling pass below.
            journalSkinState(host.QuestJournalFader);
            journalSkinState(host.ConfigPanelFader);
            journalSkinState(host);
        }
        hideDuplicate();
        notifications.tick();
        updateMeters();
        dialogue();
        live.refreshFields();
        live.refreshArt();
        engraved.tick();
        surfaceLight.tick();
        layout.tick();
        conceptSystem.tick();
        conceptWorld.tick();
        intro.tick();
        if(loading!=undefined)loading.tick();
        else if(intro.blocked() && intro.phase!="entering")fog.lifecycle();
        else fog.advance();
        // The native presentation hooks style changes synchronously. A small
        // discovery pass remains for newly-created/custom timeline children.
        // Avoid recursively revisiting an unchanged MCM tree every 3 frames.
        var scan:Boolean=needsScan || ticks<12 || ticks%15==0;
        ticks++;
        if(scanIndex<scanQueue.length) { drainScan();conceptSystem.tick();conceptWorld.tick();timing(started,true);return; }
        if(!scan) { timing(started,false); return; }
        needsScan=false;
        quests.scan();
        engraved.mainMenu();
        intro.hold();
        sounds.mainReady();
        if (isJournal) {
            journalPanel(host.QuestJournalFader,true);
            journalPanel(host.ConfigPanelFader,true);
            journalNativeFrame(host.QuestJournalFader);
            var rootBackdrop:Boolean=!clip(host.QuestJournalFader) && !clip(host.ConfigPanelFader);
            // Wait briefly before falling back to a root-only replacement;
            // vanilla/SkyUI faders may be created just after this controller.
            if (rootBackdrop && ticks>3) journalPanel(host,true);
            if (!rootBackdrop && clip(host.__OuroborosPanel)) host.__OuroborosPanel._visible=false;
        }
        var cap:Number = kind.indexOf("hudmenu")>=0 ? 18 : (isJournal ? 16 : 18);
        if (kind.indexOf("dialoguemenu")>=0) cap=14;
        scanQueue=[];scanIndex=0;scanGeneration++;scanning=true;
        queueWalk(host,0,cap);
        queueWalk(host.QuestJournalFader,0,16);
        queueWalk(host.ConfigPanelFader,0,16);
        drainScan();
        timing(started,true);
    }

    function queueWalk(node:MovieClip,depth:Number,cap:Number):Void {
        if(!clip(node))return;
        if(!scanning) {walk(node,depth,cap);return;}
        if(depth>14 || node.__crScanGeneration59==scanGeneration)return;
        node.__crScanGeneration59=scanGeneration;
        scanQueue.push({node:node,depth:depth,cap:cap});
    }
    function drainScan():Void {
        // Bound discovery work per movie frame. Native presentation callbacks
        // handle changed entries immediately; fallback discovery cannot freeze
        // the UI while traversing a large Journal/MCM display list.
        var count:Number=0;
        while(scanIndex<scanQueue.length && count<12) {
            var item:Object=scanQueue[scanIndex++];
            budget=10000;walk(item.node,item.depth,item.cap);count++;
        }
        if(scanIndex>=scanQueue.length)scanning=false;
    }

    static function main(mc:MovieClip):Void {
        // mtasc supplies the loaded movie's timeline, even inside another SWF.
        var controller:OuroborosTheme = new OuroborosTheme(mc);
        mc.__crController = controller;
    }
}
