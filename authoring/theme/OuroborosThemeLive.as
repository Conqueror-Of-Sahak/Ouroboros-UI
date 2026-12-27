// Visual lifecycle helpers kept separate from the art controller so
// mtasc's 32KiB-per-class limit cannot silently leave an old compiled skin.
class OuroborosThemeLive {
    var owner:OuroborosTheme;
    var host:MovieClip;
    var driver:MovieClip;
    var fields:Array;
    var artNodes:Array;
    var surfaceNodes:Array;
    var buttonNodes:Array;
    var fittedSurfaces:Array;
    var nativeJournalFrame:MovieClip;
    var nativeJournalFader:MovieClip;
    var diagnosticCount:Number;
    var fieldCursor:Number;
    var artCursor:Number;
    var surfaceCursor:Number;
    var buttonCursor:Number;

    function OuroborosThemeLive(theme:OuroborosTheme) {
        owner=theme;host=theme.host;driver=theme.driver;
        fields=[];artNodes=[];surfaceNodes=[];buttonNodes=[];
        diagnosticCount=0;fittedSurfaces=[];
        fieldCursor=0;artCursor=0;surfaceCursor=0;buttonCursor=0;
        var self:OuroborosThemeLive=this;
        host.__OuroborosFitSurface=function(surface:MovieClip,x:Number,y:Number,w:Number,h:Number,iw:Number,ih:Number,bookBorder:Number):Void {
            if(surface.__crSurfaceBox==undefined)self.fittedSurfaces.push(surface);
            surface.__crSurfaceBox={x:x,y:y,w:w,h:h,iw:iw,ih:ih,bookBorder:bookBorder};
            self.fitSurface(surface);
        };
        if(typeof(host.__OuroborosThemeDiagnostic)=="function")
            host.__OuroborosThemeDiagnostic("theme=44 kind="+owner.kind+" rootURL="+host._url);
    }

    function fitSurface(surface:MovieClip):Void {
        if(!OuroborosTheme.clip(surface) || !OuroborosTheme.clip(surface.Image))return;
        var b:Object=surface.__crSurfaceBox;
        var o:Object={x:0,y:0},x:Object={x:1,y:0},y:Object={x:0,y:1};
        surface.localToGlobal(o);surface.localToGlobal(x);surface.localToGlobal(y);
        var sx:Number=Math.sqrt((x.x-o.x)*(x.x-o.x)+(x.y-o.y)*(x.y-o.y));
        var sy:Number=Math.sqrt((y.x-o.x)*(y.x-o.x)+(y.y-o.y)*(y.y-o.y));
        if(!(sx>0 && sy>0))return;
        var signature:String=[b.x,b.y,b.w,b.h,sx,sy].join("|");
        if(surface.__crBookFitR4!=signature){
            surface.__crBookFitR4=signature;
            if(surface.__crBookPiecesR4==undefined)surface.__crBookPiecesR4=[];
            var pieces:Array=surface.__crBookPiecesR4;
            for(var j:Number=0;j<pieces.length;++j){pieces[j].image._visible=false;pieces[j].mask._visible=false;}
            surface.Image._visible=false;
            // R25: the separate hooked frame is the only perimeter.
            var cap:Number=0;
            var dx:Number=cap/sx,dy:Number=cap/sy;
            var u:Array=[0,100,b.iw-100,b.iw],v:Array=[0,100,b.ih-100,b.ih];
            var xx:Array=[b.x,b.x+dx,b.x+b.w-dx,b.x+b.w],yy:Array=[b.y,b.y+dy,b.y+b.h-dy,b.y+b.h];
            var count:Number=0;
            for(var row:Number=0;row<3;++row)for(var col:Number=0;col<3;++col){
                var sw:Number=u[col+1]-u[col],sh:Number=v[row+1]-v[row];
                var tw:Number=xx[col+1]-xx[col],th:Number=yy[row+1]-yy[row];
                if(tw<=0 || th<=0)continue;
                var scale:Number=row==1 && col==1?Math.max(tw*sx/sw,th*sy/sh):cap/100;
                var stepx:Number=sw*scale/sx,stepy:Number=sh*scale/sy;
                for(var py:Number=yy[row];py<yy[row+1]-.001;py+=stepy)for(var px:Number=xx[col];px<xx[col+1]-.001;px+=stepx){
                    var part:Object=pieces[count];
                    if(part==undefined){
                        var image:MovieClip=surface.Image.duplicateMovieClip("BookR4_"+count,100+count);
                        var mask:MovieClip=surface.createEmptyMovieClip("BookMaskR4_"+count,1000+count);
                        passive(image);passive(mask);part={image:image,mask:mask};pieces.push(part);
                    }
                    var ww:Number=Math.min(stepx,xx[col+1]-px),hh:Number=Math.min(stepy,yy[row+1]-py);
                    part.image._visible=true;part.image._xscale=scale/sx*100;part.image._yscale=scale/sy*100;
                    part.image._x=px-u[col]*scale/sx;part.image._y=py-v[row]*scale/sy;
                    var m:MovieClip=part.mask;m._visible=true;m.clear();m.beginFill(0xFFFFFF);
                    m.moveTo(px,py);m.lineTo(px+ww,py);m.lineTo(px+ww,py+hh);m.lineTo(px,py+hh);m.lineTo(px,py);m.endFill();
                    part.image.setMask(m);count++;
                }
            }
        }
        surface._alpha=host.__OuroborosSurfaceAlpha==undefined?90:Math.max(70,Math.min(90,host.__OuroborosSurfaceAlpha));
    }
    function fitSurfaces():Void {
        for(var i:Number=fittedSurfaces.length-1;i>=0;--i) {
            var node:MovieClip=fittedSurfaces[i];
            if(!OuroborosTheme.clip(node) || !OuroborosTheme.clip(node._parent)) fittedSurfaces.splice(i,1);
            else fitSurface(node);
        }
    }

