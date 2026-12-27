// R62 measured native Stats, System, MCM and confirmation presentation.
// This class changes display geometry only. Skyrim/SkyUI still own entry data,
// selected indices, scroll offsets, callbacks, option controls and save actions.
class OuroborosConceptSystem62 {
    var S:Number=720/941;
    var owner:OuroborosTheme;
    var host:MovieClip;
    var mainFit:OuroborosMainLayout61;
    var mode:String;
    var currentPage:MovieClip;
    var plates:Array;
    var modalPlate:MovieClip;
    var adaptivePlate:MovieClip;
    function OuroborosConceptSystem62(theme:OuroborosTheme){owner=theme;host=theme.host;host.__OuroborosConceptSystem62=true;mainFit=new OuroborosMainLayout61(theme);mode="";plates=[];}
    function R(a:Array):Object {if(mode=="stats"||mode=="system"||mode=="mcm")return OuroborosSharedMenuLayout79.rect(mode,a);return{x:a[0]*S,y:a[1]*S,w:a[2]*S,h:a[3]*S};}
    function visible(node):Boolean{return owner.layout.visible(node);}
    function active():Boolean{return mode!="";}
    function scene():String{return mode=="stats"?"07_General_Stats":mode=="system"?"08_System_Load":mode=="mcm"?"09_Mod_Configuration":mode=="message"?"12_Confirmation":"";}
    function navRect():Array{return OuroborosSharedMenuLayout79.Navigation;}
    function rectangle(a:Array,parent:MovieClip):Object {
        var b:Object=R(a),p:Object={x:b.x,y:b.y},z:Object={x:b.x+b.w,y:b.y+b.h};
        host.localToGlobal(p);parent.globalToLocal(p);host.localToGlobal(z);parent.globalToLocal(z);
        return{x:p.x,y:p.y,w:z.x-p.x,h:z.y-p.y};
    }
    function move(node:MovieClip,a:Array):Void {if(OuroborosTheme.clip(node)){var r:Object=R(a);mainFit.move(node,r.x,r.y,1);}}
    function field(f:TextField,a:Array,size:Number,align:String):Void {
        if(!OuroborosTheme.text(f))return;var b:Object=rectangle(a,f._parent);
        f.__crConceptFace63="Ouroboros System Reference";f.__crPoetry60=true;f.__crStableSize=size*S;f.autoSize="none";f.textAutoSize="none";f.selectable=false;
        f._x=b.x;f._y=b.y;f._width=b.w;f._height=b.h;
        var p:Object={x:0,y:0},q:Object={x:0,y:1};f._parent.localToGlobal(p);f._parent.localToGlobal(q);host.globalToLocal(p);host.globalToLocal(q);
        var sy:Number=Math.sqrt((q.x-p.x)*(q.x-p.x)+(q.y-p.y)*(q.y-p.y));if(!(sy>0))sy=1;
        var fmt:TextFormat=new TextFormat("Ouroboros System Reference",size*S/sy,0xEEE5D6);fmt.align=align==undefined?"left":align;fmt.bold=false;f.__crConceptFont62=fmt.size;f.__crConceptAlign62=fmt.align;
        f.setNewTextFormat(fmt);f.setTextFormat(fmt);
    }
    // R69: translated category labels fit their existing native hit rows.
    // No horizontal-scroll control is introduced for fixed menu actions.
    function fitLine(f:TextField,minSize:Number):Void {
        if(!OuroborosTheme.text(f))return;f.hscroll=0;f.wordWrap=false;f.multiline=false;
        var fmt:TextFormat=f.getTextFormat(),available:Number=Math.max(1,f._width-6);
        if(f.textWidth>available){fmt.size=Math.max(minSize*S,Number(fmt.size)*available/f.textWidth);f.__crConceptFont62=fmt.size;f.__crStableSize=fmt.size;f.setTextFormat(fmt);f.setNewTextFormat(fmt);}
    }
    function first(parent:Object,names:Array){if(parent==undefined)return undefined;for(var i:Number=0;i<names.length;++i)if(parent[names[i]]!=undefined)return parent[names[i]];return undefined;}
    function fieldOf(node):TextField {if(OuroborosTheme.text(node))return node;return first(node,["textField","label","LabelText","labelText","titleText","TitleText","TextField","labelTextField"]);}
    function isList(node):Boolean{return OuroborosTheme.clip(node)&&(typeof(node.GetClipByIndex)=="function"||node.entryList instanceof Array||node.EntriesA instanceof Array);}
    function listOf(node:MovieClip):MovieClip {
        if(isList(node))return node;
        var names:Array=["List_mc","List","list","MainList","MainList_mc","OptionsList","optionsList","list_mc"];
        for(var i:Number=0;i<names.length;++i)if(isList(node[names[i]]))return node[names[i]];
        return node;
    }
    function layer(parent:MovieClip,name:String):MovieClip {
        var result:MovieClip=parent[name];if(OuroborosTheme.clip(result))return result;
        var base:MovieClip=owner.ornamentLayer(parent);if(!OuroborosTheme.clip(base))return undefined;
        result=base.createEmptyMovieClip(name,base.getNextHighestDepth());parent[name]=result;OuroborosConceptArt62.passive(result);
        result.__OuroborosConcept62=true;mainFit.move(result,0,0,1);return result;
    }
    function shell(parent:MovieClip,type:String):MovieClip {
        var key:String="__ConceptSystem62_"+type,h:MovieClip=parent[key];
        if(OuroborosTheme.clip(h)){h._visible=true;return h;}
        h=layer(parent,key);if(!OuroborosTheme.clip(h))return undefined;
        // Keep the shared rim independent of each contained live body.
        h.__chrome=OuroborosSharedMenuLayout79.shell(h,host);h.__kind=type;
        plates.push(h);return h;
    }

