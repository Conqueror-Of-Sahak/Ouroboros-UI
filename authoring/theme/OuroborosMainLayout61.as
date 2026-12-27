// R62 concept Main/Load composition. The class name stays stable for existing
// callers. Only passive, source-atlas chrome is new; StartMenu keeps every
// callback, native save entry, screenshot owner, character filter and prompt.
class OuroborosMainLayout61 {
    static var SCALE:Number=720/941;
    var owner:OuroborosTheme;
    var backdrop:MovieClip;
    var world:MovieClip;
    var worldReady:Boolean;
    var plaque:MovieClip;
    var loader:MovieClipLoader;
    var listener:Object;
    function OuroborosMainLayout61(theme:OuroborosTheme){owner=theme;worldReady=false;}
    function placed(parent:MovieClip,depth:Number){
        if(!OuroborosTheme.clip(parent))return undefined;
        var result=parent.getInstanceAtDepth(depth-16384);
        return result==undefined?parent.getInstanceAtDepth(depth):result;
    }
    function move(node:MovieClip,x:Number,y:Number,scale:Number):Void {
        if(!OuroborosTheme.clip(node))return;
        var p:Object={x:x,y:y},o:Object={x:0,y:0},a:Object={x:1,y:0},b:Object={x:0,y:1};
        owner.host.localToGlobal(p);node._parent.globalToLocal(p);
        node._parent.localToGlobal(o);node._parent.localToGlobal(a);node._parent.localToGlobal(b);
        owner.host.globalToLocal(o);owner.host.globalToLocal(a);owner.host.globalToLocal(b);
        var sx:Number=Math.sqrt((a.x-o.x)*(a.x-o.x)+(a.y-o.y)*(a.y-o.y));
        var sy:Number=Math.sqrt((b.x-o.x)*(b.x-o.x)+(b.y-o.y)*(b.y-o.y));
        if(!(sx>0&&sy>0))return;
        node._x=p.x;node._y=p.y;node._xscale=100*scale/sx;node._yscale=100*scale/sy;
    }
    function contain(node:MovieClip,box:Object,source:Object,alignX:Number,alignY:Number):Void {
        if(!OuroborosTheme.clip(node))return;
        if(source==undefined){if(node.__crMainBounds61==undefined)node.__crMainBounds61=node.getBounds(node);source=node.__crMainBounds61;}
        var w:Number=source.xMax-source.xMin,h:Number=source.yMax-source.yMin;if(!(w>0&&h>0))return;
        var scale:Number=Math.min(box.w/w,box.h/h);
        move(node,box.x+(box.w-w*scale)*alignX-source.xMin*scale,box.y+(box.h-h*scale)*alignY-source.yMin*scale,scale);
    }
    function R(x:Number,y:Number,w:Number,h:Number):Object{return{x:x*SCALE,y:y*SCALE,w:w*SCALE,h:h*SCALE};}
    // A full original plate survives around the live glyph masks.  Source
    // samples only fill those masks; no broad dark rectangle covers the art.
    static function referencePlate(parent:MovieClip,scene:String,source:Array,dest:Object,holes:Array,keep:Array,wells:Array,sampleScene:String,sample:Array):MovieClip {
        var scale:Number=Math.min(dest.w/source[2],dest.h/source[3]);
        for(var i:Number=0;i<wells.length;++i){var a:Array=wells[i];
            OuroborosConceptArt62.referenceMaterial(parent,sampleScene,sample,{x:dest.x+(a[0]-source[0])*scale,y:dest.y+(a[1]-source[1])*scale,w:a[2]*scale,h:a[3]*scale},scale);
        }
        return OuroborosConceptArt62.attach(parent,scene,source,dest,holes,keep);
    }
    static function textIn(parent,depth:Number):TextField {
        if(OuroborosTheme.text(parent))return parent;if(depth>3||!OuroborosTheme.clip(parent))return undefined;
        if(OuroborosTheme.text(parent.textField))return parent.textField;
        for(var key:String in parent){var c=parent[key];if(c._parent==parent){var f:TextField=textIn(c,depth+1);if(OuroborosTheme.text(f))return f;}}
        return undefined;
    }
    function field(text:TextField,x:Number,y:Number,w:Number,h:Number,size:Number):Void {
        if(!OuroborosTheme.text(text))return;
        text.__crConceptFace63="Ouroboros System Reference";text.__crPoetry60=true;text.__crConceptFont62=size;text.__crConceptAlign62="left";text.__crStableSize=size;text._x=x;text._y=y;text._width=w;text._height=h;
        text.wordWrap=false;text.multiline=false;text.selectable=false;text.textAutoSize="none";
        var style:TextFormat=new TextFormat("Ouroboros System Reference",size,0xEEE5D6);text.setTextFormat(style);text.setNewTextFormat(style);
    }
    function plaqueOuter():Array{return[[0,0],[76,0],[157,16],[248,58],[322,110],[373,174],[402,235],[408,282],[382,322],[350,378],[323,450],[306,524],[304,607],[316,691],[339,768],[370,829],[402,878],[451,913],[520,940],[466,936],[414,933],[357,926],[301,915],[254,904],[207,895],[170,890],[132,891],[101,896],[76,905],[58,914],[43,920],[31,922],[23,919],[16,911],[11,897],[0,894]];}
    function plaqueInner():Array{return[[20,159],[36,127],[68,91],[116,67],[161,62],[218,83],[281,120],[329,164],[365,217],[387,267],[386,283],[354,332],[324,392],[300,461],[287,537],[289,619],[304,698],[326,766],[349,815],[342,848],[323,868],[287,879],[242,879],[179,862],[119,839],[71,810],[40,777],[22,737]];}
    function makePlaque():Void {
        plaque=backdrop.createEmptyMovieClip("NavPlaque",2);OuroborosConceptArt62.passive(plaque);plaque.__OuroborosPersistentNav=true;plaque._x=12*SCALE;plaque._y=12*SCALE;plaque._xscale=plaque._yscale=100*917/941;
        // Fresh generated clean interior removes all five baked actions and
        // the selection flourish without darkening, tiling or patch seams.
        // The original sculpted perimeter pixels remain on top unchanged.
        OuroborosConceptArt62.attach(plaque,"black-leather-r62",[0,0,521,941],R(0,0,521,941),[],[plaqueOuter()]);
        OuroborosConceptArt62.attach(plaque,"black-leather-r62",[0,0,1672,941],R(0,0,1672,941),[],[plaqueInner()].concat(OuroborosTitleArtwork75.letters(),OuroborosTitleArtwork75.brand()));
        OuroborosConceptArt62.attach(plaque,"silver-main-plaque-r79",[0,0,521,941],R(0,0,521,941),[],[]);
        OuroborosConceptArt62.attach(plaque,"01_Main_Menu_Load",[67,154,296,86],R(29.5,154,296,86),[],OuroborosTitleArtwork75.letters());
        OuroborosConceptArt62.attach(plaque,"01_Main_Menu_Load",[101,247,230,58],R(62.5,247,230,58),[],OuroborosTitleArtwork75.brand());

    }
    function worldBackdrop():Void {
        if(OuroborosTheme.clip(backdrop))return;
        if(owner.host.getInstanceAtDepth(-16384)!=undefined)return;
        backdrop=owner.host.createEmptyMovieClip("__OuroborosMainWorld61",-16384);backdrop.__OuroborosBackdrop=true;owner.live.passive(backdrop);
        world=backdrop.createEmptyMovieClip("World",0);owner.live.passive(world);
        var self:OuroborosMainLayout61=this;loader=new MovieClipLoader();listener={};
        listener.onLoadInit=function(target:MovieClip):Void {
            var b:Object=target.getBounds(target),w:Number=b.xMax-b.xMin,h:Number=b.yMax-b.yMin;if(!(w>0&&h>0))return;
            var scale:Number=Math.max(1280/w,720/h);target._xscale=target._yscale=100*scale;
            target._x=(1280-w*scale)/2-b.xMin*scale;target._y=(720-h*scale)/2-b.yMin*scale;self.worldReady=true;
        };
        listener.onLoadError=function():Void {self.worldReady=false;};loader.addListener(listener);
        loader.loadClip("Ouroboros/concepts-v2/main-world-r62.png",world);
        // One clean world owner: no masked screenshot can leak a dormant Load border.
        makePlaque();OuroborosWaterRestore70.attachMain(backdrop);
    }
    function surface(panel:MovieClip,w:Number,h:Number):Void {
        var state:Object=panel.__OuroborosConceptSurface62;
        if(state!=undefined&&state.w==w&&state.h==h)return;
        if(state!=undefined&&OuroborosTheme.clip(state.holder))state.holder.removeMovieClip();
        var holder:MovieClip=panel.createEmptyMovieClip("__OuroborosMainSurface61",-16384);holder.__OuroborosPanelSurface=true;owner.live.passive(holder);
        // Confirmation-based preferences are a separate component, with their
        // own sculpted corner/crown design rather than the Main Load rim.
        // Preferences share the prompt's complete ground and silver frame.
        // Retire the former source plaque instead of stacking its old corners.
        OuroborosConceptArt62.attach(holder,"12_Confirmation",[489,284,691,308],{x:0,y:0,w:w,h:h},[[489,284,691,308]],[]);
        panel.__OuroborosConceptSurface62={holder:holder,w:w,h:h};
        if(OuroborosTheme.clip(panel.PanelFrame_mc))panel.PanelFrame_mc._visible=false;
    }
    function loadChrome79():Array {return [[[538.537201,234.279234],[539.716267,232.510081],[540.895334,231.330645],[542.074401,229.561492],[545.611602,226.023185],[546.790668,224.254032],[550.327869,220.715726],[551.506936,220.126008],[553.865069,217.767137],[555.044136,217.177419],[556.223203,215.997984],[557.40227,215.408266],[558.581337,214.228831],[559.760404,214.228831],[560.93947,213.639113],[570.372005,213.639113],[571.551072,213.049395],[589.237074,213.049395],[590.416141,212.459677],[608.102144,212.459677],[609.281211,211.86996],[644.653216,211.86996],[645.832282,211.280242],[663.518285,211.280242],[664.697352,210.690524],[714.218159,210.690524],[715.397226,210.100806],[828.587642,210.100806],[829.766709,209.511089],[834.482976,209.511089],[835.662043,210.100806],[855.706179,210.100806],[856.885246,209.511089],[858.064313,209.511089],[859.24338,210.100806],[862.78058,210.100806],[863.959647,209.511089],[865.138714,209.511089],[866.317781,210.100806],[868.675914,210.100806],[869.854981,209.511089],[894.615385,209.511089],[895.794451,208.921371],[906.406053,208.921371],[907.58512,208.331653],[917.017654,208.331653],[918.196721,207.741935],[926.450189,207.741935],[927.629256,207.152218],[929.98739,207.152218],[931.166456,206.5625],[934.703657,206.5625],[935.882724,205.972782],[940.598991,205.972782],[941.778058,205.383065],[944.136192,205.383065],[945.315259,204.793347],[948.852459,204.793347],[951.210593,203.613911],[953.568726,203.613911],[954.747793,203.024194],[957.105927,203.024194],[958.284994,202.434476],[959.464061,202.434476],[960.643127,201.844758],[961.822194,201.844758],[963.001261,201.25504],[964.180328,201.25504],[965.359395,200.665323],[966.538462,200.665323],[968.896595,199.485887],[970.075662,199.485887],[973.612863,197.716734],[974.791929,197.716734],[990.119798,190.050403],[991.298865,187.691532],[992.477932,185.922379],[998.373266,180.025202],[999.552333,178.256048],[1000.7314,177.076613],[1004.2686,170.0],[1004.858134,170.0],[1006.626734,173.538306],[1007.805801,176.486895],[1008.984868,178.845766],[1011.343001,181.204637],[1013.701135,182.384073],[1017.238335,185.922379],[1018.417402,188.28125],[1019.596469,190.050403],[1026.67087,193.58871],[1027.849937,193.58871],[1033.745271,196.537298],[1034.924338,196.537298],[1038.461538,198.306452],[1039.640605,198.306452],[1041.998739,199.485887],[1043.177806,199.485887],[1044.356873,200.075605],[1045.535939,200.075605],[1046.715006,200.665323],[1047.894073,200.665323],[1049.07314,201.25504],[1050.252207,201.25504],[1051.431274,201.844758],[1052.61034,201.844758],[1053.789407,202.434476],[1054.968474,202.434476],[1056.147541,203.024194],[1057.326608,203.024194],[1058.505675,203.613911],[1059.684741,203.613911],[1060.863808,204.203629],[1063.221942,204.203629],[1064.401009,204.793347],[1066.759142,204.793347],[1067.938209,205.383065],[1070.296343,205.383065],[1071.47541,205.972782],[1075.01261,205.972782],[1076.191677,206.5625],[1079.728878,206.5625],[1080.907945,207.152218],[1085.624212,207.152218],[1086.803279,207.741935],[1091.519546,207.741935],[1092.698613,208.331653],[1106.847415,208.331653],[1108.026482,208.921371],[1118.638083,208.921371],[1119.81715,209.511089],[1152.831021,209.511089],[1154.010088,210.100806],[1163.442623,210.100806],[1164.62169,209.511089],[1170.517024,209.511089],[1171.696091,210.100806],[1182.307692,210.100806],[1183.486759,209.511089],[1184.665826,209.511089],[1185.844893,210.100806],[1295.498108,210.100806],[1296.677175,210.690524],[1330.870113,210.690524],[1332.04918,211.280242],[1363.883985,211.280242],[1365.063052,211.86996],[1394.539723,211.86996],[1395.718789,212.459677],[1416.941992,212.459677],[1418.121059,213.049395],[1433.448928,213.049395],[1434.627995,213.639113],[1441.702396,213.639113],[1444.06053,214.818548],[1446.418663,217.177419],[1447.59773,217.767137],[1451.134931,221.305444],[1452.313997,221.895161],[1453.493064,223.664315],[1459.388398,229.561492],[1460.567465,231.330645],[1465.283733,236.048387],[1467.052333,236.048387],[1467.052333,251.381048],[1458.209332,249.611895],[1438.754729,221.895161],[1092.698613,217.177419],[1056.737074,212.459677],[1029.029004,204.793347],[1019.596469,212.459677],[1005.447667,227.202621],[994.836066,214.818548],[987.172131,205.972782],[960.053594,210.100806],[924.681589,214.818548],[869.854981,217.767137],[561.529004,221.305444],[546.790668,240.766129],[546.790668,251.970766],[538.537201,251.970766]],[[546.790668,236.638105],[559.17087,223.074597],[612.818411,220.715726],[600.438209,228.382056],[593.363808,235.458669],[581.57314,241.355847],[570.961538,244.894153],[560.93947,252.560484],[553.275536,261.995968],[546.201135,274.38004]],[[537.358134,248.43246],[545.611602,248.43246],[545.611602,726.103831],[537.358134,726.103831]],[[1458.798865,247.842742],[1467.052333,247.842742],[1467.052333,726.103831],[1458.798865,726.103831]],[[545.022068,697.207661],[553.275536,713.13004],[562.708071,723.155242],[576.856873,729.642137],[588.058008,739.077621],[610.460277,747.923387],[563.297604,748.513105],[549.738335,739.077621],[544.432535,726.693548]],[[538.537201,723.155242],[545.611602,726.103831],[552.686003,737.898185],[562.118537,746.743952],[1443.470996,746.743952],[1453.493064,738.487903],[1461.156999,724.924395],[1467.052333,723.74496],[1465.873266,734.949597],[1457.030265,746.743952],[1445.82913,753.820565],[557.991803,753.820565],[546.790668,746.743952],[538.537201,734.949597]],[[545.611602,259.047379],[1458.798865,259.047379],[1458.798865,263.175403],[545.611602,263.175403]],[[545.611602,700.15625],[1458.209332,700.15625],[1458.209332,704.873992],[545.611602,704.873992]],[[1458.798865,274.38004],[1451.724464,261.995968],[1444.06053,252.560484],[1434.038462,244.894153],[1423.42686,241.355847],[1411.636192,235.458669],[1404.561791,228.382056],[1392.181589,220.715726],[1445.82913,223.074597],[1458.209332,236.638105]],[[1460.567465,726.693548],[1455.261665,739.077621],[1441.702396,748.513105],[1394.539723,747.923387],[1416.941992,739.077621],[1428.143127,729.642137],[1442.291929,723.155242],[1451.724464,713.13004],[1459.977932,697.207661]]];}
    function loadOuter79():Array {return [[538.537201,233.689516],[539.716267,231.920363],[540.895334,230.740927],[542.074401,228.971774],[545.611602,225.433468],[546.790668,223.664315],[550.327869,220.126008],[551.506936,219.53629],[553.865069,217.177419],[555.044136,216.587702],[556.223203,215.408266],[557.40227,214.818548],[558.581337,213.639113],[559.760404,213.639113],[560.93947,213.049395],[570.372005,213.049395],[571.551072,212.459677],[589.237074,212.459677],[590.416141,211.86996],[608.102144,211.86996],[609.281211,211.280242],[644.653216,211.280242],[645.832282,210.690524],[663.518285,210.690524],[664.697352,210.100806],[714.218159,210.100806],[715.397226,209.511089],[828.587642,209.511089],[829.766709,208.921371],[834.482976,208.921371],[835.662043,209.511089],[855.706179,209.511089],[856.885246,208.921371],[858.064313,208.921371],[859.24338,209.511089],[862.78058,209.511089],[863.959647,208.921371],[865.138714,208.921371],[866.317781,209.511089],[868.675914,209.511089],[869.854981,208.921371],[894.615385,208.921371],[895.794451,208.331653],[906.406053,208.331653],[907.58512,207.741935],[917.017654,207.741935],[918.196721,207.152218],[926.450189,207.152218],[927.629256,206.5625],[929.98739,206.5625],[931.166456,205.972782],[934.703657,205.972782],[935.882724,205.383065],[940.598991,205.383065],[941.778058,204.793347],[944.136192,204.793347],[945.315259,204.203629],[948.852459,204.203629],[951.210593,203.024194],[953.568726,203.024194],[954.747793,202.434476],[957.105927,202.434476],[958.284994,201.844758],[959.464061,201.844758],[960.643127,201.25504],[961.822194,201.25504],[963.001261,200.665323],[964.180328,200.665323],[965.359395,200.075605],[966.538462,200.075605],[968.896595,198.896169],[970.075662,198.896169],[973.612863,197.127016],[974.791929,197.127016],[990.119798,189.460685],[991.298865,187.101815],[992.477932,185.332661],[998.373266,179.435484],[999.552333,177.666331],[1000.7314,176.486895],[1004.2686,170.0],[1004.858134,170.0],[1006.626734,172.948589],[1007.805801,175.897177],[1008.984868,178.256048],[1011.343001,180.614919],[1013.701135,181.794355],[1017.238335,185.332661],[1018.417402,187.691532],[1019.596469,189.460685],[1026.67087,192.998992],[1027.849937,192.998992],[1033.745271,195.947581],[1034.924338,195.947581],[1038.461538,197.716734],[1039.640605,197.716734],[1041.998739,198.896169],[1043.177806,198.896169],[1044.356873,199.485887],[1045.535939,199.485887],[1046.715006,200.075605],[1047.894073,200.075605],[1049.07314,200.665323],[1050.252207,200.665323],[1051.431274,201.25504],[1052.61034,201.25504],[1053.789407,201.844758],[1054.968474,201.844758],[1056.147541,202.434476],[1057.326608,202.434476],[1058.505675,203.024194],[1059.684741,203.024194],[1060.863808,203.613911],[1063.221942,203.613911],[1064.401009,204.203629],[1066.759142,204.203629],[1067.938209,204.793347],[1070.296343,204.793347],[1071.47541,205.383065],[1075.01261,205.383065],[1076.191677,205.972782],[1079.728878,205.972782],[1080.907945,206.5625],[1085.624212,206.5625],[1086.803279,207.152218],[1091.519546,207.152218],[1092.698613,207.741935],[1106.847415,207.741935],[1108.026482,208.331653],[1118.638083,208.331653],[1119.81715,208.921371],[1152.831021,208.921371],[1154.010088,209.511089],[1163.442623,209.511089],[1164.62169,208.921371],[1170.517024,208.921371],[1171.696091,209.511089],[1182.307692,209.511089],[1183.486759,208.921371],[1184.665826,208.921371],[1185.844893,209.511089],[1295.498108,209.511089],[1296.677175,210.100806],[1330.870113,210.100806],[1332.04918,210.690524],[1363.883985,210.690524],[1365.063052,211.280242],[1394.539723,211.280242],[1395.718789,211.86996],[1416.941992,211.86996],[1418.121059,212.459677],[1433.448928,212.459677],[1434.627995,213.049395],[1441.702396,213.049395],[1444.06053,214.228831],[1446.418663,216.587702],[1447.59773,217.177419],[1451.134931,220.715726],[1452.313997,221.305444],[1453.493064,223.074597],[1459.388398,228.971774],[1460.567465,230.740927],[1465.283733,235.458669],[1467.052333,235.458669],[1467.641866,251.381048],[1467.641866,726.103831],[1466.462799,735.539315],[1457.619798,747.333669],[1445.82913,754.410282],[557.991803,754.410282],[546.201135,747.333669],[537.947667,735.539315],[536.7686,726.103831],[536.7686,248.43246],[537.947667,237.81754]];}
    function loadGround79(parent:MovieClip):Void {
        var ground:MovieClip=parent.createEmptyMovieClip("LoadGround79",parent.getNextHighestDepth());
        owner.live.passive(ground);
        OuroborosConceptArt62.material(ground,{x:0,y:0,w:935*SCALE,h:785*SCALE});
        var boundary:MovieClip=parent.createEmptyMovieClip("LoadBoundary79",parent.getNextHighestDepth());
        owner.live.passive(boundary);boundary.beginFill(0xFFFFFF,100);
        var shape:Array=loadOuter79();
        for(var i:Number=0;i<shape.length;++i){
            var x:Number=(shape[i][0]-535)*SCALE;
            var y:Number=(shape[i][1]-170+(shape[i][1]>=698?200:0))*SCALE;
            if(i==0)boundary.moveTo(x,y);else boundary.lineTo(x,y);
        }
        boundary.endFill();ground.setMask(boundary);
    }
    function loadSurface(panel:MovieClip):Void {
        var heading:TextField=textIn(panel.ListHeading_mc,0),literal:Boolean=panel.ListHeading_mc._currentframe==2||(OuroborosTheme.text(heading)&&heading.text.toUpperCase()=="LOAD GAME");
        var characters:Boolean=panel.ListHeading_mc._currentframe==1||(OuroborosTheme.text(heading)&&heading.text.toUpperCase().indexOf("CHARACTER")>=0);var state:String=characters?"characters":literal?"load":"other";
        if(OuroborosTheme.clip(panel.__ConceptLoad62)){panel.__ConceptLoad62.__state63=state;return;}
        if(OuroborosTheme.clip(panel.__ConceptLoad62))panel.__ConceptLoad62.removeMovieClip();
        var h:MovieClip=panel.createEmptyMovieClip("__ConceptLoad62",-16384);owner.live.passive(h);h.__OuroborosPanelSurface=true;h.__OuroborosStationaryFrame79=true;h.__state63=state;
        // The RGB reference supplies only measured positive metal polygons.
        // Existing game text, save rows, screenshot and actions remain live.
        loadGround79(h);var keep:Array=loadChrome79();
        OuroborosConceptArt62.attach(h,"silver-main-load-r79",[535,170,935,528],{x:0,y:0,w:935*SCALE,h:528*SCALE},[],keep);
        OuroborosConceptArt62.attach(h,"silver-main-load-r79",[535,420,22,200],{x:0,y:528*SCALE,w:22*SCALE,h:200*SCALE},[],keep);
        OuroborosConceptArt62.attach(h,"silver-main-load-r79",[1448,420,22,200],{x:913*SCALE,y:528*SCALE,w:22*SCALE,h:200*SCALE},[],keep);
        var track:MovieClip=h.createEmptyMovieClip("ContinuousTrack75",h.getNextHighestDepth());OuroborosConceptArt62.passive(track);
        track.lineStyle(4*SCALE,0x333A40,100);track.moveTo(505*SCALE,42*SCALE);track.lineTo(505*SCALE,645*SCALE);
        track.lineStyle(SCALE,0x9EA5AA,100);track.moveTo(504*SCALE,42*SCALE);track.lineTo(504*SCALE,645*SCALE);
        OuroborosConceptArt62.attach(h,"silver-main-load-r79",[535,698,935,57],{x:0,y:728*SCALE,w:935*SCALE,h:57*SCALE},[],keep);
        if(OuroborosTheme.text(heading))heading._alpha=100;
        if(OuroborosTheme.clip(panel.PanelFrame_mc))panel.PanelFrame_mc._visible=false;
    }
    function metadata(panel:MovieClip):Void {
        var info:MovieClip=panel.PlayerInfoText;if(!OuroborosTheme.clip(info))return;
        move(info,1100*SCALE,403*SCALE,1);
        if(!OuroborosTheme.text(info.__ConceptCharacter62)){
            info.createTextField("__ConceptCharacter62",info.getNextHighestDepth(),0,0,125*SCALE,30*SCALE);
            info.__ConceptCharacter62.text="Character";
        }
        field(info.__ConceptCharacter62,0,0,125*SCALE,30*SCALE,22*SCALE);info.__ConceptCharacter62._alpha=0;
        field(info.textField,137*SCALE,0,200*SCALE,30*SCALE,22*SCALE);scrollLine(info.textField,true);
        if(OuroborosTheme.clip(info.PlayerNameRule_mc))info.PlayerNameRule_mc._visible=false;
        var labels:Array=["LabelRACE","LabelLEVEL","LabelPLAYTIME","LabelDATE","LabelLOCATION"];
        var values:Array=["RaceText","LevelValueText","PlayTimeText","DateText","LocationText"];
        for(var i:Number=0;i<5;++i){
            field(info[labels[i]],0,(31+i*30)*SCALE,125*SCALE,30*SCALE,22*SCALE);
            field(info[values[i]],137*SCALE,(31+i*30)*SCALE,200*SCALE,30*SCALE,22*SCALE);scrollLine(info[values[i]],true);
            if(OuroborosTheme.text(info[labels[i]])){info[labels[i]]._alpha=0;var s:TextFormat=info[labels[i]].getTextFormat();s.italic=true;s.color=0xB8AD97;info[labels[i]].setTextFormat(s);}
        }
    }
    function scrollLine(text:TextField,selected:Boolean):Void {
        if(!OuroborosTheme.text(text))return;
        if(text.__ConceptScrollText62!=text.text){text.__ConceptScrollText62=text.text;text.__ConceptScrollStart62=getTimer();text.hscroll=0;}
        if(!selected||!(text.maxhscroll>0)){text.hscroll=0;return;}
        var elapsed:Number=(getTimer()-Number(text.__ConceptScrollStart62))%9000;
        var progress:Number=Math.max(0,Math.min(1,(elapsed-1800)/5200));text.hscroll=Math.round(text.maxhscroll*progress);
    }
    function prepareSaveList(list:MovieClip):Void {
        if(!OuroborosTheme.clip(list))return;
        move(list,557*SCALE,211*SCALE,1);
        if(list.__ConceptSixRows69&&Number(list.maxEntries)==6)return;list.__ConceptSixRows69=true;
        if(OuroborosTheme.clip(list.border)){list.border._width=462*SCALE;list.border._height=603*SCALE;list.border._alpha=0;}
        if(typeof(list.fListHeight)=="number")list.fListHeight=603*SCALE;
        // These are verified public accessors of the supplied BSScrollingList.
        list.textOption="None";list.maxEntries=6;
        if(typeof(list.UpdateList)=="function")list.UpdateList();
    }
    function saveScrollbar(panel:MovieClip,list:MovieClip):Void {
        var surface:MovieClip=panel.__ConceptLoad62;if(!OuroborosTheme.clip(surface)||!OuroborosTheme.clip(list))return;
        if(OuroborosTheme.clip(list.scrollbar))list.scrollbar._alpha=0;
        var thumb:MovieClip=surface.__thumb63;
        if(!OuroborosTheme.clip(thumb))thumb=surface.__thumb63=OuroborosConceptArt62.attach(surface,"01_Main_Menu_Load",[1034,314,10,106],{x:499*SCALE,y:144*SCALE,w:10*SCALE,h:106*SCALE},[],[]);
        var count:Number=list.entryList instanceof Array?list.entryList.length:0,max:Number=Math.max(0,count-6),offset:Number=list.scrollPosition;
        if(isNaN(offset))offset=0;thumb._y=(144+(max?Math.max(0,Math.min(1,offset/max)):0  )*453)*SCALE;
    }
    function saveRows(list:MovieClip):Void {
        if(!OuroborosTheme.clip(list)||typeof(list.GetClipByIndex)!="function")return;
        var count:Number=Number(list.maxEntries);if(!(count>0))count=16;count=Math.min(count,64);
        for(var i:Number=0;i<count;++i){
            var row:MovieClip=list.GetClipByIndex(i);if(!OuroborosTheme.clip(row))continue;
            move(row,557*SCALE,(211+i*100)*SCALE,1);
            var selected:Boolean=Number(row.itemIndex)==Number(list.selectedIndex);
            if(!OuroborosTheme.clip(row.__ConceptSaveRing63))row.__ConceptSaveRing63=OuroborosConceptArt62.attach(row,"01_Main_Menu_Load",[557,291,462,103],{x:0,y:0,w:462*SCALE,h:103*SCALE},[[570,304,435,77]],[[[557,308],[570,292],[1000,292],[1019,308],[1019,377],[1000,394],[570,394],[557,377]]]);
            row.__ConceptSaveRing63._visible=selected;
            if(OuroborosTheme.clip(row.SelectionHighlight_mc))row.SelectionHighlight_mc._alpha=0;
            var number:TextField=row.SaveNumber;
            if(OuroborosTheme.text(number))field(number,177*SCALE,10*SCALE,52*SCALE,31*SCALE,24*SCALE);

            // Existing text/data owns selection. An optional native save-view
            // provider may supply a real thumbnail URL; no invented image is
            // substituted when the game exposes only the selected capture.
            var data:Object=row.entry;if(data==undefined)data=row.data;
            var index:Number=Number(row.itemIndex);if(data==undefined&&list.entryList instanceof Array&&!isNaN(index))data=list.entryList[index];
            var text:TextField=row.textField,sy:Number=1;
            if(OuroborosTheme.text(text)){
                var p:Object={x:0,y:0},q:Object={x:0,y:1};row.localToGlobal(p);row.localToGlobal(q);owner.host.globalToLocal(p);owner.host.globalToLocal(q);
                sy=Math.sqrt((q.x-p.x)*(q.x-p.x)+(q.y-p.y)*(q.y-p.y));if(!(sy>0))sy=1;
                field(text,234*SCALE/sy,10*SCALE/sy,220*SCALE/sy,80*SCALE/sy,22*SCALE/sy);
                text.wordWrap=true;text.multiline=true;text.hscroll=0;
            }
            if(data!=undefined&&typeof(data.ouroborosThumbnail)=="string"&&data.ouroborosThumbnail!=""){
                if(row.__ConceptThumbnail62!=data.ouroborosThumbnail){
                    var thumb:MovieClip=row.__ConceptSaveThumb62;
                    if(!OuroborosTheme.clip(thumb))thumb=row.createEmptyMovieClip("__ConceptSaveThumb62",row.getNextHighestDepth());
                    owner.live.passive(thumb);var loader:MovieClipLoader=new MovieClipLoader(),listener:Object={};
                    var s:Number=SCALE/sy;
                    listener.onLoadInit=function(target:MovieClip):Void {var b:Object=target.getBounds(target),w:Number=b.xMax-b.xMin,h:Number=b.yMax-b.yMin;if(!(w>0&&h>0))return;var k:Number=Math.min(145*s/w,75*s/h);target._xscale=target._yscale=100*k;target._x=13*s+(145*s-w*k)/2-b.xMin*k;target._y=13*s+(75*s-h*k)/2-b.yMin*k;};
                    row.__ConceptThumbnailLoader62=loader;row.__ConceptThumbnailListener62=listener;loader.addListener(listener);loader.loadClip(data.ouroborosThumbnail,thumb);row.__ConceptThumbnail62=data.ouroborosThumbnail;
                }
            }
        }
    }
    function savePanel(menu:MovieClip):Void {
        var panel:MovieClip=menu.SaveLoadPanel_mc;if(!OuroborosTheme.clip(panel))return;
        move(panel,535*SCALE,90*SCALE,1);loadSurface(panel);
        prepareSaveList(panel.List_mc);saveRows(panel.List_mc);saveScrollbar(panel,panel.List_mc);
        var imageBox:Object=R(1080,212,360,177);
        contain(panel.ScreenshotHolder,imageBox,{xMin:-1.74256897,xMax:350.25636292,yMin:-.98019409,yMax:197.01901245},.5,.5);
        contain(panel.ScreenShotRect_mc,imageBox,{xMin:337,xMax:655,yMin:88,yMax:269},.5,.5);
        metadata(panel);
        contain(panel.ListHeading_mc,R(884,141,252,37),{xMin:0,xMax:305,yMin:0,yMax:41},.5,.5);
        var title:TextField=textIn(panel.ListHeading_mc,0);if(OuroborosTheme.text(title))title._alpha=100;
        if(OuroborosTheme.clip(panel.ListHeadingRule_mc))panel.ListHeadingRule_mc._visible=false;
        contain(panel.ContinuePrompt_mc,R(557,211,462,270),undefined,0,0);
        contain(panel.LoadPrompt_mc,R(557,211,462,270),undefined,0,0);
        contain(panel.ContinueButtons_mc,R(557,740,462,57),undefined,0,0);
        if(OuroborosTheme.text(panel.CharacterInstructionText)){
            var p:Object={x:1080*SCALE,y:250*SCALE};owner.host.localToGlobal(p);panel.globalToLocal(p);
            field(panel.CharacterInstructionText,p.x,p.y,360*SCALE,230*SCALE,22*SCALE);
            panel.CharacterInstructionText.wordWrap=true;panel.CharacterInstructionText.multiline=true;
        }
        var names:Array=["SelectGamepadButton","SelectMouseButton","BackGamepadButton","BackMouseButton"];
        var xs:Array=[772,772,939,939];
        for(var i:Number=0;i<names.length;++i)move(panel[names[i]],xs[i]*SCALE,846*SCALE,.9);
        move(panel.CharacterSelectionHint_mc,1097*SCALE,846*SCALE,.88);
        move(menu.DeleteButton,1320*SCALE,846*SCALE,.85);move(menu.DeleteMouseButton,1320*SCALE,846*SCALE,.85);
    }
    function settingsPanel(menu:MovieClip):Void {
        var panel:MovieClip=menu.SettingsPanel_mc;if(!OuroborosTheme.clip(panel))return;
        var scale:Number=935*SCALE/1152;move(panel,535*SCALE,170*SCALE,scale);surface(panel,1152,585*SCALE/scale);
        var depths:Array=[106,110,114,116,118,119],xs:Array=[610,835,610,835,1080,1080];
        for(var i:Number=0;i<depths.length;++i)move(placed(panel,depths[i]),xs[i]*SCALE,726*SCALE,.9);
    }
    function tick(menu:MovieClip,show:Boolean):Void {
        worldBackdrop();if(OuroborosTheme.clip(plaque))plaque._visible=show;
        if(worldReady){var old=placed(owner.host,1);if(old!=backdrop&&OuroborosTheme.clip(old))old._visible=false;}
        if(OuroborosTheme.clip(menu.FooterRule_mc))menu.FooterRule_mc._visible=false;
        if(OuroborosTheme.clip(menu.FooterLowerRule_mc))menu.FooterLowerRule_mc._visible=false;
        savePanel(menu);settingsPanel(menu);
    }
}