    function font(field:TextField, cap:Number):Boolean {
        if(field.__crConceptFont62!=undefined){
            var conceptFace:String=field.__crConceptFace63==undefined?"Ouroboros Reference":String(field.__crConceptFace63);
            var cf:TextFormat=field.getTextFormat();var changed:Boolean=cf.font!=conceptFace||cf.size!=field.__crConceptFont62;
            cf.font=conceptFace;cf.size=field.__crConceptFont62;cf.bold=false;cf.align=field.__crConceptAlign62==undefined?"left":field.__crConceptAlign62;cf.letterSpacing=0;
            field.setNewTextFormat(cf);field.setTextFormat(cf);field.textAutoSize="none";return changed;
        }
        if(field.__crPoetry60==true)return false;
        if(field.__crBakedLabel==true)field._alpha=0;
        if (field.__crFontCap!=undefined) cap=Math.min(cap,field.__crFontCap);
        var f:TextFormat = field.getTextFormat();
        var name:String = String(f.font).toLowerCase();
        if (name.indexOf("symbol") >= 0 || name.indexOf("icon") >= 0 || name.indexOf("controller") >= 0 ||
            name.indexOf("dragon") >= 0 || name.indexOf("daedric") >= 0 ||
            name.indexOf("dwemer") >= 0 || name.indexOf("falmer") >= 0 ||
            name.indexOf("mage script") >= 0 || name.indexOf("unreadable") >= 0) return false;
        knownField(field,cap);
        if (field.__crOriginalSize == undefined) {
            var size:Number = Number(f.size);
            field.__crOriginalSize = isNaN(size) || size<=0 ? 18 : size;
            field.__crOriginalFace = f.font;
            field.__crOriginalBold = f.bold;
            field.__crOriginalSpacing = f.letterSpacing;
        }
        // Preserve the menu's title/body hierarchy while changing its face.
        if(field.__crAppliedSize50!=undefined && f.size!=field.__crAppliedSize50 && field.__crCNOSize==undefined)
            field.__crOriginalSize=f.size;
        var journalText:Boolean=owner.journal() && !inMCM(field);
        var questText:Boolean=field.__crQuestFont==true;
        var ouroboros:Boolean = owner.kind.indexOf("dialoguemenu")>=0 || owner.kind.indexOf("startmenu")>=0 || journalText || questText;
        var mainMenu:Boolean=owner.kind.indexOf("startmenu")>=0;
        var loadingText:Boolean=owner.kind.indexOf("loadingmenu")>=0;
        ouroboros=ouroboros || loadingText;
        // Main-menu states already carry their final size in the rebuilt
        // SWF. Multiplying it again after load caused a visible size snap.
        var desired:Number = journalText || questText || loadingText ? field.__crOriginalSize : ouroboros ? OuroborosTheme.clamp(field.__crOriginalSize * (mainMenu?1:.72), 10, cap) : field.__crOriginalSize;
        if(journalText && field.__crQuestListText59!=true && !largeText(field) && field.__crFitText==field.text && field.__crFitSize!=undefined) desired=field.__crFitSize;
        // Only equivalent menu-list rows are normalized. MCM values, quest
        // headings and body text retain their distinct native metric roles.
        if (field.__crStableSize!=undefined) desired=field.__crStableSize;
        var role:String=String(field._name).toLowerCase();
        if (ouroboros && owner.kind.indexOf("startmenu")>=0 &&
            (role.indexOf("title")>=0 || role=="header" || role=="heading"))
            desired=OuroborosTheme.clamp(field.__crOriginalSize,18,42);
        // Fix50: one custom face across ordinary UI text, including MCM.
        // Script alphabets and controller/icon glyphs were excluded above.
        ouroboros=true;
        // R38: one role-based scale replaces compounded heading/button boosts.
        if(field.__crCNOSize!=undefined)desired=field.__crCNOSize;
        desired=OuroborosTypographyR38.size(owner,field,desired);
        // The unique embedded face avoids the old DejaVu/Arial aliases,
        // which point at blackletter outlines in fonts_ironbound.swf. Preserve
        // unrelated HUD fields while correcting the annotated tracker/compass.
        var legacyHUD:Boolean=owner.kind.toLowerCase().indexOf("hudmenu")>=0;
        // R70: only the two annotated HUD surfaces adopt the menu serif.
        // Direction labels retain their native text, scale, projection and mask.
        var directionText:Boolean=false, ancestor=field._parent;
        for(var depth:Number=0;depth<7&&ancestor!=undefined;++depth){
            if(String(ancestor._name)=="DirectionRect")directionText=true;
            ancestor=ancestor._parent;
        }
        var readableHUD:Boolean=field.__crCNOSize!=undefined || (legacyHUD&&directionText);
        var face:String=legacyHUD&&!readableHUD?"Carolingia":"Ouroboros Reference";
        if (face==undefined) face="$EverywhereFont";
        var bold:Boolean = ouroboros ? false : f.bold;
        var metricsChanged:Boolean = (ouroboros || field.__crStableSize!=undefined) &&
            (f.font != face || f.size != desired || f.bold != bold);
        var ink:Number=field.__crQuestInk==undefined ? 0xFFFFFF : field.__crQuestInk;
        if(field.__crPromptInkR32!=undefined)ink=field.__crPromptInkR32;
        if (!metricsChanged && f.color==ink && field.textColor==ink) {
            if(loadingText) fitLoadingLocation(field);
            return false;
        }
        var style:TextFormat = new TextFormat();
        if(ouroboros) {
            style.font=face;style.size=desired;style.bold=bold;style.letterSpacing=0;
        }
        if(field.__crStableSize!=undefined) style.size=desired;
        style.color=ink;
        field.textColor=ink;
        field.setNewTextFormat(style);
        field.setTextFormat(style);
        if(journalText) fitJournalField(field,desired);
        if(loadingText) fitLoadingLocation(field);
        field.__crAppliedSize50=field.getTextFormat().size;
        return metricsChanged;
    }