    function sourceCaption(row:MovieClip,label:TextField,source:String,crop:Array,expected:String):Void {
        if(!OuroborosTheme.text(label))return;
        var match:Boolean=source=="01_Main_Menu_Load"&&String(label.text).toLowerCase()==expected.toLowerCase();
        var cap:MovieClip=row.__ConceptCaption63;
        if(match&&!OuroborosTheme.clip(cap))cap=row.__ConceptCaption63=OuroborosConceptArt62.attach(row,source,crop,rectangle(crop,row),[],[]);
        if(OuroborosTheme.clip(cap))cap._visible=match;
        label._alpha=match?0:100;
    }
    function scrollbar(list:MovieClip):Void {
        if(!OuroborosTheme.clip(list))return;
        var h:MovieClip=layer(host,"__ConceptSystemScroll63");if(!OuroborosTheme.clip(h))return;
        h.__OuroborosConcept62=true;
        var entries:Array=list.entryList;if(!(entries instanceof Array))entries=list.EntriesA;
        var count:Number=entries instanceof Array?entries.length:0,cap:Number=Number(list.maxEntries),offset:Number=list.scrollPosition;
        if(!(cap>0))cap=Number(list.iMaxItemsShown);if(!(cap>0))cap=12;
        if(isNaN(offset))offset=Number(list.scrollIndex);if(isNaN(offset))offset=0;
        h._visible=mode=="system"&&visible(list)&&count>cap;
        if(!h._visible)return;
        var extent:Number=OuroborosSystemLayout82.SaveList[3],height:Number=Math.min(extent,Math.max(24,extent*Math.min(1,cap/count)));
        var ratio:Number=Math.max(0,Math.min(1,offset/(count-cap))),top:Number=OuroborosSystemLayout82.SaveList[1]+ratio*(extent-height);
        var track:MovieClip=h.__track79;if(!OuroborosTheme.clip(track)){
            track=h.__track79=h.createEmptyMovieClip("Track79",1);OuroborosConceptArt62.passive(track);
            var trackRect:Object=R([994,OuroborosSystemLayout82.SaveList[1],2,extent]);OuroborosNordicFrame71.box(track,trackRect.x,trackRect.y,trackRect.w,trackRect.h,0x455052);
        }
        var thumb:MovieClip=h.__thumb;if(!OuroborosTheme.clip(thumb)){
            thumb=h.__thumb=h.createEmptyMovieClip("Thumb79",2);OuroborosConceptArt62.passive(thumb);
        }
        if(thumb.__height79!=height){
            thumb.__height79=height;thumb.clear();thumb.lineStyle(S,0xB2B9BA,100);
            OuroborosNordicFrame71.box(thumb,0,0,6*S,height*S,0x667074);
            thumb.lineStyle(S,0x363B3D,100);thumb.moveTo(2*S,2*S);thumb.lineTo(2*S,(height-2)*S);
        }
        var thumbRect:Object=R([992,top,6,height]);thumb._x=thumbRect.x;thumb._y=thumbRect.y;
        // The passive chrome follows native list metrics. All wheel, hit,
        // selection and gamepad ownership remains on the existing game list.
    }
    function hideOld(parent:MovieClip):Void {
        if(!OuroborosTheme.clip(parent))return;
        var names:Array=["__OuroborosPanel","__OuroborosEdging","__OuroborosFooter","__OuroborosStatsCategories","__OuroborosMessage","__OuroborosNativeFrame"];
        for(var i:Number=0;i<names.length;++i)if(OuroborosTheme.clip(parent[names[i]]))parent[names[i]]._visible=false;
        if(OuroborosTheme.clip(parent.__OuroborosOrnaments))for(var key:String in parent.__OuroborosOrnaments){
            var child=parent.__OuroborosOrnaments[key];if(OuroborosTheme.clip(child)&&child._parent==parent.__OuroborosOrnaments&&child.__OuroborosConcept62!=true&&String(key).indexOf("__Concept")!=0)child._visible=false;
        }
        var back:Array=[parent.Background_mc,parent.Background,parent.background,parent.background_mc];
        for(var j:Number=0;j<back.length;++j)if(OuroborosTheme.clip(back[j])&&!owner.containsText(back[j],0)&&typeof(back[j].onPress)!="function")back[j]._alpha=0;
    }
    function rows(list:MovieClip):Array {
        var all:Array=[];if(!OuroborosTheme.clip(list))return all;
        var count:Number=Number(list.maxEntries);if(!(count>0))count=Number(list.iMaxItemsShown);if(!(count>0))count=32;count=Math.min(64,count);
        for(var i:Number=0;i<count;++i){var row; if(typeof(list.GetClipByIndex)=="function")row=list.GetClipByIndex(i);else row=list["Entry"+i];if(OuroborosTheme.clip(row)&&row._parent!=undefined)all.push(row);}
        if(all.length==0)for(var key:String in list){var n=list[key];if(OuroborosTheme.clip(n)&&n._parent==list&&OuroborosTheme.text(fieldOf(n))&&String(key).indexOf("__")!=0)all.push(n);}
        all.sort(function(a,b){return a._y-b._y;});return all;
    }
    function configureList(list:MovieClip,r:Array,step:Number):Void {
        if(!OuroborosTheme.clip(list))return;
        var old:Object=list.__ConceptList62;
        var stamp:String=r.toString()+":"+step;if(old!=undefined&&old.stamp==stamp)return;
        // Limit the native viewport through its existing public list metrics;
        // the engine's selectedIndex and entryList are never copied or reset.
        var cap:Number=Math.max(1,Math.floor(r[3]/step));
        var width:Number=r[2]*S,height:Number=r[3]*S;
        var border:MovieClip=first(list,["border","Border_mc","ListMask","Mask_mc","mask_mc","mask"]);
        if(OuroborosTheme.clip(border)){
            if(list.__ConceptNativeBounds62==undefined)list.__ConceptNativeBounds62=border.getBounds(list);
            border._width=width;border._height=height;
            if(String(border._name).toLowerCase().indexOf("mask")<0)border._alpha=0;
        }
        if(typeof(list.listHeight)=="number")list.listHeight=height;
        if(typeof(list.listWidth)=="number")list.listWidth=width;
        if(typeof(list.entryHeight)=="number")list.entryHeight=step*S;
        if(typeof(list.rowHeight)=="number")list.rowHeight=step*S;
        if(typeof(list.maxEntries)=="number"&&list.maxEntries!=cap)list.maxEntries=cap;
        move(list,r);list.__ConceptList62={stamp:stamp,rect:r,step:step};
        if(typeof(list.UpdateList)=="function")list.UpdateList();
    }
    function selected(list:MovieClip,row:MovieClip,index:Number):Boolean {
        var dataIndex:Number=row.itemIndex;if(isNaN(dataIndex))dataIndex=row.index;
        if(isNaN(dataIndex))dataIndex=index+Number(list.scrollPosition==undefined?0:list.scrollPosition);
        return row.selected==true||row.isSelected==true||dataIndex==Number(list.selectedIndex);
    }
    function selection(row:MovieClip,list:MovieClip,index:Number,r:Array,type:String):Void {
        var h:MovieClip=row.__ConceptSelection62;
        if(!OuroborosTheme.clip(h)){
            if(row.getInstanceAtDepth(-16384)!=undefined)return;
            h=row.createEmptyMovieClip("__ConceptSelection62",-16384);OuroborosConceptArt62.passive(h);h.__OuroborosConcept62=true;
            var source:String=type=="stats"?"07_General_Stats":type=="mcm"?"09_Mod_Configuration":"08_System_Load";
            var crop:Array=type=="stats"?[164,195,293,62]:type=="mcm"?[177,230,282,57]:type=="save"?[540,207,902,54]:[163,332,323,68];
            var hole:Array=type=="stats"?[195,207,253,38]:type=="mcm"?[229,239,219,36]:type=="save"?[560,214,869,35]:[197,344,270,41];
            // A row's hit height is not the silverwork's artwork height.
            // Keep the measured crop at its original uniform scale so the
            // 54px save bevel is not shrunk to the 41.5px text-row height.
            var dx:Number=type=="stats"?-2:type=="system"?-9:type=="save"?-2:0;
            var dy:Number=type=="stats"?-4:type=="system"?-5:type=="save"?-6:0;
            var blue:Boolean=type=="system"||type=="save";
            if(blue){h.lineStyle();h.beginGradientFill("linear",[0x21475A,0x3C7182,0x294D60,0x294D60],[53.33,66.67,40,0],[0,85,170,255],{matrixType:"box",x:0,y:0,w:r[2]*S,h:r[3]*S,r:0});}
            else {h.lineStyle(.7*S,0x8B9696,40);h.beginFill(0x294653,35);}
            h.moveTo(0,0);h.lineTo(r[2]*S,0);h.lineTo(r[2]*S,r[3]*S);h.lineTo(0,r[3]*S);h.lineTo(0,0);h.endFill();
            if(blue){h.lineStyle(2*S,0x73CFE5,100);h.moveTo(S,0);h.lineTo(S,r[3]*S);}
        }
        h._visible=selected(list,row,index);
        var old:Array=[row.SelectionIndicator,row.SelectionIndicator_mc,row.selectionIndicator,row.Highlight,row.highlight,row.selection];
        for(var i:Number=0;i<old.length;++i)if(OuroborosTheme.clip(old[i])&&!owner.containsText(old[i],0))old[i]._alpha=0;
    }
    function rowHit(row:MovieClip,w:Number,h:Number):Void {
        var hit:MovieClip=row.__ConceptHit62;
        if(!OuroborosTheme.clip(hit)){hit=row.createEmptyMovieClip("__ConceptHit62",row.getNextHighestDepth());OuroborosConceptArt62.passive(hit);hit._visible=false;row.hitArea=hit;}
        if(hit.__w==w&&hit.__h==h)return;hit.__w=w;hit.__h=h;
        hit.clear();hit.beginFill(0,0);hit.moveTo(0,0);hit.lineTo(w,0);hit.lineTo(w,h);hit.lineTo(0,h);hit.lineTo(0,0);hit.endFill();
    }
    function layoutList(list:MovieClip,r:Array,step:Number,size:Number,type:String):Void {
        if(!OuroborosTheme.clip(list))return;list=listOf(list);configureList(list,r,step);
        var all:Array=rows(list);
        for(var i:Number=0;i<all.length;++i){
            var row:MovieClip=all[i],y:Number=r[1]+i*step;var ys:Array=[270,329,386,442,498,553,608,661];
            if(type=="stat"&&i<8)y=ys[i];
            move(row,[r[0],y,0,0]);
            var label:TextField=fieldOf(row),value:TextField=first(row,["valueText","ValueText","valueField","valueTextField","Value_tf","statValue","StatValue"]);
            var labelSize:Number=size;
            field(label,[r[0]+(type=="stat"?6:type=="system"?16:32),y+(type=="system"?6:3),r[2]-(type=="stat"?260:type=="system"?32:52),step-(type=="system"?12:6)],labelSize,"left");
            if(OuroborosTheme.text(label)){label.wordWrap=false;label.multiline=false;}
            if(type=="system"){fitLine(label,18);if(OuroborosTheme.text(label))label._alpha=100;if(OuroborosTheme.clip(row.__ConceptCaption63))row.__ConceptCaption63._visible=false;}else if(type=="save")mainFit.scrollLine(label,selected(list,row,i));
            if(OuroborosTheme.text(value))field(value,[r[0]+r[2]-242,y+3,232,step-6],size+2,"right");
            if(type=="save"){
                var record:Object=saveRecord82(list,row);
                // Native labels and save numbers stay in their existing fields.
                // Extended metadata and thumbnail URLs are used only if the
                // actual entry supplies them; there is no example-data fallback.
                var number:TextField=row.SaveNumber;
                var body:Array=OuroborosSystemLayout82.SaveBody,left:Number=r[0]+body[0],width:Number=body[2];
                if(OuroborosTheme.text(number)){number._alpha=100;field(number,[left,y+body[1],48,30],24,"left");left+=53;width-=53;}
                field(label,[left,y+body[1],width,31],24,"left");
                if(OuroborosTheme.text(label)){label.multiline=false;label.wordWrap=false;mainFit.scrollLine(label,selected(list,row,i));}
                if(!OuroborosTheme.text(row.__Meta80))row.createTextField("__Meta80",row.getNextHighestDepth(),0,0,1,1);
                var meta:String="";
                if(record!=undefined){
                    if(record.playerName!=undefined)meta=String(record.playerName);
                    if(record.raceName!=undefined)meta+=(meta!=""?" · ":"")+String(record.raceName);
                    if(record.level!=undefined)meta+=(meta!=""?" · ":"")+"Level "+record.level;
                    if(record.playTime!=undefined)meta+=(meta!=""?"\n":"")+String(record.playTime);
                }
                row.__Meta80.text=meta;field(row.__Meta80,[r[0]+body[0],y+body[1]+30,body[2],54],20,"left");row.__Meta80.multiline=true;
                var capture:Array=OuroborosSystemLayout82.SaveThumbnail;
                saveThumbnail82(row,record,[r[0]+capture[0],y+capture[1],capture[2],capture[3]]);
            }
            if(type=="save"||type=="system"){
                var rule:MovieClip=row.__Rule82;
                if(!OuroborosTheme.clip(rule)){rule=row.__Rule82=row.createEmptyMovieClip("__Rule82",row.getNextHighestDepth());OuroborosConceptArt62.passive(rule);}
                rule.clear();var ruleRect:Object=rectangle([r[0],y+step-1,r[2],1],rule);rule.lineStyle(S,0xB4AD96,60);rule.moveTo(ruleRect.x,ruleRect.y);rule.lineTo(ruleRect.x+ruleRect.w,ruleRect.y);
            }
            rowHit(row,r[2]*S,step*S);
            if(type!="stat")selection(row,list,i,[r[0],y,r[2],step],type);
            if(type=="stat"&&i<8){if(label.text=="Gold Found")label.text="Septims Found";else if(label.text=="Most Gold Carried")label.text="Most Septims Carried";var names:Array=["Locations Discovered","Dungeons Cleared","Days Passed","Hours Slept","Gold Found","Most Gold Carried","Books Read","Skill Increases"];
                sourceCaption(row,label,"07_General_Stats",[541,ys[i]+8,788,40],names[i]);}
            else if(type=="stats"&&i<6){var cats:Array=["General","Quest","Combat","Magic","Crafting","Crime"],cy:Array=[205,272,337,404,472,539];
                if(i!=0||selected(list,row,i))sourceCaption(row,label,"07_General_Stats",[198,cy[i],247,42],cats[i]);
                else{label._alpha=100;if(OuroborosTheme.clip(row.__ConceptCaption63))row.__ConceptCaption63._visible=false;}}


            hideOld(row);
        }
    }
    function saveRecord82(list:MovieClip,row:MovieClip):Object {
        var record:Object=row.entry;if(record==undefined)record=row.data;
        var index:Number=Number(row.itemIndex);
        if(record==undefined&&list.entryList instanceof Array&&!isNaN(index))record=list.entryList[index];
        return record;
    }
    function saveThumbnail82(row:MovieClip,record:Object,r:Array):Void {
        var url:String="";
        if(record!=undefined&&typeof(record.ouroborosThumbnail)=="string")url=String(record.ouroborosThumbnail);
        var thumb:MovieClip=row.__SaveThumbnail82;
        if(row.__SaveThumbnailURL82!=url){
            row.__SaveThumbnailURL82=url;
            // Remove the old capture before a recycled row can show a new save.
            if(OuroborosTheme.clip(thumb))thumb.removeMovieClip();
            row.__SaveThumbnail82=undefined;
            if(url=="")return;
            thumb=row.__SaveThumbnail82=row.createEmptyMovieClip("__SaveThumbnail82",row.getNextHighestDepth());
            OuroborosConceptArt62.passive(thumb);thumb._visible=false;
            var self:OuroborosConceptSystem62=this,loader:MovieClipLoader=new MovieClipLoader(),listener:Object={};
            listener.onLoadInit=function(target:MovieClip):Void {
                if(row.__SaveThumbnailURL82!=url||row.__SaveThumbnail82!=target){target._visible=false;return;}
                target.__NativeImageBounds82=target.getBounds(target);target._visible=true;
                self.mainFit.contain(target,self.R(r),target.__NativeImageBounds82,.5,.5);
            };
            listener.onLoadError=function(target:MovieClip):Void {target._visible=false;};
            row.__SaveThumbnailLoader82=loader;row.__SaveThumbnailListener82=listener;
            loader.addListener(listener);loader.loadClip(url,thumb);
        }
        if(OuroborosTheme.clip(thumb)&&thumb.__NativeImageBounds82!=undefined)mainFit.contain(thumb,R(r),thumb.__NativeImageBounds82,.5,.5);
    }
    function saveDetails82(save:MovieClip):Void {
        var info:MovieClip=save.PlayerInfoText;
        if(!OuroborosTheme.clip(info))return;
        field(info.textField,OuroborosSystemLayout82.SaveName,32,"left");
        var race:TextField=info.RaceText,level:TextField=info.LevelValueText,levelLabel:TextField=info.LabelLEVEL;
        if(OuroborosTheme.text(race)||OuroborosTheme.text(level)){
            if(!OuroborosTheme.text(info.__RaceLevel82))info.createTextField("__RaceLevel82",info.getNextHighestDepth(),0,0,1,1);
            var copy:String=OuroborosTheme.text(race)?String(race.text):"";
            if(OuroborosTheme.text(level)&&String(level.text)!="")copy+=(copy!=""?" · ":"")+(OuroborosTheme.text(levelLabel)?String(levelLabel.text)+" ":"")+String(level.text);
            info.__RaceLevel82.text=copy;field(info.__RaceLevel82,OuroborosSystemLayout82.SaveRace,24,"left");
            if(OuroborosTheme.text(race))race._alpha=0;if(OuroborosTheme.text(level))level._alpha=0;if(OuroborosTheme.text(levelLabel))levelLabel._alpha=0;
            if(OuroborosTheme.text(info.LabelRACE))info.LabelRACE._alpha=0;
        }
        var labels:Array=["LabelPLAYTIME","LabelLOCATION","LabelDATE"],values:Array=["PlayTimeText","LocationText","DateText"];
        var rules:MovieClip=info.__DetailRules82;
        if(!OuroborosTheme.clip(rules)){rules=info.__DetailRules82=info.createEmptyMovieClip("__DetailRules82",info.getNextHighestDepth());OuroborosConceptArt62.passive(rules);}rules.clear();
        for(var i:Number=0;i<3;++i){
            var r:Array=OuroborosSystemLayout82.SaveFactRows[i],label:TextField=info[labels[i]],value:TextField=info[values[i]];
            if(OuroborosTheme.text(label)){label._alpha=100;field(label,[r[0],r[1],155,r[3]],23,"left");}
            if(OuroborosTheme.text(value)){value._alpha=100;field(value,[r[0]+165,r[1],r[2]-165,r[3]],23,"right");}
            var b:Object=rectangle([r[0],r[1]+r[3]-1,r[2],1],rules);rules.lineStyle(S,0xB4AD96,60);rules.moveTo(b.x,b.y);rules.lineTo(b.x+b.w,b.y);
        }
        if(OuroborosTheme.text(info.LocationText)){
            if(!OuroborosTheme.text(info.__LocationHeading82))info.createTextField("__LocationHeading82",info.getNextHighestDepth(),0,0,1,1);
            info.__LocationHeading82.text=info.LocationText.text;field(info.__LocationHeading82,OuroborosSystemLayout82.SaveLocationHeading,32,"left");
        }
        if(OuroborosTheme.clip(info.PlayerNameRule_mc))info.PlayerNameRule_mc._visible=false;
    }
    function heading(parent:MovieClip,known:Array,rect:Array,size:Number):Void {
        var node=first(parent,known);if(OuroborosTheme.text(node))field(node,rect,size,"center");
        else if(OuroborosTheme.clip(node))field(fieldOf(node),rect,size,"center");
    }
    function captionHeading(parent:MovieClip,names:Array,crop:Array,source:String,expected:String):Void {
        var node=first(parent,names),f:TextField=OuroborosTheme.text(node)?node:OuroborosMainLayout61.textIn(node,0);
        if(OuroborosTheme.text(f))sourceCaption(f._parent,f,source,crop,expected);
    }
    function stats(page:MovieClip):Void {
        statsOption79(page,true);
        if(page.__ApprovedLedger80==undefined)page.__ApprovedLedger80=new OuroborosLedger80(this,page);
        page.__ApprovedLedger80.render();
    }
    // A real System option opens the existing StatsPage through Skyrim's tab callback.
    // Destination enum values and the engine-owned stats/category records stay unchanged.
    function statsOption79(page:MovieClip,back:Boolean):Void {
        if(page.__Sidebar80==undefined)page.__Sidebar80=new OuroborosSystemSidebar80(this,page,back);
        page.__Sidebar80.render();
    }
    function system(page:MovieClip):Void {
        statsOption79(page,false);
        var save:MovieClip=first(page,["SaveLoadPanel","SaveLoadListHolder","SaveLoadPanel_mc","SaveLoadList"]);
        var hasSaves:Boolean=OuroborosTheme.clip(save)&&visible(save);
        if(hasSaves){
            var list:MovieClip=listOf(first(save,["SaveLoadList_mc","List_mc","List","MainList","list","MainListHolder"]));if(!OuroborosTheme.clip(list))list=listOf(save);
            layoutList(list,OuroborosSystemLayout82.SaveList,OuroborosSystemLayout82.SaveRowHeight,24,"save");hideOld(save);scrollbar(list);
            var headingOwner=first(save,["TitleText","ListHeading_mc","Heading","titleText"]),title:TextField=OuroborosTheme.text(headingOwner)?headingOwner:fieldOf(headingOwner);
            if(OuroborosTheme.text(title)){title._alpha=100;field(title,OuroborosSystemLayout82.PrimaryHeading,32,"left");}
            var shot:MovieClip=save.ScreenshotHolder;
            if(OuroborosTheme.clip(shot)){
                var bounds:Object=shot.getBounds(shot);if(bounds.xMax>bounds.xMin&&bounds.yMax>bounds.yMin)shot.__Bounds80=bounds;
                if(shot.__Bounds80!=undefined)mainFit.contain(shot,R(OuroborosSystemLayout82.SaveShot),shot.__Bounds80,.5,.5);
            }
            saveDetails82(save);
            var count=first(save,["CountText","SaveCountText","NumSavesText"]);if(count!=undefined)count._visible=false;
        }
        var settings:MovieClip=first(page,["SettingsPanel","SystemSettingsPage","SettingsPanel_mc","OptionsListsPanel"]);
        if(OuroborosTheme.clip(settings)&&visible(settings))fitControlOwner(settings,[478,235,1080,570]);
        var mapping:MovieClip=first(page,["InputMappingPanel","ControlsPanel"]);if(OuroborosTheme.clip(mapping)&&visible(mapping))fitControlOwner(mapping,[478,235,1080,570]);
        var pageHeading=first(page,["PageTitle","TitleText","HeaderText","titleText"]);
        if(pageHeading!=undefined){pageHeading._visible=!hasSaves;var pageText:TextField=OuroborosTheme.text(pageHeading)?pageHeading:fieldOf(pageHeading);if(OuroborosTheme.text(pageText))field(pageText,OuroborosSystemLayout82.PrimaryHeading,32,"left");}
        hideOld(page);
    }
    function fitControlOwner(node:MovieClip,r:Array):Void {
        if(!OuroborosTheme.clip(node))return;
        // Reposition one existing options owner as a unit. Scale is uniform:
        // slider thumbs, toggles, label widths and hit tests remain coherent.
        if(node.__ConceptBounds62==undefined)node.__ConceptBounds62=node.getBounds(node);
        mainFit.contain(node,R(r),node.__ConceptBounds62,0,0);hideOld(node);
    }
    function mcm(panel:MovieClip):Void {
        var mods:MovieClip=first(panel,["modListPanel","ModListPanel","modListFader"]);
        if(OuroborosTheme.clip(mods)){
            var ml:MovieClip=first(mods,["list","List_mc","modList","MainList"]);if(!OuroborosTheme.clip(ml)&&OuroborosTheme.clip(mods.modListFader))ml=first(mods.modListFader,["list","List_mc","MainList"]);
            if(isList(ml))layoutList(ml,[177,230,282,570],57,26,"mcm");else fitControlOwner(mods,[177,230,282,570]);hideOld(mods);
        }
        var content:MovieClip=panel.contentHolder,options:MovieClip=first(content,["optionsPanel","OptionsPanel","optionsList"]);
        if(!OuroborosTheme.clip(options))options=panel.optionsPanel;
        if(OuroborosTheme.clip(options))fitControlOwner(options,[548,297,858,485]);
        heading(panel.titlebar,["textField","titleText","TitleText"],[540,130,908,34],23);
        heading(content.infoPanel,["textField","titleText","TitleText","title"],[548,210,858,35],26);
        hideOld(panel);hideOld(panel.titlebar);hideOld(content);hideOld(content.infoPanel);
    }
    function footer(menu:MovieClip,type:String):Void {
        var footer:MovieClip=first(menu,["BottomBar","BottomBar_mc","bottomBar","ButtonBar"]);if(!OuroborosTheme.clip(footer))return;
        // Preserve every real native prompt as one uniformly fitted owner.
        // The preview's Select-only box supplies the shared center and height,
        // not a narrow replacement that would shrink or discard native actions.
        var target:Array=OuroborosSystemLayout82.Footer;
        var r:Array=type=="mcm"?[666,822,353,39]:[target[0]+target[2]/2-205,target[1],410,target[3]];
        if(footer.__ConceptBounds62==undefined)footer.__ConceptBounds62=footer.getBounds(footer);
        mainFit.contain(footer,R(r),footer.__ConceptBounds62,.5,.5);hideOld(footer);
    }
    function screenRect(node:MovieClip,a:Object):Array {
        var p:Object={x:a.x,y:a.y},q:Object={x:a.x+a.w,y:a.y+a.h};
        node.localToGlobal(p);host.globalToLocal(p);node.localToGlobal(q);host.globalToLocal(q);
        return[p.x/S,p.y/S,(q.x-p.x)/S,(q.y-p.y)/S];
    }
    function clipMaterial(material:MovieClip,r:Array,outline:Array):Void {
        if(!OuroborosTheme.clip(material)||material.__source==undefined)return;
        var source:Object=material.__source,poly:Array=[];
        for(var i:Number=0;i<outline.length;++i)poly.push([source.x+(outline[i][0]-r[0])*source.w/r[2],source.y+(outline[i][1]-r[1])*source.h/r[3]]);
        OuroborosConceptArt62.mask(material.Boundary,source,[],[poly],[],[],[]);
    }
    function rail(parent:MovieClip,source:Array,dest:Object):MovieClip {
        // Only undecorated straight rail samples extend along their own axis.
        // Corners, knotwork and emblems always keep uniform source scale.
        var art:MovieClip=OuroborosConceptArt62.attach(parent,"12_Confirmation",source,{x:dest.x,y:dest.y,w:source[2]*S,h:source[3]*S},[],[]);
        OuroborosConceptArt62.mask(art.Boundary,art.__source,[],[],OuroborosSurfaceOutlines64.shapes("confirmation"),[],[]);
        art._xscale=100*dest.w/source[2];art._yscale=100*dest.h/source[3];return art;
    }
    function adaptiveFrame(r:Array):MovieClip {
        var stamp:String=r.toString();if(OuroborosTheme.clip(adaptivePlate)&&adaptivePlate.__stamp==stamp)return adaptivePlate;
        if(OuroborosTheme.clip(adaptivePlate))adaptivePlate.removeMovieClip();
        adaptivePlate=layer(host,"__ConceptAdaptiveConfirmation62");if(!OuroborosTheme.clip(adaptivePlate))return undefined;
        adaptivePlate.__stamp=stamp;adaptivePlate.__OuroborosStationaryFrame79=true;var b:Object=R(r),x:Number=b.x,y:Number=b.y,w:Number=b.w,h:Number=b.h;
        var mat:MovieClip=OuroborosConceptArt62.material(adaptivePlate,b);
        var silver:MovieClip=adaptivePlate.createEmptyMovieClip("NordicFrame71",adaptivePlate.getNextHighestDepth());
        OuroborosConceptArt62.passive(silver);OuroborosNordicFrame71.draw(silver,x,y,w,h,64*S,"Message");
        adaptivePlate.__chrome=mat;
        return adaptivePlate;
    }
    function choiceChrome(button:MovieClip,r:Array,size:Number):Void {
        move(button,r);field(fieldOf(button),r,size,"center");rowHit(button,r[2]*S,r[3]*S);
        if(OuroborosTheme.clip(button.__crModalPlate59))button.__crModalPlate59._visible=false;
        if(OuroborosTheme.clip(button.__crModalFace))button.__crModalFace._visible=false;
        var focus:MovieClip=button.__ConceptUnderline62;
        if(!OuroborosTheme.clip(focus))focus=button.__ConceptUnderline62=OuroborosConceptArt62.attach(button,"silver-main-underline-r79",[46,229,2080,221],{x:0,y:0,w:120*S,h:12.75*S},[],[]);
        focus._x=(r[2]-120)*S/2;focus._y=(r[3]-12)*S;
        focus._visible=Selection.getFocus()==String(button)||button.hitTest(_root._xmouse,_root._ymouse,true);
    }
    function modal():Void {
        var layout:OuroborosMenuLayout=owner.layout,node:MovieClip=layout.modalOwner,label:TextField=layout.modalText;
        if(!OuroborosTheme.clip(node)||!OuroborosTheme.text(label)||!visible(node)){
            if(OuroborosTheme.clip(modalPlate))modalPlate._visible=false;
            if(OuroborosTheme.clip(adaptivePlate))adaptivePlate._visible=false;return;
        }
        mode="message";var items:Array=[];
        for(var i:Number=0;i<layout.modalButtons.length;++i)if(layout.attached(layout.modalButtons[i])&&visible(layout.modalButtons[i]))items.push(layout.modalButtons[i]);
        var adaptive:Boolean=items.length>2||String(label.text).length>150;
        if(adaptive&&node.__crCompactBox!=undefined){
            if(OuroborosTheme.clip(modalPlate))modalPlate._visible=false;
            var b:Array=screenRect(node,node.__crCompactBox);b[1]-=32;b[3]+=44;
            var frame:MovieClip=adaptiveFrame(b);if(!OuroborosTheme.clip(frame))return;frame._visible=true;frame._alpha=node._alpha;
            var textRect:Array=screenRect(label._parent,{x:label._x,y:label._y,w:label._width,h:label._height});
            field(label,textRect,28,"center");label.wordWrap=true;label.multiline=true;label.textAutoSize="none";
            for(var n:Number=0;n<items.length;++n){var cb:Object=items[n].__crChoiceBox;if(cb!=undefined)choiceChrome(items[n],screenRect(node,cb),25);}
            if(frame.__chrome.__ready){hideOld(node);hideOld(host);frame._visible=true;}
            // Native adaptive selection and its platform hint remain live.
            return;
        }
        if(OuroborosTheme.clip(adaptivePlate))adaptivePlate._visible=false;
        modalPlate=adaptiveFrame([489,284,691,308]);
        modalPlate._visible=true;modalPlate._alpha=node._alpha;
        field(label,[556,356,559,112],28,"center");label.multiline=true;label.wordWrap=true;label.textAutoSize="none";
        var split:Number=String(label.text).indexOf("\n");if(split<0)split=String(label.text).indexOf("\r");
        if(split>0&&split<40){var headline:TextFormat=label.getTextFormat();headline.size=Number(headline.size)*34/28;label.setTextFormat(0,split,headline);}
        if(OuroborosTheme.clip(layout.modalPrompt))layout.modalPrompt._visible=false;
        for(var j:Number=0;j<items.length;++j)choiceChrome(items[j],[items.length==1?764:j==0?641:897,488,144,55],26);
        if(modalPlate.__chrome.__ready){hideOld(node);hideOld(host);modalPlate._visible=true;}
    }
    function tick():Void {
        mode="";S=720/941;host.__OuroborosConceptSystemRoute62="";if(OuroborosTheme.clip(host.__ConceptSystemScroll63))host.__ConceptSystemScroll63._visible=false;for(var p:Number=0;p<plates.length;++p)plates[p]._visible=false;
        if(owner.kind.indexOf("messagebox")>=0){modal();host.__OuroborosConceptSystemRoute62=mode;return;}
        if(!owner.journal())return;
        var fader:MovieClip=host.QuestJournalFader,menu:MovieClip=fader.Menu_mc,configFader:MovieClip=host.ConfigPanelFader,config:MovieClip=configFader.configPanel;
        if(OuroborosTheme.clip(config)&&visible(config)){mode="mcm";currentPage=config;fader=configFader;}
        else if(OuroborosTheme.clip(menu)&&visible(menu)&&Number(menu.iCurrentTab)==1){mode="stats";currentPage=menu.StatsFader.Page_mc;}
        else if(OuroborosTheme.clip(menu)&&visible(menu)&&Number(menu.iCurrentTab)==2){mode="system";currentPage=menu.SystemFader.Page_mc;}
        host.__OuroborosConceptSystemRoute62=mode;
        if(mode==""||!OuroborosTheme.clip(currentPage))return;
        S=OuroborosSharedMenuLayout79.scale(mode);
        var h:MovieClip=shell(fader,mode);if(!OuroborosTheme.clip(h))return;h._visible=true;h._alpha=mode=="mcm"?config._alpha:menu._alpha;
        if(mode=="stats"||mode=="system"){
            if(currentPage.__SystemChrome82==undefined)currentPage.__SystemChrome82=new OuroborosSystemChrome82(this,currentPage);
            currentPage.__SystemChrome82.render(mode);
        }
        if(mode=="stats")stats(currentPage);else if(mode=="system")system(currentPage);else mcm(config);
        footer(mode=="mcm"?config:menu,mode);
        if(h.__chrome.__ready){hideOld(host);hideOld(fader);hideOld(menu);fader.__OuroborosConceptShell69=true;h._visible=true;host.__OuroborosConceptSystemReady62=true;}
    }
}
