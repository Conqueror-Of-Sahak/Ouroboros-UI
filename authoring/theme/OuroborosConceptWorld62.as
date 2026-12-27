// R62 world adapters. Passive atlas chrome surrounds Skyrim's original list,
// quest-family emblems, text fields, focus, scroll and callback owners.
class OuroborosConceptWorld62 {
    var owner:OuroborosTheme;
    var host:MovieClip;
    var journalLayer:MovieClip;
    var dialogueLayer:MovieClip;
    var journalOwner:MovieClip;
    var dialogueOwner:MovieClip;
    var originalTransform:Object;
    var mapAPI:Object;
    var mapMatte79:MovieClip;
    var mapFooter:MovieClip;
    var mapSelection:MovieClip;
    var mapAction:MovieClip;
    var mapBar:MovieClip;
    function OuroborosConceptWorld62(theme:OuroborosTheme) {
        owner=theme;host=theme.host;
        if(theme.journal() || theme.kind.indexOf("dialoguemenu")>=0 || theme.kind.indexOf("mapmenu")>=0)host.__OuroborosConceptWorld62=true;
    }
    function clip(value):Boolean {return OuroborosTheme.clip(value);}
    function visible(node):Boolean {for(var i:Number=0;i<24 && node!=undefined;++i){if(node._visible==false||node._alpha<=0)return false;if(node==host)return true;node=node._parent;}return false;}
    function point(parent:MovieClip,x:Number,y:Number):Object {var u:Number=720/941,scene:String=owner.journal()?"journal":owner.kind.indexOf("mapmenu")>=0?"map":"",p:Object=scene!=""?OuroborosSharedMenuLayout79.point(scene,x,y):{x:(1280-1672*u)/2+x*u,y:y*u};host.localToGlobal(p);parent.globalToLocal(p);return p;}
    function rect(parent:MovieClip,r:Array):Object {var a:Object=point(parent,r[0],r[1]),b:Object=point(parent,r[0]+r[2],r[1]+r[3]);return{x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y};}
    function layer(parent:MovieClip,name:String):MovieClip {
        var under:MovieClip=owner.ornamentLayer(parent);if(!clip(under))return undefined;
        var mc:MovieClip=under[name];if(!clip(mc)){mc=under.createEmptyMovieClip(name,under.getNextHighestDepth());OuroborosConceptArt62.passive(mc);}return mc;
    }
    function hide(node):Void {if(clip(node))node._visible=false;}
    function text(field:TextField,r:Array,px:Number,align:String,wrap:Boolean):Void {
        if(!OuroborosTheme.text(field))return;var b:Object=rect(field._parent,r);
        field._x=b.x;field._y=b.y;field._width=b.w;field._height=b.h;
        field.__crConceptFont62=px*(b.h/r[3]);field.__crConceptAlign62=align;
        field.textAutoSize="none";field.autoSize=false;field.multiline=wrap;field.wordWrap=wrap;
        field.__crConceptFace63=owner.journal()?"Ouroboros System Reference":"Ouroboros Reference";
        var f:TextFormat=new TextFormat();f.font=field.__crConceptFace63;f.size=field.__crConceptFont62;f.bold=false;f.italic=false;f.align=align;f.letterSpacing=0;
        field.setNewTextFormat(f);field.setTextFormat(f);var paper:Boolean=owner.journal()&&r[0]>=255&&r[1]>=140&&r[1]<840;field.textColor=0xE6E1D5;field.__crQuestInk=0xE6E1D5;field.__crOriginalSize=f.size;field.__crStableSize=f.size;
    }
    function move(node:MovieClip,r:Array):Void {
        if(!clip(node))return;var bounds:Object=node.getBounds(node._parent),target:Object=rect(node._parent,r);
        node._x+=target.x-bounds.xMin;node._y+=target.y-bounds.yMin;
    }
    function fixedList(list:MovieClip,r:Array,rowHeight:Number,px:Number):Void {
        if(!clip(list)||typeof(list.GetClipByIndex)!="function")return;
        var viewport:MovieClip=clip(list.border)?list.border:clip(list.Mask_mc)?list.Mask_mc:clip(list.mask)?list.mask:list;
        var b:Object=viewport.getBounds(list._parent),target:Object=rect(list._parent,r);
        list._x+=target.x-b.xMin;list._y+=target.y-b.yMin;
        var local:Object=rect(list,r),rh:Object=rect(list,[r[0],r[1],r[2],rowHeight]);
        var masks:Array=[list.border,list.mask,list.Mask_mc,list.ListMask];
        for(var m:Number=0;m<masks.length;++m)if(clip(masks[m])&&masks[m]!=list){masks[m]._width=local.w;masks[m]._height=local.h;}
        var count:Number=Math.max(1,Math.floor(r[3]/rowHeight));
        if(list.__crConceptRows62!=count){list.__crConceptRows62=count;if(list.maxEntries!=undefined)list.maxEntries=count;if(list.iMaxItemsShown!=undefined)list.iMaxItemsShown=count;list.__crConceptReflow62=true;}
        for(var i:Number=0;i<count;++i){var row:MovieClip=list.GetClipByIndex(i);if(!clip(row))continue;
            row._y=i*rh.h;var field:TextField=row.textField;
            if(OuroborosTheme.text(field)){
                field.__crConceptFont62=px*rh.h/rowHeight;field.__crConceptAlign62="left";field.textAutoSize="none";field.autoSize=false;field.multiline=false;field.wordWrap=false;field._height=rh.h;field._width=local.w-26*rh.h/rowHeight;
                field.__crConceptFace63=owner.journal()?"Ouroboros System Reference":"Ouroboros Reference";
                var fmt:TextFormat=new TextFormat();fmt.font=field.__crConceptFace63;fmt.size=field.__crConceptFont62;fmt.bold=false;fmt.align="left";fmt.letterSpacing=0;field.setNewTextFormat(fmt);field.setTextFormat(fmt);if(owner.journal()){field.textColor=0xE6E1D5;field.__crQuestInk=0xE6E1D5;}field.__crOriginalSize=fmt.size;field.__crStableSize=fmt.size;
            }
            var hit:MovieClip=clip(row.hitArea)?row.hitArea:row.HitRect;if(clip(hit)){hit._width=local.w;hit._height=rh.h;}
        }
        if(list.__crConceptReflow62&&!list.listAnimating&&typeof(list.UpdateList)=="function"){list.__crConceptReflow62=false;list.UpdateList();}
    }
    function attach(parent:MovieClip,key:String,scene:String,r:Array,holes:Array,keep:Array):MovieClip {
        var signature:String=scene+"|"+r.toString()+"|"+holes.toString()+"|"+keep.toString();
        var existing:MovieClip=parent[key];if(clip(existing)&&existing.__referenceSignature63==signature){existing._visible=true;return existing;}
        if(clip(existing))existing.removeMovieClip();
        var art:MovieClip=OuroborosConceptArt62.attach(parent,scene,r,rect(parent,r),holes,keep);if(clip(art)){art._name=key;art.__referenceSignature63=signature;}return art;
    }
    // Registry optical bounds place a complete original at one uniform scale.
    function original(parent:MovieClip,name:String,key:String,r:Array):MovieClip {
        var b:Object=rect(parent,r),signature:String=key+"|"+[b.x,b.y,b.w,b.h].toString();
        var existing:MovieClip=parent[name];
        if(clip(existing)&&existing.__originalSignature82==signature){existing._visible=true;return existing;}
        if(clip(existing))existing.removeMovieClip();
        var art:MovieClip=OuroborosOriginal81.paint(parent,key,[b.x,b.y,b.w,b.h]);
        if(clip(art)){art._name=name;art.__originalSignature82=signature;}return art;
    }
    function divider(parent:MovieClip,name:String,key:String,r:Array):MovieClip {
        var a:Object=OuroborosArtMetadata82.info(key);if(a==undefined)return undefined;
        var h:Number=r[2]*a.optical[3]/a.optical[2];
        return original(parent,name,key,[r[0],r[1]+(r[3]-h)/2,r[2],h]);
    }
    function material(parent:MovieClip,key:String,r:Array):Void {if(clip(parent[key]))return;var art:MovieClip=OuroborosConceptArt62.material(parent,rect(parent,r));if(clip(art))art._name=key;}
    function referenceMaterial(parent:MovieClip,key:String,r:Array,sample:Array):Void {
        if(clip(parent[key])){parent[key]._visible=true;return;}
        var art:MovieClip=OuroborosConceptArt62.referenceMaterial(parent,"06_Journal",sample,rect(parent,r));
        if(clip(art))art._name=key;
    }
    function retire(parent:MovieClip):Void {
        if(!clip(parent))return;var keys:Array=["__OuroborosPanel","__OuroborosEdging","__OuroborosFooter"];
        for(var i:Number=0;i<keys.length;++i)hide(parent[keys[i]]);
        var old:MovieClip=parent.__OuroborosOrnaments;
        if(clip(old))for(var name:String in old){var n:MovieClip=old[name];if(clip(n)&&n._parent==old&&n.__OuroborosConcept62!=true&&name.indexOf("ConceptWorld62")<0&&name.indexOf("ConceptSystem62")<0)hide(n);}
    }
    function hideQuestGlyphs(list:MovieClip):Void {
        if(!clip(list)||typeof(list.GetClipByIndex)!="function")return;
        var count:Number=Number(list.maxEntries);if(!(count>0))count=16;
        for(var i:Number=0;i<Math.min(count,64);++i){var row:MovieClip=list.GetClipByIndex(i);if(!clip(row))continue;
            var names:Array=["icon","Icon","Icon_mc","QuestIcon","questIcon","ObjectiveIcon","objectiveIcon"];
            for(var j:Number=0;j<names.length;++j)hide(row[names[j]]);
        }
    }
    // Fit the existing native prompt owner as one row. Its buttons, glyphs and
    // callbacks remain native; translation alone allowed the bar to protrude.
    function journalPromptFonts(node:MovieClip,depth:Number):Void {
        if(!clip(node)||depth>5)return;
        for(var key:String in node){var child=node[key];
            if(OuroborosTheme.text(child)&&child._parent==node){
                var f:TextFormat=child.getTextFormat(),face:String=String(f.font).toLowerCase();
                if(face.indexOf("symbol")>=0||face.indexOf("icon")>=0||face.indexOf("controller")>=0||face.indexOf("dragon")>=0)continue;
                var unit:Object=rect(child._parent,[0,0,1,1]);
                child.__crConceptFace63="Ouroboros System Reference";child.__crConceptFont62=20*unit.h;child.__crConceptAlign62=f.align;
                f.font=child.__crConceptFace63;f.size=child.__crConceptFont62;f.bold=false;
                child.textAutoSize="none";child.setNewTextFormat(f);child.setTextFormat(f);
            }else if(clip(child)&&child._parent==node)journalPromptFonts(child,depth+1);
        }
    }
    function journalFooter(bottom:MovieClip):Void {
        if(!clip(bottom))return;
        retire(bottom);
        var bounds:Object=bottom.getBounds(bottom),target:Object=rect(bottom._parent,[581,841,520,36]);
        var w:Number=bounds.xMax-bounds.xMin,h:Number=bounds.yMax-bounds.yMin;
        if(!(w>0&&h>0))return;
        var scale:Number=Math.min(target.w/w,target.h/h);
        bottom._xscale=bottom._yscale=scale*100;
        bottom._x=target.x+(target.w-w*scale)/2-bounds.xMin*scale;
        bottom._y=target.y+(target.h-h*scale)/2-bounds.yMin*scale;
        journalPromptFonts(bottom,0);
    }
    function journal():Void {
        if(!owner.journal())return;var fader:MovieClip=host.QuestJournalFader,menu:MovieClip=clip(fader)?fader.Menu_mc:undefined;
        var config:MovieClip=host.ConfigPanelFader==undefined?undefined:host.ConfigPanelFader.configPanel;
        var active:Boolean=clip(menu)&&Number(menu.iCurrentTab)==0&&visible(menu)&&!(clip(config)&&visible(config));
        // The date belongs to the shared menu, outside journalLayer. Keep it
        // visible only on Quests so its retained geometry cannot cross the
        // Stats identity or System save-location heading after a tab change.
        var date:TextField=OuroborosTheme.text(menu.DateText)?menu.DateText:menu.DateTextField;
        if(OuroborosTheme.text(date))date._visible=active;
        if(clip(journalLayer))journalLayer._visible=active;if(!active)return;
        var page:MovieClip=menu.QuestsFader==undefined?undefined:menu.QuestsFader.Page_mc;if(!clip(page))return;
        if(journalOwner!=menu){journalOwner=menu;journalLayer=layer(fader,"ConceptWorld62Journal");}
        if(!clip(journalLayer))return;journalLayer._visible=true;journalLayer._alpha=menu._alpha;
        if(!clip(journalLayer.Outer62))journalLayer.Outer62=OuroborosSharedMenuLayout79.shell(journalLayer,host);
        if(page.__ApprovedQuestLedger80==undefined)page.__ApprovedQuestLedger80=new OuroborosQuestLedger80(this,page);
        page.__ApprovedQuestLedger80.render();
        var title:TextField=journalLayer.__QuestLogTitle79;
        if(!OuroborosTheme.text(title)){journalLayer.createTextField("__QuestLogTitle79",journalLayer.getNextHighestDepth(),0,0,1,1);title=journalLayer.__QuestLogTitle79;title.text="$QUESTS";}
        text(title,[118,117,510,36],32,"left",false);
        divider(journalLayer,"QuestListRule82","nordic-divider",[118,157,510,9]);
        divider(journalLayer,"QuestTitleRule82","nordic-divider",[740,170,428,9]);
        divider(journalLayer,"QuestObjectiveRule82","sculpted-divider",[713,379,427,9]);
        original(journalLayer,"QuestBannerLeft82","banner",OuroborosFrameMount83.banner([645,88,64,160]));
        original(journalLayer,"QuestBannerRight82","banner",OuroborosFrameMount83.banner([1200,88,64,160]));
        var count:TextField=journalLayer.__QuestCount82;if(!OuroborosTheme.text(count)){journalLayer.createTextField("__QuestCount82",journalLayer.getNextHighestDepth(),0,0,1,1);count=journalLayer.__QuestCount82;}count.text=String(page.__ApprovedQuestCount80)+" quests";text(count,[113,814,527,29],20,"center",false);
        var objectiveCaption:TextField=journalLayer.__ObjectivesTitle79;if(!OuroborosTheme.text(objectiveCaption)){journalLayer.createTextField("__ObjectivesTitle79",journalLayer.getNextHighestDepth(),0,0,1,1);objectiveCaption=journalLayer.__ObjectivesTitle79;objectiveCaption.text="$OBJECTIVES";}text(objectiveCaption,[713,338,427,36],32,"left",false);
        var selectedQuest:Object=page.TitleList.selectedEntry;
        // One transparent grayscale illustration belongs to the Journal,
        // independently of which real quest supplies the title/objectives.
        var scenery:MovieClip=original(journalLayer,"__QuestScenery80","journal-detail-main",[713,238,880,567]);
        if(clip(scenery)){scenery._alpha=50;scenery.swapDepths(1);}
        var tracking:TextField=journalLayer.__QuestTracking82;if(!OuroborosTheme.text(tracking)){journalLayer.createTextField("__QuestTracking82",journalLayer.getNextHighestDepth(),0,0,1,1);tracking=journalLayer.__QuestTracking82;}
        tracking.text=selectedQuest.active?"Tracked":"";text(tracking,[755,452,640,34],21,"left",false);tracking.textColor=0x93C3D0;
        if(journalLayer.Outer62.__ready){fader.__OuroborosConceptShell69=true;retire(host);retire(fader);retire(menu);retire(page);hide(menu.JournalBackground);hide(menu.Background);hide(menu.background);hide(menu.background_mc);}
        var list:MovieClip=page.TitleList;
        var titles:Array=[page.questTitleText,page.QuestTitleText];for(var i:Number=0;i<titles.length;++i){
            if(!OuroborosTheme.text(titles[i]))continue;
            var titleSize:Number=Math.max(18,Math.min(32,32*30/Math.max(30,String(titles[i].text).length)));
            text(titles[i],[743,125,428,42],titleSize,"left",true);
        }
        var descriptions:Array=[page.questDescriptionText,page.DescriptionText];for(var j:Number=0;j<descriptions.length;++j)text(descriptions[j],[715,242,560,95],22,"left",true);
        text(page.NoQuestsText,[715,242,560,95],22,"left",true);
        var objectives:MovieClip=clip(page.ObjectiveList)?page.ObjectiveList:page.objectiveList;fixedList(objectives,[719,405,684,174],47,22);
        var objectiveRows:Number=clip(objectives)&&objectives.entryList instanceof Array?Math.max(1,Math.min(3,objectives.entryList.length)):1;
        text(tracking,[755,405+47*objectiveRows,640,34],21,"left",false);tracking.textColor=0x93C3D0;var trackedFormat:TextFormat=tracking.getTextFormat();trackedFormat.italic=true;tracking.setNewTextFormat(trackedFormat);tracking.setTextFormat(trackedFormat);
        // Native quest state remains intact; only decorative row/objective glyphs are hidden.
        hideQuestGlyphs(list);hideQuestGlyphs(objectives);
        // The eleven actual Skyrim family frames remain the source. We only
        // move their shared center; native onQuestHighlight chooses the frame.
        var ends:MovieClip=page.questTitleEndpieces;if(clip(ends))ends._visible=false;
        var header:MovieClip=clip(page.ObjectivesHeader)?page.ObjectivesHeader:page.objectivesHeader;
        if(clip(header)){move(header,[914,456,260,45]);header._alpha=0;}
        var bottom:MovieClip=clip(menu.BottomBar)?menu.BottomBar:menu.BottomBar_mc; journalFooter(bottom);
        text(date,[1287,133,265,58],18,"right",true);
        page.__crConceptWorldReady62=true;
    }
    function dialogue():Void {
        if(owner.kind.indexOf("dialoguemenu")<0)return;
        var menus:Array=[host.DialogueMenu_mc,host.DialogueMenu,host.Menu_mc,host];
        for(var k:Number=0;k<menus.length;++k){var menu:MovieClip=menus[k],holder:MovieClip=clip(menu)?menu.TopicListHolder:undefined;if(!clip(holder)||!clip(holder.List_mc))continue;
            if(dialogueOwner!=holder){dialogueOwner=holder;dialogueLayer=layer(holder,"ConceptWorld62Dialogue");}
            if(!clip(dialogueLayer))return;
            material(dialogueLayer,"ChoicesMaterial70",[1098,592,511,258]);
            attach(dialogueLayer,"Rails62","10_Dialogue",[1075,587,566,270],[],[[[1084,587],[1088,599],[1088,708],[1093,718],[1088,727],[1088,844],[1084,855],[1081,844],[1081,727],[1075,718],[1081,708],[1081,599]],[[1629,587],[1633,599],[1633,708],[1639,718],[1633,727],[1633,844],[1629,855],[1626,844],[1626,727],[1619,718],[1626,708],[1626,599]]]);
            hide(holder.__OuroborosChoices);hide(holder.ListPanel);hide(holder.PanelCopy_mc);hide(holder.ScrollIndicators);
            fixedList(holder.List_mc,[1118,604,485,244],48,24);
            var copy:MovieClip=holder.TextCopy_mc;if(clip(copy))text(copy.textField,[1118,604,485,244],24,"left",true);
            var exit:MovieClip=menu.ExitButton;if(clip(exit)){move(exit,[1485,883,150,34]);text(exit.textField,[1526,883,103,34],23,"left",false);hide(menu.__OuroborosExit);hide(menu.__OuroborosSelectHint);}
            dialogueLayer._visible=visible(holder)&&holder.List_mc._visible!=false;return;
        }
    }
    // Verified SkyUI public map contract: Map/MapMenu.as owns bottomBar,
    // buttonPanel, markerDescriptionHolder.Description, MarkerDescriptionObj,
    // _selectedMarker and ClickSelectedMarker. Unknown map replacements retain
    // their normal display and input; no guessed path is written to.
    function mapController():Object {
        if(mapAPI!=undefined && typeof(mapAPI.ClickSelectedMarker)=="function" && clip(mapAPI.MarkerDescriptionObj))return mapAPI;
        var candidates:Array=[host.MapMenu,host.WorldMap,host];
        for(var key:String in host){var child=host[key];if(typeof(child)=="object" && typeof(child.ClickSelectedMarker)=="function")candidates.push(child);}
        for(var i:Number=0;i<candidates.length;++i){var api:Object=candidates[i];if(api!=undefined && typeof(api.ClickSelectedMarker)=="function" && clip(api.MarkerDescriptionObj)){mapAPI=api;return api;}}
        return undefined;
    }
    function mapField(node:MovieClip,label:String,depth:Number):TextField {
        if(!clip(node)||depth>4)return undefined;
        for(var key:String in node){var child=node[key];if(OuroborosTheme.text(child)){
            if(String(child.text)==label)return child;
        }else if(clip(child)&&child._parent==node && key.indexOf("__")!=0){var found:TextField=mapField(child,label,depth+1);if(found!=undefined)return found;}}
        return undefined;
    }
    function mapCaption(parent:MovieClip,key:String,label:String,r:Array,px:Number):TextField {
        var field:TextField=parent[key];if(!OuroborosTheme.text(field)){parent.createTextField(key,parent.getNextHighestDepth(),0,0,1,1);field=parent[key];field.selectable=false;}
        if(field.text!=label)field.text=label;text(field,r,px,"center",false);return field;
    }
    // Only this existing footer owner is fitted. Native mapMovie, marker clips,
    // terrain camera and picking remain in the original game coordinate space.
    function fitMapControls(node:MovieClip,r:Array):Void {
        if(!clip(node))return;
        if(node.__MapControlBounds79==undefined)node.__MapControlBounds79=node.getBounds(node);
        var b:Object=node.__MapControlBounds79,target:Object=rect(node._parent,r),w:Number=b.xMax-b.xMin,h:Number=b.yMax-b.yMin;
        if(!(w>0&&h>0))return;
        var scale:Number=Math.min(target.w/w,target.h/h);
        node._xscale=node._yscale=100*scale;
        node._x=target.x-b.xMin*scale;node._y=target.y+(target.h-h*scale)/2-b.yMin*scale;
    }
    // Use the movie's actual visible stage, including ultrawide offsets. The
    // native shell performs the identical fit in render pixels.
    function mapAperture79():Object {
        var stage:Object=Stage;var v:Object=stage.visibleRect;
        if(v==undefined || !(v.right>v.left && v.bottom>v.top))v={left:0,top:0,right:1280,bottom:720};
        var f:Object=OuroborosSharedMenuLayout79.fit(v.right-v.left,v.bottom-v.top),c:Array=OuroborosSharedMenuLayout79.Content;
        return {x:v.left+f.x+c[0]*f.scale,y:v.top+f.y+c[1]*f.scale,w:c[2]*f.scale,h:c[3]*f.scale,scale:f.scale,view:v};
    }
    function mapFill79(node:MovieClip,x:Number,y:Number,w:Number,h:Number):Void {
        if(!(w>0&&h>0))return;
        var p:Object={x:x,y:y},q:Object={x:x+w,y:y+h};host.globalToLocal(p);host.globalToLocal(q);
        node.beginFill(0x08090A,100);node.moveTo(p.x,p.y);node.lineTo(q.x,p.y);node.lineTo(q.x,q.y);node.lineTo(p.x,q.y);node.lineTo(p.x,p.y);node.endFill();
    }
    function map():Void {
        if(owner.kind.indexOf("mapmenu")<0)return;
        var api:Object=mapController(),bar:MovieClip=host.bottomBar;
        if(api==undefined||!clip(bar)){host.__OuroborosMapContained79=false;host.__OuroborosMapConceptState62="native bindings unavailable; unchanged";return;}
        host.__OuroborosConceptWorld62=true;
        var a:Object=mapAperture79(),v:Object=a.view;
        if(!clip(mapMatte79)){mapMatte79=host.createEmptyMovieClip("__OuroborosMapMatte79",host.getNextHighestDepth());OuroborosConceptArt62.passive(mapMatte79);}
        var signature:String=[v.left,v.top,v.right,v.bottom,a.x,a.y,a.w,a.h].join(":");
        if(mapMatte79.__geometry79!=signature){
            mapMatte79.clear();
            mapFill79(mapMatte79,v.left,v.top,v.right-v.left,a.y-v.top);
            mapFill79(mapMatte79,v.left,a.y+a.h,v.right-v.left,v.bottom-a.y-a.h);
            mapFill79(mapMatte79,v.left,a.y,a.x-v.left,a.h);
            mapFill79(mapMatte79,a.x+a.w,a.y,v.right-a.x-a.w,a.h);
            mapMatte79.__geometry79=signature;
        }
        // Keep the whole ORIGINAL footer: translated strings, input glyphs,
        // local-map/search buttons, time and callbacks. No concept-map artwork,
        // invented location, copied title, travel button or marker is displayed.
        if(bar.__OuroborosVanillaBounds79==undefined)bar.__OuroborosVanillaBounds79=bar.getBounds(bar);
        var b:Object=bar.__OuroborosVanillaBounds79,bw:Number=b.xMax-b.xMin,bh:Number=b.yMax-b.yMin;
        if(bw>0&&bh>0){
            var p:Object={x:a.x,y:a.y+a.h},q:Object={x:a.x+a.w,y:a.y+a.h-64*a.scale};
            bar._parent.globalToLocal(p);bar._parent.globalToLocal(q);
            var u:Number=Math.min((q.x-p.x)/bw,(p.y-q.y)/bh);
            bar._xscale=bar._yscale=100*u;bar._x=p.x+((q.x-p.x)-bw*u)/2-b.xMin*u;bar._y=p.y-b.yMax*u;
        }
        // The renderer still owns terrain, world/local-map targets, marker
        // coordinates and camera motion. Clear only a hidden hover selection;
        // native input filtering prevents clicks on the surrounding matte.
        var cursor:Object={x:host._xmouse,y:host._ymouse};host.localToGlobal(cursor);
        if((cursor.x<a.x||cursor.x>=a.x+a.w||cursor.y<a.y||cursor.y>=a.y+a.h)&&typeof(api.SetSelectedMarker)=="function")api.SetSelectedMarker(-1);
        host.__OuroborosMapConceptState62="vanilla map inside shared aperture; original footer and callbacks retained";
        host.__OuroborosMapContained79=true;
    }
    function tick():Void {journal();dialogue();}
    function active():Boolean {return clip(journalLayer)&&journalLayer._visible || clip(dialogueLayer)&&dialogueLayer._visible;}
}