    function fitLoadingLocation(field:TextField):Void {
        // The native TR-locked LocationFader owns both the label and its frame
        // (y55..100). Centre the enlarged font's measured ink, including the
        // TextField's two-pixel gutter; native name changes can reset its y.
        if(String(field._parent._name)!="LocationFader" || String(field._name)!="textField") return;
        var height:Number=Number(field.textHeight);
        if(isNaN(height) || height<=0) return;
        var box:Object=field.__crLoadingLocationBox61;
        field._height=height+4;
        if(box!=undefined) {
            field._x=box.x;field._width=box.w;
            field._y=box.y+(box.h-height)*.5-2;
        }else field._y=55+(45-height)*.5-2;
    }

    function largeText(field:TextField):Boolean {
        if(field.__crLarge50==true || field.__crOuroborosTab==true)return true;
        var node=field;
        for(var i:Number=0;i<3 && node!=undefined;++i) {
            var role:String=String(node._name).toLowerCase();
            if((owner.kind.indexOf("loading")>=0 && role.indexOf("location")>=0) || role.indexOf("title")>=0 || role.indexOf("heading")>=0 || role.indexOf("header")>=0 || role.indexOf("button")>=0 || role=="queststab" || role=="statstab" || role=="systemtab")return true;
            node=node._parent;
        }
        return false;
    }
    function inMCM(field:TextField):Boolean {
        var node=field._parent;
        for(var i:Number=0;i<24 && OuroborosTheme.clip(node);++i) {
            if(node==host.ConfigPanelFader || String(node._name).toLowerCase()=="configpanel")return true;
            node=node._parent;
        }
        return false;
    }
    function fitJournalField(field:TextField,size:Number):Void {
        // Preserve the native hierarchy and controls; shrink only copy that
        // exceeds its existing field. Do not resize the native hit targets.
        var fitted:Number=size;
        for(var i:Number=0;i<24 && fitted>10;++i) {
            var wide:Boolean=field.multiline!=true && field.textWidth>field._width-2;
            var tall:Boolean=field.textHeight>field._height+2;
            if(!wide && !tall)break;
            fitted=Math.max(10,fitted-1);
            var f:TextFormat=new TextFormat();f.size=fitted;
            field.setTextFormat(f);field.setNewTextFormat(f);
        }
        field.__crFitSize=fitted;field.__crFitText=field.text;
    }

    function passive(node):Void {
        if (!OuroborosTheme.clip(node) && !OuroborosTheme.text(node)) return;
        // Scaleform's enabled/tabEnabled flags do not remove plain artwork
        // from Mouse.getTopMostEntity(). Native SkyUI wheel routing walks
        // that entity's parents, so an added top-level frame can block it.
        // This extension applies ONLY to our decoration, never a native list.
        node.hitTestDisable=true;
        node.tabEnabled=false;
        node.focusEnabled=false;
        if (OuroborosTheme.clip(node)) node.enabled=false;
        // The loaded fitting owns its shadow. The holder still owns input
        // passivity and its existing fog animation, independently of this filter.
        var holder:MovieClip=node._parent;
        if(node._name!="art" || holder.__crLoader==undefined || !holder.__OuroborosComponent ||
           holder.__OuroborosPanelSurface || node.__contactDepth50 || !owner.journal() ||
           String(holder._name).toLowerCase().indexOf("engraved")>=0)return;
        var relief:Number=Number(host.__OuroborosContactDepth50);
        if(isNaN(relief))relief=1;
        var filters:Object=_global.flash==undefined?undefined:_global.flash.filters;
        if(relief>0 && filters!=undefined && typeof(filters.DropShadowFilter)=="function"){
            var existing:Array=node.filters;if(existing==undefined)existing=[];
            var strong:Boolean=relief==2;
            existing.push(new flash.filters.DropShadowFilter(strong?1.6:1,90,0x020204,
                strong?.72:.48,strong?2.4:1.4,strong?2.4:1.4,1,1,false,false,false));
            node.filters=existing;node.__contactDepth50=true;
        }
    }

    function knownField(field:TextField, cap:Number):Void {
        if (field.__crFieldOwner!=driver) {
            field.__crFieldOwner=driver;
            fields.push(field);
        }
        field.__crRefreshCap=cap;
    }

    function refreshFields():Void {
        var checks:Number=Math.min(12,fields.length);
        for (var n:Number=0;n<checks && fields.length>0;++n) {
            var i:Number=fieldCursor%fields.length;fieldCursor++;
            var field:TextField=fields[i];
            if (!OuroborosTheme.text(field) || !OuroborosTheme.clip(field._parent) || field._parent[field._name]!=field) {
                fields.splice(i,1);
                continue;
            }
            if(owner.layout.visible(field))owner.font(field,field.__crRefreshCap);
        }
    }

    function rememberArt(node:MovieClip, asset:String, nw:Number, nh:Number):Void {
        if (node.__crArtOwner!=driver) {
            node.__crArtOwner=driver;
            artNodes.push(node);
        }
        node.__crArtAsset=asset;node.__crArtW=nw;node.__crArtH=nh;
    }

    function paintState(node:MovieClip):String {
        var b:Object=node.getBounds(node._parent);
        var a:Object={x:0,y:0},z:Object={x:100,y:100};
        node._parent.localToGlobal(a);host.globalToLocal(a);
        node._parent.localToGlobal(z);host.globalToLocal(z);
        return [b.xMin,b.xMax,b.yMin,b.yMax,node._alpha,node._visible,node._currentframe,
            a.x,a.y,z.x,z.y].join("|");
    }

    function surfaceState(node:MovieClip):String {
        var shared:MovieClip=owner.journalBackdrop(node._parent);
        var layer:MovieClip=node._parent.__OuroborosOrnaments;
        var holder:MovieClip=OuroborosTheme.clip(layer)?layer["__OuroborosSurface"+node._name]:undefined;
        var ready:Boolean=OuroborosTheme.clip(holder) && OuroborosTheme.clip(holder.surface) && holder.surface.__crLoaded;
        return paintState(node)+"|"+OuroborosTheme.clip(shared)+"|"+ready;
    }

    function buttonState(node:MovieClip):String {
        var value:String=paintState(node)+"|"+node._platform+"|"+node.CurrentPlatform+"|"+node.XBoxButton;
        var labels:Array=[node.textField,node.label,node.ButtonText,node.buttonText,node.LabelText];
        for(var i:Number=0;i<labels.length;++i) {
            var field:TextField=labels[i];
            if(!OuroborosTheme.text(field)) continue;
            var fmt:TextFormat=field.getTextFormat();
            value+="|"+[field.text,field._x,field._y,field._width,field._height,field._alpha,
                field._visible,field.textWidth,field.textHeight,fmt.align].join("|");
        }
        var keys:Array=node.buttonArt instanceof Array?node.buttonArt:[node.ButtonArt,node.ButtonArt_mc];
        for(var j:Number=0;j<keys.length;++j) if(OuroborosTheme.clip(keys[j])) {
            var colour:Object=(new Color(keys[j])).getTransform();
            value+="|"+paintState(keys[j])+"|"+[colour.ra,colour.ga,colour.ba,colour.rb,colour.gb,colour.bb].join("|");
        }
        if(node._keyCodes instanceof Array) value+="|"+node._keyCodes.join(",");
        var layer:MovieClip=node._parent.__OuroborosOrnaments;
        var plate:MovieClip=OuroborosTheme.clip(layer)?layer["__OuroborosPrompt"+node._name]:undefined;
        return value+"|"+(OuroborosTheme.clip(plate) && plate.__crLoaded);
    }

    function loadingIndicator():Void {
        if(owner.kind.indexOf("loadingmenu")<0)return;
        var menu:MovieClip=OuroborosTheme.clip(host.Menu_mc)?host.Menu_mc:host;
        var lake:MovieClip=menu.CrimsonRelicSpinner;
        if(!OuroborosTheme.clip(lake)||OuroborosTheme.clip(lake.__ConceptRing62))return;
        var stage:Object=Stage;
        var box:Object=stage.safeRect;
        if(box==undefined || !(box.width>0 && box.height>0))box=stage.visibleRect;
        if(box==undefined || !(box.width>0 && box.height>0))box={x:0,y:0,width:Stage.width,height:Stage.height};
        var corner:Object={x:box.x+box.width,y:box.y+box.height};
        lake._parent.globalToLocal(corner);
        lake._xscale=50;lake._yscale=50;
        // Make room below the water for the fading painted ripple trail.
        lake._x=corner.x-86;lake._y=corner.y-74;
    }

    function refreshArt():Void {
        loadingIndicator();
        refreshJournalFrame();
        var checks:Number=Math.min(6,artNodes.length);
        for(var ai:Number=0;ai<checks && artNodes.length>0;++ai) {
            var i:Number=artCursor%artNodes.length;artCursor++;
            var node:MovieClip=artNodes[i];
            if(!OuroborosTheme.clip(node) || !OuroborosTheme.clip(node._parent) || node._parent[node._name]!=node) {
                artNodes.splice(i,1);continue;
            }
            var state:String=paintState(node);
            if(state!=node.__crLiveArtState || !node.__crLiveArtReady) {
                var skin:MovieClip=owner.ornament(node,node.__crArtAsset,node.__crArtW,node.__crArtH);
                node.__crLiveArtState=paintState(node);
                node.__crLiveArtReady=OuroborosTheme.clip(skin) && skin.__crLoaded;
            }
        }
        checks=Math.min(3,surfaceNodes.length);
        for(var si:Number=0;si<checks && surfaceNodes.length>0;++si) {
            var j:Number=surfaceCursor%surfaceNodes.length;surfaceCursor++;
            var surface:MovieClip=surfaceNodes[j];
            if(!OuroborosTheme.clip(surface) || !OuroborosTheme.clip(surface._parent) || surface._parent[surface._name]!=surface) {
                surfaceNodes.splice(j,1);continue;
            }
            var surfaceStamp:String=surfaceState(surface);
            if(surfaceStamp!=surface.__crLiveSurfaceState) {
                owner.journalBackground(surface);
                surface.__crLiveSurfaceState=surfaceState(surface);
            }
        }
        checks=Math.min(6,buttonNodes.length);
        for(var bi:Number=0;bi<checks && buttonNodes.length>0;++bi) {
            var k:Number=buttonCursor%buttonNodes.length;buttonCursor++;
            var button:MovieClip=buttonNodes[k];
            if(!OuroborosTheme.clip(button) || !OuroborosTheme.clip(button._parent) || button._parent[button._name]!=button) {
                buttonNodes.splice(k,1);continue;
            }
            var buttonStamp:String=buttonState(button);
            if(buttonStamp!=button.__crLiveButtonState) {
                owner.keyArt(button);
                button.__crLiveButtonState=buttonState(button);
            }
        }
    }

    function observeDecoration(node:MovieClip, reason:String):Void {
        // Opt-in, bounded metadata only: no quest/save text and no extra walk.
        if(typeof(host.__OuroborosThemeDiagnostic)!="function" || diagnosticCount>=48 ||
            !OuroborosTheme.clip(node) || node.__crDiagnosticOwner==driver ||
            String(node._name).indexOf("__Ouroboros")==0 || owner.containsText(node,0) ||
            owner.protectedArt(String(node._name).toLowerCase())) return;
        node.__crDiagnosticOwner=driver;diagnosticCount++;
        var b:Object=node.getBounds(node._parent),s:Object=node.getBounds(host);
        host.__OuroborosThemeDiagnostic("art="+reason+" path="+node._target+" name="+node._name+
            " depth="+node.getDepth()+" local="+[b.xMin,b.yMin,b.xMax,b.yMax].join(",")+
            " stage="+[s.xMin,s.yMin,s.xMax,s.yMax].join(",")+
            " alpha="+node._alpha+" visible="+node._visible+" hitTestDisable="+node.hitTestDisable);
    }

    function journalFrameMatches(frame:MovieClip, menu:MovieClip):Boolean {
        if(!OuroborosTheme.clip(frame) || frame._parent!=menu ||
            String(frame._name).indexOf("__Ouroboros")==0 ||
            owner.protectedArt(String(frame._name).toLowerCase()) || owner.containsText(frame,0) ||
            typeof(frame.onPress)=="function" || typeof(frame.onRelease)=="function") return false;
        var b:Object=frame.getBounds(menu);
        // Supplied SkyUI 6.11: sprite630 -> shape629, placed at (157.1,46.3).
        // Keep this exact geometry contract even when a skin renames/redepths
        // the art. Native controls and list viewport proxies cannot match it.
        return Math.abs(b.xMin-157.1)<=2 && Math.abs(b.yMin-46.3)<=2 &&
            Math.abs(b.xMax-1122.9)<=2 && Math.abs(b.yMax-598.7)<=2;
    }

    function journalFooter(parent:MovieClip):Void {
        if(host.__OuroborosConceptWorld62==true || host.__OuroborosConceptSystem62==true)return;
        // The native BottomBar separator is timeline shape art, not a named
        // MovieClip. A narrow passive rail covers its verified y=638 stroke.
        // Only the standard Journal owns this footer; MCM keeps its geometry.
        if(parent==host.QuestJournalFader && OuroborosTheme.clip(parent.Menu_mc) && OuroborosTheme.clip(parent.Menu_mc.BottomBar)) {
            var fa:Object={x:0,y:629},fz:Object={x:1280,y:647};
            host.localToGlobal(fa);parent.globalToLocal(fa);
            host.localToGlobal(fz);parent.globalToLocal(fz);
            owner.loadArt(parent,"__OuroborosFooter","journal_footer",{x:fa.x,y:fa.y,w:fz.x-fa.x,h:fz.y-fa.y,nativeW:1280,nativeH:18},false);
            // Keep the vertical edge carving continuous over this cover strip.
            var edge:MovieClip=parent.__OuroborosEdging,footer:MovieClip=parent.__OuroborosFooter;
            if(OuroborosTheme.clip(edge) && OuroborosTheme.clip(footer) && edge.getDepth()<footer.getDepth())
                edge.swapDepths(parent.getNextHighestDepth());
        }
    }

    function journalNativeFrame(fader:MovieClip):Void {
        if(!OuroborosTheme.clip(fader) || !OuroborosTheme.clip(fader.Menu_mc)) return;
        var menu:MovieClip=fader.Menu_mc;
        if(!OuroborosTheme.clip(menu.QuestsTab) || !OuroborosTheme.clip(menu.StatsTab) ||
            !OuroborosTheme.clip(menu.SystemTab)) return;
        var candidates:Array=[menu.JournalBackground,menu.Background,menu.background,
            menu.background_mc,menu.getInstanceAtDepth(-16383),menu.getInstanceAtDepth(1)];
        // An unnamed authored sprite may be assigned an instance name or
        // moved by another UI plugin. Search only direct children of this
        // verified parent, with a hard bound and the unchanged shape guard.
        var inspected:Number=0;
        for(var key:String in menu) {
            if(++inspected>96) break;
            if(key.indexOf("__cr")==0 || key.indexOf("__Ouroboros")==0) continue;
            var child=menu[key];
            if(OuroborosTheme.clip(child) && child._parent==menu) candidates.push(child);
        }
        var found:MovieClip;
        for(var i:Number=0;i<candidates.length;++i) {
            var frame:MovieClip=candidates[i];
            if(!OuroborosTheme.clip(frame)) continue;
            var match:Boolean=journalFrameMatches(frame,menu);
            observeDecoration(frame,match?"journal-frame-match":"journal-frame-candidate");
            if(match) {found=frame;break;}
        }
        if(!OuroborosTheme.clip(found)) {
            if(OuroborosTheme.clip(nativeJournalFrame) && nativeJournalFrame.__crJournalFrameAlpha!=undefined)
                nativeJournalFrame._alpha=nativeJournalFrame.__crJournalFrameAlpha;
            nativeJournalFrame=undefined;nativeJournalFader=undefined;
            return;
        }
        nativeJournalFrame=found;nativeJournalFader=fader;
        refreshJournalFrame();
    }

    function refreshJournalFrame():Void {
        var frame:MovieClip=nativeJournalFrame,fader:MovieClip=nativeJournalFader;
        if(!OuroborosTheme.clip(frame) || !OuroborosTheme.clip(fader) || frame._parent!=fader.Menu_mc) return;
        if(frame.__crJournalFrameAlpha==undefined || frame._alpha!=0)
            frame.__crJournalFrameAlpha=frame._alpha;
        var ready:Boolean=OuroborosTheme.clip(fader.__OuroborosPanel) && fader.__OuroborosPanel.__crLoaded &&
            OuroborosTheme.clip(fader.__OuroborosEdging) && fader.__OuroborosEdging.__crLoaded;
        var alpha:Number=ready?0:frame.__crJournalFrameAlpha;
        if(frame._alpha!=alpha) frame._alpha=alpha;
    }

    function shortJournalPanel(node:MovieClip):Boolean {
        var fader:MovieClip=host.ConfigPanelFader;
        if(!OuroborosTheme.clip(fader) || !OuroborosTheme.clip(fader.configPanel)) return false;
        var panel:MovieClip=fader.configPanel,parent:MovieClip=node._parent;
        var known:Boolean=parent==panel.titlebar ||
            (OuroborosTheme.clip(panel.contentHolder) && parent==panel.contentHolder.infoPanel);
        if(!known || parent.background!=node || owner.containsText(node,0) ||
            typeof(node.onPress)=="function" || typeof(node.onRelease)=="function") return false;
        var b:Object=node.getBounds(parent),w:Number=b.xMax-b.xMin,h:Number=b.yMax-b.yMin;
        // These two verified SkyUI art sprites are 46px/45px high on stage.
        // The general 90px journal-surface guard intentionally skips them.
        if(w<110 || w>1200 || h<18 || h>=90) return false;
        owner.ornament(node,"selection_plate",324,32);
        return true;
    }

    function categoryList(node:MovieClip):Boolean {
        if(!owner.journal() || !OuroborosTheme.clip(node._parent)) return false;
        var name:String=String(node._parent._name).toLowerCase();
        return name=="categorylist_mc" || name=="categorylist" ||
            name=="mainlistholder";
    }

    function listRows(node:MovieClip):Void {
        if (!OuroborosTheme.clip(node) || typeof(node.GetClipByIndex)!="function") return;
        var count:Number=Number(node.maxEntries);
        if(isNaN(count) || count<1) count=Number(node.iMaxItemsShown);
        if(isNaN(count) || count<1) count=32;
        count=Math.min(64,count);
        var rows:Array=[];var smallest:Number=10000;
        for(var i:Number=0;i<count;++i) {
            var row:MovieClip=node.GetClipByIndex(i);
            if(!OuroborosTheme.clip(row) || !OuroborosTheme.text(row.textField)) continue;
            rows.push(row);
            var size:Number=Number(row.textField.getTextFormat().size);
            if(size>=8 && size<smallest) smallest=size;
        }
        var normalise:Boolean=categoryList(node);
        if(normalise && smallest<10000) {
            if(node.__crCategorySize==undefined) node.__crCategorySize=smallest;
            else node.__crCategorySize=Math.min(node.__crCategorySize,smallest);
        }
        for(var j:Number=0;j<rows.length;++j) {
            if(normalise && node.__crCategorySize!=undefined)
                rows[j].textField.__crStableSize=node.__crCategorySize;
            owner.font(rows[j].textField,18);
        }
    }

    function wrapPresentation(node:MovieClip, name:String):Void {
        var marker:String="__crPresentation"+name;
        if(node[marker]!=undefined || typeof(node[name])!="function") return;
        var original=node[name];var self:OuroborosThemeLive=this;
        node[marker]=original;
        // Presentation callbacks run after native state/timeline changes in
        // the same call. Input, selection, scroll and dispatch stay native.
        node[name]=function() {
            var result=original.apply(this,arguments);
            if(name=="SetEntryText" || name=="SetEntry") {
                var row=arguments[0];
                if(OuroborosTheme.clip(row) && OuroborosTheme.text(row.textField)) {
                    if(this.__crCategorySize!=undefined)
                        row.textField.__crStableSize=this.__crCategorySize;
                    self.owner.font(row.textField,18);
                }
                self.owner.quests.row(this,row,arguments[1]);
            } else if(name=="UpdateList") {
                self.listRows(this);
                self.owner.quests.syncList(this);
            }
            else if(name=="onQuestHighlight") {
                self.owner.questEmblems(this.questTitleEndpieces);
                if(OuroborosTheme.text(this.QuestTitleText)) self.owner.font(this.QuestTitleText,22);
            }
            else if(name=="setEntry") {
                self.fitMCMLabel(this);
                if(OuroborosTheme.text(this.textField)) self.owner.font(this.textField,16);
            }
            else if(name=="clearButtons") {
                // Native clear hides/recycles controls; their sibling plates
                // must retire during that same call, not a later discovery.
                if(this.buttons instanceof Array)
                    for(var i:Number=0;i<this.buttons.length;++i) self.owner.keyArt(this.buttons[i]);
            } else {
                if(OuroborosTheme.text(this.textField)) self.owner.font(this.textField,14);
                self.owner.keyArt(this);
            }
            // Row text and button state changes were styled above. They do
            // not change the display tree and must not trigger a full walk.
            if(name=="UpdateList") {
                var rows=this.entryList instanceof Array?this.entryList:this.EntriesA;
                var shape:String=this.maxEntries+":"+(rows instanceof Array?rows.length:0);
                if(this.__crListShape59!=shape) {
                    this.__crListShape59=shape;self.owner.needsScan=true;
                }
            }
            if(name=="clearButtons" || name=="setButtonData")self.owner.needsScan=true;
            return result;
        };
    }

    // SkyUI StatsPage owns CategoryList_mc and StatsList_mc; frame the
    // categories once at Page_mc level so scrolling/repopulation cannot nest boxes.
    function journalPage(node:MovieClip):Void {
        if(host.__OuroborosConceptWorld62==true || host.__OuroborosConceptSystem62==true)return;
        if(!owner.journal() || !OuroborosTheme.clip(node._parent) || String(node._parent._name)!="StatsFader" ||
           !OuroborosTheme.clip(node.CategoryList_mc))return;
        var list:MovieClip=node.CategoryList_mc;
        // Use the native viewport, not rendered row bounds that move with a
        // centred list's selection or change with added faction categories.
        var border:MovieClip=list.border;
        if(!OuroborosTheme.clip(border) && OuroborosTheme.clip(list.List_mc))border=list.List_mc.border;
        var b:Object=OuroborosTheme.clip(border)?border.getBounds(node):list.getBounds(node);
        if(!(b.xMax>b.xMin && b.yMax>b.yMin))return;
        var layer:MovieClip=owner.ornamentLayer(node);
        if(!OuroborosTheme.clip(layer))return;
        owner.loadArt(layer,"__OuroborosStatsCategories","journal_well",
            {x:b.xMin-10,y:b.yMin-8,w:b.xMax-b.xMin+20,h:Math.max(112,b.yMax-b.yMin+16),nativeW:720,nativeH:480},false);
    }
    function journalWellAllowed(node:MovieClip):Boolean {
        if(host.__OuroborosConceptWorld62==true || host.__OuroborosConceptSystem62==true)return false;
        var page:MovieClip=node;
        while(OuroborosTheme.clip(page) && page!=host) {
            var parentName:String=String(page._parent._name);
            if(parentName=="QuestsFader" || parentName=="StatsFader" || parentName=="SystemFader") {
                var bounds:Object=node.getBounds(host);
                if(parentName=="QuestsFader" && page.__crQuestPage59==true && OuroborosTheme.clip(page.__OuroborosOrnaments) &&
                    OuroborosTheme.clip(page.__OuroborosOrnaments.__OuroborosQuestList) && page.__OuroborosOrnaments.__OuroborosQuestList.__crLoaded)return false;
                if(parentName=="StatsFader") {
                    // journalPage owns the one left category box. Stats values
                    // stay on the shared background, without another perimeter.
                    return false;
                }
                var left:MovieClip=page.TitleList_mc;
                if(!OuroborosTheme.clip(left))left=page.TitleList;
                if(parentName=="SystemFader") {
                    left=page.SystemList;
                    if(!OuroborosTheme.clip(left))left=page.CategoryList_mc;
                }
                var edge:Number=OuroborosTheme.clip(left)?left.getBounds(host).xMax:640;
                return (bounds.xMin+bounds.xMax)*.5<=edge;
            }
            page=page._parent;
        }
        return true;
    }

    function presentation(node:MovieClip):Void {
        journalPage(node);
        if(owner.journal()) wrapPresentation(node,"onQuestHighlight");
        if(typeof(node.GetClipByIndex)=="function") {
            listRows(node);
            wrapPresentation(node,"SetEntryText");
            wrapPresentation(node,"SetEntry");
            wrapPresentation(node,"UpdateList");
        }
        if(node.buttonArt instanceof Array || OuroborosTheme.clip(node.ButtonArt) || OuroborosTheme.clip(node.ButtonArt_mc)) {
            wrapPresentation(node,"updateAfterStateChange");
            wrapPresentation(node,"setButtonData");
        }
        if(node.buttons instanceof Array) wrapPresentation(node,"clearButtons");
        if(typeof(node.setEntry)=="function" && OuroborosTheme.text(node.textField)) {
            wrapPresentation(node,"setEntry");
            fitMCMLabel(node);
        }
    }

    function dialogueExit(menu:MovieClip):Void {
        var button:MovieClip=menu.ExitButton;
        if (!OuroborosTheme.clip(button)) return;
        if (OuroborosTheme.text(button.textField)) {
            button.textField.__crFontCap=13;
            owner.font(button.textField,13);
            button.textField.textColor=0xFFFFFF;
        }
        var b:Object=button.getBounds(menu);
        if(OuroborosTheme.text(button.textField) && Number(button.textField.textWidth)>0) {
            var ink:Object=owner.promptBounds(button);
            if(ink!=undefined)b={xMin:ink.x,yMin:ink.y,xMax:ink.x+ink.w,yMax:ink.y+ink.h};
        }
        var w:Number=b.xMax-b.xMin;
        var h:Number=b.yMax-b.yMin;
        if (!(w>8 && w<400 && h>8 && h<90)) return;
        var width:Number=160,height:Number=Math.max(52,h+20),gap:Number=16;
        var left:Number=b.xMin-10-width-gap,top:Number=b.yMin-(height-h)*.5;
        if(menu.__crDialoguePrompts!=undefined) {
            left=menu.__crDialoguePrompts.x;top=menu.__crDialoguePrompts.y;
        }
        var holder:MovieClip=menu.TopicListHolder;
        if(OuroborosTheme.clip(holder) && holder.__crFixedBox!=undefined) {
            var box:Object=holder.__crFixedBox;
            var a:Object={x:box.x,y:box.y+box.h},z:Object={x:box.x+box.w,y:box.y+box.h};
            holder.localToGlobal(a);holder.localToGlobal(z);menu.globalToLocal(a);menu.globalToLocal(z);
            width=Math.min(160,(z.x-a.x-gap)*.5);
            left=(a.x+z.x-2*width-gap)*.5;top=Math.max(a.y,z.y)+18;
        }
        // R37 reference: both native prompts along the bottom-left edge.
        var bottom:Object={x:28,y:674};host.localToGlobal(bottom);menu.globalToLocal(bottom);
        left=bottom.x;top=bottom.y;width=146;height=34;gap=16;
        // Move the native Exit control together with its real hit area. Its
        // platform glyphs, focus and callbacks still belong to the game.
        var exitLeft:Number=left+width+gap;
        button._x+=exitLeft+(width-w)*.5-b.xMin;
        button._y+=top+(height-h)*.5-b.yMin;
        menu.__crDialoguePrompts={x:left,y:top,w:width,h:height,gap:gap};
        var plate:MovieClip=owner.loadArt(menu,"__OuroborosExit","dialogue_exit",
            {x:exitLeft,y:top,w:width,h:height,nativeW:160,nativeH:36},true);
        if (OuroborosTheme.clip(plate)) {
            plate._visible=button._visible;
            plate._alpha=button._alpha;
        }
        dialoguePrompts(menu,button,b);
    }

    function dialoguePrompts(menu:MovieClip,button:MovieClip,b:Object):Void {
        var label:TextField=button.textField;
        if(OuroborosTheme.text(label)) {
            var caption:String=String(label.text);
            if(caption.indexOf("· ")!=0)label.text="· "+caption;
            label.textAutoSize="shrink";
            owner.font(label,13);
        }
        var hint:MovieClip=menu.__OuroborosSelectHint;
        if(!OuroborosTheme.clip(hint)) {
            hint=menu.createEmptyMovieClip("__OuroborosSelectHint",menu.getNextHighestDepth());
            passive(hint);
            hint.createTextField("key",2,16,8,18,23);
            hint.createTextField("label",3,40,8,100,23);
            hint.label.text="· Select";
            owner.font(hint.key,13);owner.font(hint.label,13);
        }
        var platform=button.CurrentPlatform;
        if(platform==undefined)platform=button._platform;
        if(platform==undefined)platform=menu.platform;
        var gamepad:Boolean=platform==1 || platform==2;
        hint.key.text=gamepad?"A":"E";
        hint.key.__crPromptInkR32=gamepad?0x64D666:0xFFFFFF;
        owner.font(hint.key,13);
        var p:Object=menu.__crDialoguePrompts;
        hint._x=p.x;hint._y=p.y;
        var labelWidth:Number=Number(hint.label.textWidth);
        if(!(labelWidth>0))labelWidth=70;
        var groupWidth:Number=18+6+labelWidth;
        hint.key._x=(p.w-groupWidth)*.5;hint.label._x=hint.key._x+24;
        hint.key._y=hint.label._y=(p.h-23)*.5;
        owner.loadArt(hint,"plate","dialogue_exit",{x:0,y:0,w:p.w,h:p.h,nativeW:160,nativeH:36},true);
        hint._visible=button._visible;hint._alpha=button._alpha;
    }

    function fitMCMLabel(node:MovieClip):Void {
        if(!OuroborosTheme.text(node.textField)) return;
        var current:MovieClip=node._parent;var mcm:Boolean=false;
        for(var i:Number=0;i<6 && OuroborosTheme.clip(current);++i) {
            var name:String=String(current._name).toLowerCase();
            if(name=="modlistfader" || name=="sublistfader") {mcm=true;break;}
            current=current._parent;
        }
        if(!mcm) return;
        var field:TextField=node.textField;
        var box:Object=owner.fieldBox(field,host);
        if(box.x>=54 || box.w<=0) return;
        var left:Object={x:54,y:box.y},right:Object={x:box.x+box.w,y:box.y};
        host.localToGlobal(left);node.globalToLocal(left);
        host.localToGlobal(right);node.globalToLocal(right);
        if(right.x-left.x<40) return;
        // ButtonListEntry autoSize='right' grows long mod labels leftward.
        // Constrain text to the safe inset, preserving list/input geometry.
        field.autoSize="none";field.textAutoSize="shrink";
        field._x=left.x;field._width=right.x-left.x;
    }

}
