/* R62 world menus. Measured concept chrome is composed around the existing
   live controls; illustrated browser fixtures are never native game models. */
(()=>{'use strict';
const D=document,$=id=>D.getElementById(id),K=1536/1672,C=1280/1672;
const A=()=>window.OuroborosConcept62;
const q=(s,r=D)=>r.querySelector(s),qa=(s,r=D)=>[...r.querySelectorAll(s)];
const seen=new WeakMap();let queued=false,lastRoute='',seeded=false;
function set(n,p,v){if(n&&n.style.getPropertyValue(p)!==String(v))n.style.setProperty(p,String(v),'important');}
function box(n,r,k=K){if(!n)return;set(n,'position','absolute');for(const[p,v]of [['left',r[0]],['top',r[1]],['width',r[2]],['height',r[3]]])set(n,p,v*k+'px');set(n,'margin','0');set(n,'transform','none');set(n,'inset','auto');for(const[p,v]of [['left',r[0]],['top',r[1]],['width',r[2]],['height',r[3]]])set(n,p,v*k+'px');return n;}
function type(n,size,line=1.2){if(!n)return;set(n,'font-family','var(--concept62-type)');set(n,'font-size',size+'px');set(n,'line-height',typeof line==='number'?String(line):line);set(n,'font-weight','400');set(n,'letter-spacing','0');set(n,'color','var(--concept62-ink)');}
function text(n,value){if(n&&n.textContent!==value)n.textContent=value;}
function make(parent,id,cls=''){let n=$(id);if(!n){n=D.createElement('div');n.id=id;n.className=cls;parent.append(n);}return n;}
const legacy='.modern-metal,.book-frame-canvas,.book-material-canvas,.component-book64,.reference-frame37,.perimeter46,.fit52-layer,.magic42-frame,.concept-frame43,.frame34,.selection48-border,.control47-frame,.focus-halo-r27,.magic42-surface,.menu-skin,.surface47,.book59-surface,.pause-skin,.pause-frame44,.pause-footer44,.ornate-border22,.water-caustics37';
function clean(n){if(!n)return;n.dataset.concept62='world';for(const e of qa(legacy,n))set(e,'display','none');set(n,'border','0');set(n,'border-image','none');set(n,'box-shadow','none');}
function art(n,scene,rect,holes=[],keep,key='world-chrome'){if(!n||!A())return;clean(n);const svg=A().art(n,{scene,rect,holes,keep,key});set(svg,'z-index','1');set(svg,'display','block');return svg;}
function material(n){if(!n)return;A().surface(n);set(n,'isolation','isolate');}
function shapedMaterial(n,r,poly){let g=q(':scope>.concept62-shaped-ground',n);if(!g){g=D.createElement('div');g.className='concept62-shaped-ground';n.prepend(g);}set(n,'background','none');set(g,'position','absolute');set(g,'inset','0');set(g,'width','100%');set(g,'height','100%');set(g,'pointer-events','none');set(g,'z-index','0');material(g);set(g,'clip-path','polygon('+poly.map(p=>((p[0]-r[0])/r[2]*100)+'% '+((p[1]-r[1])/r[3]*100)+'%').join(',')+')');}
function ring(r,i=9,c=45){const[x,y,w,h]=r;return [[x,y,w,i],[x,y+h-i,w,i],[x,y+i,i,h-2*i],[x+w-i,y+i,i,h-2*i],[[x,y],[x+c,y],[x,y+c]],[[x+w,y],[x+w-c,y],[x+w,y+c]],[[x,y+h],[x+c,y+h],[x,y+h-c]],[[x+w,y+h],[x+w-c,y+h],[x+w,y+h-c]]];}
function sourceIcon(host,scene,rect,key='world-icon'){if(!host)return;set(host,'background','none');art(host,scene,rect,[],undefined,key);}
// Shared with MAGIC_PREVIEW73 in the native chrome generator. This traces the
// inner arch; no live model/background can cover its raised silver surface.
const GLYPHS78={"schools":[{"rect":[111,177,53,55],"keep":[[[139,179],[142,181],[142,185],[143,185],[143,188],[144,188],[144,196],[143,196],[142,200],[139,203],[136,202],[131,207],[132,209],[129,212],[129,219],[130,219],[130,220],[130,221],[132,222],[132,221],[132,220],[130,218],[131,212],[139,204],[140,204],[141,204],[142,201],[145,199],[145,196],[146,196],[146,193],[147,193],[147,189],[148,189],[149,186],[152,187],[152,188],[151,188],[151,200],[150,200],[147,208],[150,211],[150,214],[152,215],[152,206],[153,206],[153,202],[154,202],[154,197],[155,197],[156,194],[157,194],[158,194],[158,195],[159,195],[158,202],[159,202],[159,205],[161,207],[161,210],[159,211],[159,215],[158,215],[157,219],[154,222],[153,222],[152,222],[151,224],[146,225],[143,228],[142,231],[138,232],[136,230],[136,229],[136,228],[135,228],[134,228],[134,227],[124,223],[121,220],[121,219],[121,218],[119,217],[119,214],[118,214],[117,207],[118,207],[118,206],[118,205],[120,203],[120,197],[122,196],[124,198],[124,205],[123,205],[123,215],[124,215],[124,209],[125,209],[125,205],[126,205],[126,202],[127,202],[127,199],[128,199],[128,191],[127,191],[126,187],[128,186],[131,189],[132,194],[133,194],[133,195],[133,196],[132,196],[132,199],[133,199],[133,198],[133,197],[134,197],[134,196],[134,195],[136,193],[136,183],[137,183],[137,182],[137,181]]]},{"rect":[113,246,49,51],"keep":[[[136,247],[137,247],[138,247],[139,250],[146,256],[146,257],[146,258],[145,258],[145,267],[146,267],[146,276],[147,276],[147,280],[148,280],[148,286],[157,294],[156,296],[155,296],[154,296],[152,294],[150,295],[148,292],[146,294],[145,294],[144,294],[144,293],[128,293],[128,292],[127,292],[124,296],[123,296],[122,296],[122,295],[119,296],[119,295],[118,295],[118,294],[118,293],[125,286],[126,286],[127,286],[125,283],[126,283],[126,275],[127,275],[127,267],[128,267],[128,256],[135,250]]]},{"rect":[110,313,55,54],"keep":[[[124,317],[134,319],[135,321],[140,321],[141,319],[144,319],[144,318],[155,318],[160,323],[160,332],[152,340],[151,340],[150,340],[149,337],[152,334],[153,334],[154,334],[154,333],[154,332],[156,330],[156,329],[156,328],[155,328],[156,326],[152,325],[152,324],[144,326],[145,332],[141,333],[140,336],[143,337],[143,336],[143,335],[146,334],[146,335],[147,335],[147,339],[144,340],[144,341],[144,342],[143,342],[141,357],[140,357],[140,360],[139,360],[138,363],[135,361],[133,352],[132,352],[132,351],[132,350],[131,350],[131,349],[131,348],[129,346],[129,343],[128,343],[128,335],[130,334],[132,337],[133,337],[134,337],[134,334],[129,332],[130,326],[129,326],[129,325],[125,325],[125,324],[119,326],[120,333],[126,338],[125,340],[119,338],[115,334],[115,333],[115,332],[114,332],[114,324],[119,319],[124,318]]]},{"rect":[104,375,68,53],"keep":[[[138,377],[140,378],[140,391],[144,391],[144,392],[145,392],[146,388],[151,383],[152,386],[151,386],[150,390],[148,391],[148,392],[148,393],[153,395],[153,394],[153,393],[157,389],[158,389],[159,389],[160,391],[157,393],[156,397],[160,398],[160,399],[163,399],[163,400],[166,400],[168,402],[167,404],[158,405],[157,407],[152,409],[155,412],[154,415],[150,411],[147,411],[147,412],[144,412],[144,413],[140,413],[141,415],[140,415],[140,424],[139,424],[139,425],[137,424],[137,419],[136,419],[136,414],[137,414],[137,413],[129,412],[129,411],[126,410],[126,413],[122,416],[121,413],[122,413],[122,412],[122,411],[124,409],[121,408],[120,406],[119,406],[118,406],[117,404],[110,404],[110,403],[109,403],[111,400],[117,399],[117,398],[118,398],[119,398],[121,396],[116,391],[117,389],[118,389],[119,389],[123,394],[128,393],[126,388],[125,388],[125,387],[125,386],[124,386],[125,382],[129,386],[131,392],[132,392],[132,391],[137,391],[137,390],[136,390],[136,379]],[[132,385],[135,387],[134,389],[131,388]],[[133,413],[134,415],[131,418],[130,414]]]},{"rect":[101,439,73,54],"keep":[[[137,442],[140,443],[140,448],[139,448],[139,449],[140,449],[141,449],[143,451],[143,457],[141,459],[138,459],[138,460],[133,457],[132,453],[133,453],[134,450],[133,450],[132,450],[130,448],[130,447],[130,446],[132,445],[135,449],[136,449],[137,449],[137,448],[136,448],[136,443],[137,443]],[[144,445],[146,446],[146,447],[146,448],[143,450],[142,447]],[[105,449],[106,449],[107,449],[109,452],[115,453],[115,454],[130,455],[131,459],[135,460],[135,461],[141,461],[141,460],[145,459],[145,458],[145,457],[147,455],[161,454],[161,453],[168,452],[169,450],[170,450],[171,450],[172,453],[169,456],[168,456],[167,456],[169,458],[169,459],[169,460],[164,462],[165,465],[163,467],[160,467],[160,468],[161,468],[160,470],[156,470],[155,473],[151,472],[151,473],[151,474],[148,475],[143,470],[145,480],[141,481],[140,489],[137,490],[135,482],[134,482],[134,479],[133,479],[133,480],[131,479],[133,470],[131,471],[131,472],[131,473],[129,475],[128,475],[127,475],[126,472],[121,473],[121,472],[120,472],[121,470],[118,471],[116,469],[117,467],[113,467],[111,465],[113,462],[109,462],[106,459],[108,457],[108,456],[108,455],[104,452]],[[127,450],[130,450],[131,453],[128,454],[126,452]],[[147,451],[150,451],[151,453],[147,454],[147,453],[146,453]]]},{"rect":[109,505,61,46],"keep":[[[136,510],[138,511],[138,514],[136,516],[136,522],[137,522],[138,528],[136,530],[132,529],[132,530],[133,530],[132,532],[127,533],[126,535],[125,535],[124,535],[115,544],[114,541],[116,540],[116,539],[116,538],[123,531],[124,531],[125,531],[127,528],[128,528],[129,528],[132,525],[132,522],[129,522],[129,523],[128,523],[127,523],[125,525],[122,525],[121,523],[124,522],[125,520],[126,520],[127,520],[128,518],[129,518],[130,518],[132,516],[132,515],[132,514]],[[153,511],[155,512],[155,515],[154,515],[154,518],[153,518],[154,522],[152,524],[153,527],[148,532],[147,532],[147,531],[144,532],[141,535],[141,536],[141,537],[138,539],[138,540],[138,541],[135,543],[134,540],[135,540],[136,536],[147,526],[147,525],[147,524],[146,524],[145,524],[144,522],[150,517],[150,516],[150,515],[151,515],[151,514],[151,513]],[[164,514],[166,515],[166,518],[165,518],[165,521],[164,521],[164,527],[162,528],[160,533],[157,535],[157,536],[157,537],[150,543],[149,540],[152,538],[152,537],[152,536],[158,530],[158,529],[158,528],[156,529],[155,526],[160,522],[160,521],[160,520],[161,520],[161,519],[161,518],[162,518],[162,517],[162,516]]]},{"rect":[110,564,59,51],"keep":[[[135,569],[144,569],[151,576],[151,584],[150,584],[149,588],[147,589],[147,590],[147,591],[145,592],[144,599],[143,599],[143,600],[143,601],[144,601],[144,602],[144,603],[146,605],[147,605],[148,605],[148,606],[157,606],[160,603],[160,597],[157,594],[152,594],[152,595],[151,595],[151,596],[151,597],[153,595],[156,595],[159,598],[158,602],[155,605],[150,605],[147,602],[146,595],[147,595],[147,594],[147,593],[149,591],[155,589],[155,590],[159,590],[159,591],[160,591],[161,591],[163,593],[165,600],[163,602],[162,607],[159,610],[158,610],[157,610],[157,611],[149,611],[149,610],[145,609],[140,604],[140,603],[140,602],[137,599],[137,598],[137,597],[133,593],[129,593],[129,592],[121,593],[119,595],[119,596],[119,597],[118,597],[118,600],[119,600],[119,604],[121,606],[128,606],[128,605],[129,605],[130,605],[130,602],[128,604],[124,605],[124,604],[123,604],[122,604],[120,602],[120,598],[124,594],[131,595],[134,598],[134,599],[134,600],[135,600],[134,605],[132,606],[132,607],[132,608],[127,610],[127,611],[122,611],[122,610],[121,610],[120,610],[120,609],[119,609],[118,609],[116,607],[116,606],[116,605],[114,603],[114,596],[115,596],[115,595],[115,594],[120,589],[121,589],[122,589],[122,588],[140,589],[140,588],[143,588],[146,585],[147,579],[146,579],[146,576],[144,574],[135,574],[134,577],[133,577],[133,580],[134,580],[135,583],[140,583],[140,582],[141,582],[141,579],[140,579],[139,579],[138,582],[135,581],[135,577],[137,575],[143,575],[145,577],[145,583],[144,583],[144,584],[144,585],[142,587],[136,588],[136,587],[135,587],[134,587],[130,583],[129,575]]]},{"rect":[110,627,59,58],"keep":[[[138,631],[141,632],[141,637],[142,637],[143,645],[144,645],[144,646],[147,645],[153,639],[155,640],[155,641],[155,642],[145,652],[148,652],[150,650],[150,651],[154,651],[154,652],[164,653],[164,654],[165,654],[164,657],[145,657],[146,659],[149,659],[151,661],[151,662],[151,663],[153,664],[153,665],[153,666],[155,668],[154,670],[153,670],[152,670],[150,667],[149,667],[148,667],[148,666],[147,666],[148,664],[141,659],[141,665],[143,666],[143,669],[142,669],[142,673],[141,673],[141,678],[140,678],[140,679],[137,677],[137,673],[136,673],[136,668],[135,668],[136,660],[128,667],[127,670],[124,669],[125,666],[128,664],[128,663],[128,662],[132,658],[133,658],[134,658],[134,657],[114,657],[114,656],[113,656],[115,653],[121,653],[121,652],[125,652],[125,651],[131,650],[123,642],[123,641],[123,640],[125,639],[127,642],[128,642],[129,642],[130,644],[131,644],[132,644],[134,646]]]},{"rect":[110,691,59,59],"keep":[[[139,695],[142,698],[144,712],[149,707],[150,707],[151,707],[153,704],[156,705],[145,717],[146,717],[147,717],[149,715],[152,715],[152,716],[155,716],[155,717],[164,718],[166,720],[165,722],[145,722],[145,723],[149,724],[152,727],[152,728],[152,729],[155,732],[154,735],[149,731],[148,728],[146,729],[144,727],[144,726],[144,725],[141,723],[142,739],[141,739],[141,743],[140,743],[140,744],[138,743],[137,736],[136,736],[136,731],[135,731],[135,728],[136,728],[137,725],[136,725],[135,725],[134,728],[132,730],[131,730],[130,730],[130,731],[130,732],[128,734],[125,733],[126,730],[134,722],[115,722],[115,721],[114,721],[115,718],[121,718],[121,717],[126,717],[126,716],[132,715],[123,706],[124,704],[125,704],[126,704],[128,707],[129,707],[130,707],[135,712],[135,707],[136,707],[136,703],[137,703],[137,697]]]}],"skills":[{"rect":[39,169,42,38],"keep":[[[70,172],[71,172],[72,172],[73,175],[69,179],[69,180],[69,181],[58,191],[60,196],[58,197],[56,194],[53,194],[53,195],[53,196],[47,201],[45,199],[45,198],[45,197],[51,192],[49,187],[52,186],[54,188],[54,187],[54,186],[65,175],[69,174]]]},{"rect":[39,204,42,38],"keep":[[[57,210],[62,210],[63,212],[68,210],[69,212],[66,215],[69,216],[69,217],[72,216],[72,217],[73,217],[73,222],[72,222],[72,223],[72,224],[69,227],[64,228],[64,227],[63,227],[64,222],[61,220],[61,221],[61,222],[54,228],[54,229],[54,230],[50,233],[50,234],[50,235],[48,237],[45,237],[44,233],[58,219],[58,218],[58,217],[55,216],[55,212]]]},{"rect":[39,238,42,38],"keep":[[[47,245],[60,246],[60,247],[66,249],[67,251],[70,248],[71,248],[72,248],[73,251],[70,253],[70,254],[70,255],[74,259],[76,273],[73,274],[71,272],[71,265],[70,265],[70,261],[69,261],[67,256],[50,273],[49,273],[48,273],[47,271],[49,270],[49,269],[49,268],[52,267],[52,266],[52,265],[56,261],[57,261],[58,261],[64,255],[64,254],[64,253],[63,253],[62,253],[60,251],[57,251],[57,250],[48,250],[46,248]]]},{"rect":[39,272,42,38],"keep":[[[60,279],[61,279],[62,279],[63,281],[66,281],[66,282],[71,282],[73,284],[73,285],[72,285],[71,297],[70,297],[69,301],[65,305],[64,305],[63,305],[62,307],[59,307],[52,300],[52,299],[52,298],[51,298],[51,297],[51,296],[49,294],[49,286],[48,286],[49,283],[56,282],[56,281],[57,281],[58,281]]]},{"rect":[39,307,42,38],"keep":[[[53,321],[68,321],[68,322],[77,322],[77,323],[78,323],[72,329],[67,329],[67,330],[67,331],[65,332],[65,333],[66,333],[67,333],[70,336],[70,337],[70,338],[71,338],[70,340],[63,340],[63,339],[52,340],[52,339],[51,339],[51,338],[51,337],[55,334],[54,330],[47,329],[45,326],[42,325],[42,324],[42,323],[43,323],[43,322],[53,322]]]},{"rect":[39,342,42,38],"keep":[[[60,348],[62,350],[66,351],[69,354],[70,358],[71,358],[70,365],[71,365],[72,371],[69,372],[68,374],[67,374],[66,374],[65,376],[62,375],[63,367],[60,368],[58,366],[58,365],[58,364],[57,364],[56,364],[57,367],[58,367],[58,370],[59,370],[59,375],[58,375],[58,376],[57,376],[56,376],[54,373],[53,373],[52,373],[49,370],[51,356],[53,355],[53,354],[53,353],[55,351],[59,350]]]},{"rect":[39,376,42,38],"keep":[[[66,384],[70,385],[73,388],[73,389],[73,390],[74,390],[74,393],[71,396],[69,395],[69,404],[70,404],[71,408],[68,409],[68,410],[64,410],[64,411],[57,411],[57,410],[51,409],[50,406],[51,406],[51,403],[52,403],[52,395],[48,394],[47,390],[50,388],[51,385],[57,385],[58,387],[64,387]]]},{"rect":[39,410,42,38],"keep":[[[55,420],[60,421],[60,422],[63,422],[64,420],[67,420],[69,422],[69,423],[69,424],[66,427],[68,429],[69,429],[70,429],[73,432],[73,433],[73,434],[74,434],[74,439],[70,440],[70,441],[70,442],[67,445],[66,445],[65,445],[65,446],[55,446],[55,445],[52,445],[48,441],[49,433],[51,431],[52,431],[53,431],[54,429],[55,429],[56,429],[54,427],[54,423],[53,423]]]},{"rect":[39,445,42,38],"keep":[[[58,455],[64,455],[68,459],[68,465],[71,467],[71,479],[70,479],[70,480],[52,480],[50,478],[51,466],[53,465],[53,460]]]},{"rect":[39,480,42,38],"keep":[[[56,492],[67,492],[70,495],[71,495],[72,495],[74,498],[75,498],[76,498],[77,501],[74,504],[73,504],[72,504],[70,507],[65,508],[65,509],[54,508],[51,505],[50,505],[49,505],[45,500],[50,495],[51,495],[52,495],[53,493],[56,493]]]},{"rect":[39,514,42,38],"keep":[[[56,522],[65,522],[65,523],[66,523],[66,524],[66,525],[65,525],[65,532],[67,533],[67,534],[67,535],[73,541],[72,546],[70,548],[69,548],[68,548],[68,549],[53,549],[48,544],[49,539],[56,532],[56,525],[55,525]]]},{"rect":[39,548,42,38],"keep":[[[60,557],[67,558],[67,559],[71,560],[74,563],[74,564],[74,565],[75,565],[75,570],[68,577],[65,577],[65,578],[53,577],[49,581],[48,577],[49,577],[50,573],[48,572],[47,566],[48,566],[48,565],[48,564],[53,559],[60,558]]]},{"rect":[39,583,42,38],"keep":[[[60,590],[63,591],[63,600],[67,600],[65,598],[65,595],[68,594],[69,597],[76,602],[75,604],[69,605],[69,606],[69,607],[68,607],[68,608],[68,609],[66,611],[64,610],[64,614],[63,614],[62,617],[59,616],[59,604],[55,604],[58,607],[58,610],[56,611],[53,606],[52,606],[51,606],[50,604],[47,603],[47,602],[47,601],[50,598],[51,598],[52,598],[54,594],[57,595],[57,598],[55,600],[59,600],[59,591],[60,591]],[[78,619],[81,619],[81,620],[81,621],[77,621]]]},{"rect":[39,618,42,38],"keep":[[[78,619],[81,619],[81,622],[78,622],[78,621],[77,621]],[[58,624],[64,624],[64,625],[65,625],[66,625],[66,626],[67,626],[68,626],[70,628],[70,629],[70,630],[72,632],[72,647],[74,648],[73,651],[66,651],[66,650],[65,650],[65,647],[66,647],[66,634],[65,634],[65,633],[65,632],[63,630],[59,630],[57,632],[57,633],[57,634],[56,634],[56,648],[57,648],[57,649],[57,650],[56,650],[56,651],[49,651],[49,650],[48,650],[48,649],[48,648],[50,647],[50,632]]]},{"rect":[39,652,42,38],"keep":[[[60,659],[63,660],[63,661],[62,661],[62,665],[63,665],[63,666],[64,666],[64,665],[67,666],[67,671],[68,671],[68,670],[71,671],[71,680],[65,686],[57,686],[50,679],[50,673],[53,672],[53,668],[55,667],[56,670],[57,670],[58,670],[58,661]]]},{"rect":[39,686,42,38],"keep":[[[58,695],[65,695],[65,696],[66,696],[67,696],[72,701],[72,702],[72,703],[73,703],[72,713],[67,718],[66,718],[65,718],[65,719],[57,719],[57,718],[53,717],[52,714],[49,712],[49,709],[48,709],[49,702],[54,697],[55,697],[56,697]]]},{"rect":[39,721,42,38],"keep":[[[61,727],[63,728],[63,734],[64,734],[65,734],[66,732],[67,732],[68,732],[69,734],[72,734],[75,731],[77,732],[76,738],[73,739],[73,740],[73,741],[70,744],[69,744],[68,744],[66,746],[64,745],[64,752],[63,752],[62,755],[59,754],[58,746],[55,746],[54,744],[53,744],[52,744],[49,741],[49,740],[49,739],[47,738],[46,734],[45,734],[46,731],[49,732],[50,734],[53,734],[54,732],[55,732],[56,732],[58,734],[58,733],[59,733],[59,729]]]},{"rect":[39,756,42,38],"keep":[[[60,762],[63,763],[64,770],[66,768],[67,768],[68,768],[68,767],[70,768],[70,769],[70,770],[67,773],[74,773],[74,774],[77,775],[76,777],[67,778],[70,781],[69,784],[64,780],[64,788],[62,790],[60,789],[60,780],[57,783],[54,784],[53,781],[56,778],[48,778],[48,777],[47,777],[48,774],[56,773],[53,770],[54,767],[59,771],[59,763],[60,763]],[[78,791],[81,791],[81,794],[78,794],[78,793],[77,793]]]}]};
const magicPreview73=[[1022, 144], [1566, 144], [1580, 158], [1580, 463], [1566, 477], [1022, 477], [1008, 463], [1008, 158]];
const worldNavAtlas62={"03_Magic":{"rect":[303,9,1068,99],"keep":[[[303,66],[318,52],[376,52],[381,84],[318,84]],[[1369,66],[1353,52],[1298,52],[1291,84],[1354,84]],[[469,40],[1198,40],[1198,95],[469,95]],[[373,13],[405,13],[440,27],[476,30],[476,58],[448,56],[466,78],[477,88],[473,99],[402,96],[373,81],[387,52]],[[1297,13],[1265,13],[1230,27],[1194,30],[1194,58],[1222,56],[1204,78],[1193,88],[1197,99],[1268,96],[1297,81],[1283,52]],[[714,40],[947,40],[969,65],[947,93],[853,93],[835,107],[818,93],[714,93],[733,66]]],"holes":[[522,49,188,34],[759,49,163,36],[981,49,182,34],[326,56,35,26],[1310,56,38,26]],"slots":[[735,43,208,48],[478,43,249,48],[945,43,244,48],[326,56,36,28],[1310,56,38,28]]},"06_Journal":{"rect":[328,18,1011,77],"keep":[[[365,57],[389,34],[1284,34],[1308,57],[1285,84],[389,84]],[[694,58],[717,35],[955,35],[979,58],[956,82],[849,82],[836,96],[822,82],[715,82]],[[328,52],[332,37],[349,23],[362,20],[354,35],[363,43],[379,42],[396,30],[390,47],[373,57],[379,74],[396,82],[367,94],[341,94],[353,75]],[[1340,52],[1336,37],[1319,23],[1306,20],[1314,35],[1305,43],[1289,42],[1272,30],[1278,47],[1295,57],[1289,74],[1272,82],[1301,94],[1327,94],[1315,75]]],"holes":[[546,43,76,29],[769,40,147,34],[1008,43,200,29],[406,48,26,20],[1241,48,28,20]],"slots":[[720,34,239,46],[478,34,195,46],[1003,34,221,46],[402,43,36,28],[1236,43,38,28]]},"04_Perk_Tree":{"rect":[401,24,871,39],"keep":[[[465,43],[478,28],[1202,28],[1215,43],[1202,60],[478,60]],[[720,43],[740,24],[933,24],[953,43],[934,61],[850,61],[838,67],[826,61],[738,61]],[[402,29],[422,27],[442,31],[453,41],[437,36],[433,45],[441,54],[454,54],[447,61],[433,62],[418,52]],[[1272,29],[1252,27],[1232,31],[1221,41],[1237,36],[1241,45],[1233,54],[1220,54],[1227,61],[1241,62],[1256,52]]],"holes":[[577,30,82,24],[767,30,133,24],[1021,30,64,24],[482,35,23,18],[1173,35,23,18]],"slots":[[744,26,191,33],[536,26,185,33],[953,26,189,33],[477,33,29,19],[1170,33,29,19]]},"05_World_Map":{"rect":[364,22,943,53],"keep":[[[365,45],[380,31],[421,31],[435,45],[420,62],[380,62]],[[1237,45],[1251,31],[1293,31],[1306,45],[1293,62],[1251,62]],[[481,44],[515,28],[1155,28],[1192,45],[1154,65],[515,65]],[[751,44],[772,27],[897,27],[921,44],[900,65],[851,65],[838,77],[826,65],[774,65]],[[436,28],[458,25],[475,21],[496,29],[487,37],[475,34],[464,39],[467,49],[482,54],[496,50],[489,62],[472,65],[450,55]],[[1236,28],[1214,25],[1197,21],[1176,29],[1185,37],[1197,34],[1208,39],[1205,49],[1190,54],[1176,50],[1183,62],[1200,65],[1222,55]]],"holes":[[581,32,136,27],[805,32,65,28],[961,32,116,27],[390,34,26,22],[1261,34,26,22]],"slots":[[775,29,125,37],[566,29,171,37],[946,29,149,37],[388,32,30,24],[1258,32,31,24]]}};
function nav(scene,rect,holes,keep,slots){
 const measured=worldNavAtlas62[scene];if(measured){rect=measured.rect;holes=measured.holes;keep=measured.keep;slots=measured.slots;}
 if(A().referenceNavigation)return A().referenceNavigation({scene,rect,keep,slots});
 const n=$('unifiedNav44');if(!n)return;clean(n);set(n,'background','none');for(const e of qa(':scope>svg.concept62-art',n))set(e,'display','none');
 A().placeScreen(n,rect);set(n,'overflow','visible');const svg=art(n,scene,rect,holes,keep,'world-nav');set(svg,'display','block');
 const scale=n.getBoundingClientRect().width/rect[2];let backing=q(':scope>.concept62-nav-backings',n);if(!backing){backing=D.createElement('div');backing.className='concept62-nav-backings';n.prepend(backing);}box(backing,[0,0,rect[2],rect[3]],scale);set(backing,'display','block');set(backing,'z-index','0');set(backing,'pointer-events','none');while(backing.children.length<holes.length)backing.append(D.createElement('i'));[...backing.children].forEach((b,i)=>{const h=holes[i];set(b,'display',h?'block':'none');if(h){box(b,[h[0]-rect[0]-1,h[1]-rect[1]-1,h[2]+2,h[3]+2],scale);material(b);}});const inner=r=>[r[0]-rect[0],r[1]-rect[1],r[2],r[3]];
 const title=q('.menu-title45',n),prev=q('.shoulder44.prev',n),next=q('.shoulder44.next',n);
 box(title,inner(slots[0]),scale);type(title,28*scale);set(title,'display','grid');set(title,'place-items','center');set(title,'text-transform','uppercase');set(title,'z-index','3');
 for(const[b,r,label]of [[prev,slots[1],slots[3]],[next,slots[2],slots[4]]]){box(b,inner(r),scale);set(b,'background','none');set(b,'padding','0');set(b,'z-index','3');set(b,'min-width','0');const cap=q('.shoulder-caption',b);box(cap,[0,0,r[2],r[3]],scale);type(cap,26*scale);set(cap,'display','grid');set(cap,'place-items','center');set(cap,'text-transform','uppercase');const span=q('.shoulder-caption>span',b);type(span,26*scale);set(span,'transform','none');const key=q('kbd',b);box(key,[label[0]-r[0],label[1]-r[1],label[2],label[3]],scale);type(key,21*scale);set(key,'font-family','Arial,sans-serif');set(key,'border','0');set(key,'background','none');set(key,'padding','0');set(key,'line-height',label[3]*scale+'px');}
 const tabs=q('.unified-tabs44',n);set(tabs,'opacity','0');set(tabs,'pointer-events','none');
}
const magicNav={scene:'03_Magic',rect:[303,9,1068,99],holes:[[522,49,188,34],[759,49,163,36],[981,49,182,34],[326,56,35,26],[1310,56,38,26]],keep:[[[303,66],[318,52],[376,52],[381,84],[318,84]],[[1369,66],[1353,52],[1298,52],[1291,84],[1354,84]],[469,40,729,55],[[373,13],[405,13],[440,27],[476,30],[476,58],[448,56],[466,78],[477,88],[473,99],[402,96],[373,81],[387,52]],[[1297,13],[1265,13],[1230,27],[1194,30],[1194,58],[1222,56],[1204,78],[1193,88],[1197,99],[1268,96],[1297,81],[1283,52]],[[714,40],[947,40],[969,65],[947,93],[853,93],[835,107],[818,93],[714,93],[733,66]]],slots:[[735,43,208,48],[478,43,249,48],[945,43,244,48],[326,56,36,28],[1310,56,38,28]]};
function worldShell(parent,scene,id,rect,keep){keep=A().referencePerimeters?.[scene]||keep;const n=make(parent,id,'concept62-world-shell');box(n,rect);material(n);shapedMaterial(n,rect,keep[0]);set(n,'z-index','-1');set(n,'pointer-events','none');if(scene==='03_Magic')set(n,'display','none');return n;}
function seedMagic(){const api=window.OuroborosMagic61;if(!api||seeded)return;seeded=true;
 const extra=[['Firebolt','Apprentice','41','A blast of fire that does 25 points of damage. Targets on fire take extra damage.'],['Ice Spike','Apprentice','48','A spike of ice that does 25 points of frost damage to Health and Stamina.'],['Lightning Bolt','Apprentice','51','A bolt of lightning that does 25 points of shock damage to Health and half that to Magicka.'],['Fireball','Adept','133','A fiery explosion that deals damage in an area.'],['Ice Storm','Adept','144','A freezing whirlwind that damages Health and Stamina.'],['Chain Lightning','Adept','156','Lightning leaps between nearby targets.'],['Flame Cloak','Adept','175','Nearby opponents take fire damage.'],['Frost Cloak','Adept','189','Nearby opponents take frost damage.'],['Lightning Cloak','Adept','194','Nearby opponents take shock damage.']];
 for(const[name,rank,cost,description]of extra)if(!api.records[0].some(e=>e.name===name))api.records[0].push({name,rank,cost,description,school:'DESTRUCTION'});
 // These are preview records only. Native spell records and selected3D models
 // continue to come from Skyrim; this deliberately makes no native claim.
}
// Spell-list icons are deliberately absent. School emblems remain unchanged.
function magic(){
 const page=$('nativePage'),api=window.OuroborosMagic61;if(!page||!api)return;seedMagic();const effect=api.state.tab===3,scene=effect?'18_Active_Effects':'03_Magic';clean(page);page.dataset.conceptWorld=effect?'effects':'magic';
 set(page,'width','1536px');set(page,'height','864px');box(page,[0,0,1672,941]);set(page,'background','none');
 nav(magicNav.scene,magicNav.rect,magicNav.holes,magicNav.keep,magicNav.slots);
 const shell=worldShell(page,'03_Magic','conceptWorldShell62',[39,94,1595,810],[
 [[39,132],[65,107],[229,107],[255,94],[1497,94],[1530,107],[1606,107],[1634,130],[1634,901],[39,901]],
 ]);art(shell,'03_Magic',[39,94,1595,810],[magicContours71.schools,magicContours71.names,magicContours71.info,[105,841,1463,44]],[[[39,132],[65,107],[229,107],[255,94],[1497,94],[1530,107],[1606,107],[1634,130],[1634,901],[39,901]]],'world-chrome');
 const categories=q('.magic61-categories',page);if(categories){box(categories,[81,146,322,645]);material(categories);art(categories,'03_Magic',[81,146,322,645],[],[[81,146,322,26],[81,756,322,35]]);set(categories,'display','block');for(const h of qa(':scope>h2,:scope>h3',categories))set(h,'display','none');
  for(const b of qa('.magic61-category',categories)){const i=Number(b.dataset.magicCategory);box(b,[4,29+i*64.2,314,64.2]);clean(b);set(b,'padding','0');set(b,'background','none');set(b,'border-radius','0');set(b,'transform','none');set(b,'zoom','1');set(b,'z-index','2');
   const span=q(':scope>span',b);box(span,[94,15,216,34]);type(span,(i===7?20.5:23)*K);set(span,'text-transform','uppercase');set(span,'text-align','left');set(span,'white-space','nowrap');set(span,'z-index','3');
   const label={0:'Destruction',1:'Alteration',2:'Conjuration',3:'Illusion',4:'Restoration',5:'Shouts',6:'Powers',7:'Active Effects',8:'All'}[i];if(span)text(span,label);
   const icon=q('.category-icon62',b);box(icon,[23,7,55,53]);q('img',icon)?.remove();const emblem=GLYPHS78.schools[i];if(i<8){const cell=[2,1,4,3,0,6,7,5][i];icon.querySelectorAll('svg').forEach(n=>n.remove());set(icon,'background-image','url(../runtime/10-Ouroboros-Inventory/SKSE/Plugins/GridInventory_ink/r80/magic-sigils.png)');set(icon,'background-size','400% 200%');set(icon,'background-position',(cell%4)*100/3+'% '+Math.floor(cell/4)*100+'%');set(icon,'background-repeat','no-repeat');}else{icon.querySelectorAll('svg:not([data-original-asset81])').forEach(n=>n.remove());set(icon,'background-image','none');window.OuroborosOriginal81.node(icon,'glyph-magicka');}set(icon,'mask','none');set(icon,'opacity','1');
   art(b,'03_Magic',b.classList.contains('active')?[82,173,316,68]:[83,241,316,66],[[102,b.classList.contains('active')?182:249,282,48]],undefined,'world-row');
  }
 }
 const names=q('.magic42-names',page),info=q('.magic42-info',page);if(!names||!info)return;
 box(names,[414,106,572,688]);material(names);shapedMaterial(names,[414,106,572,688],[[414,156],[436,135],[597,135],[646,122],[700,106],[755,122],[805,135],[965,135],[986,156],[986,776],[965,794],[436,794],[414,776]]);clean(names);set(names,'overflow','visible');
 const listHoles=effect?[[432,152,537,47],[450,208,503,51],[435,283,539,405],[451,741,510,40]]:[[445,150,519,45],...Array.from({length:6},(_,i)=>[435,213+i*77,539,68]),[584,746,242,38]];
 art(names,scene,[414,106,572,688],listHoles,effect?undefined:[[414,132,572,15],[414,143,12,636],[979,143,7,636],[414,778,572,16],[594,106,216,41],[431,197,540,13],[435,722,539,25],[435,753,147,18],[829,753,145,18]]);
 for(const c of qa(':scope>.magic28-content',names)){set(c,'z-index','2');set(c,'overflow','visible');}
 const title=q('.magic42-title',names);set(title,'display',effect?'block':'none');if(effect){box(title,[70,42,433,44]);type(title,30*K);set(title,'text-align','center');}
 for(const n of qa('.magic42-rule',names))set(n,'display','none');
 const filter=q('.magic61-filter',names);if(filter){box(filter,effect?[39,105,502,46]:[37,45,270,39]);type(filter,23*K);set(filter,'display','flex');set(filter,'align-items','center');set(filter,'gap',14*K+'px');set(filter,'z-index','3');const input=q('input',filter);if(input){set(input,'width',27*K+'px');set(input,'height',27*K+'px');set(input,'margin','0');set(input,'accent-color','#91cde7');}}
 const count=q('.magic42-count',names);box(count,effect?[42,635,154,38]:[335,47,104,37]);type(count,22*K);set(count,'z-index','3');set(count,'white-space','nowrap');
 const pager=q('.magic42-pager',names);box(pager,effect?[220,633,210,40]:[432,44,119,39]);set(pager,'display','flex');set(pager,'padding','0');set(pager,'gap',7*K+'px');type(pager,23*K);set(pager,'z-index','3');for(const b of qa('button',pager||page)){if(!pager||!pager.contains(b))continue;clean(b);set(b,'width',22*K+'px');set(b,'height',32*K+'px');set(b,'background','none');set(b,'padding','0');type(b,26*K);}
 const rows=q('.magic42-rows',names);box(rows,effect?[20,177,544,431]:[20,105,544,462]);set(rows,'display','block');set(rows,'overflow-y','auto');set(rows,'overflow-x','hidden');set(rows,'gap','0');set(rows,'z-index','3');
 for(const[i,row]of qa('.magic42-row',rows||names).entries()){clean(row);set(row,'position','relative');set(row,'display','block');set(row,'box-sizing','border-box');set(row,'width','100%');set(row,'height',(effect?99:77)*K+'px');set(row,'min-height',(effect?99:77)*K+'px');set(row,'max-height','none');set(row,'padding','0');set(row,'margin','0');set(row,'background','none');set(row,'box-shadow','none');set(row,'overflow','visible');
  let divider=q('.concept62-spell-divider',row);if(!divider){divider=D.createElement('i');divider.className='concept62-spell-divider';row.append(divider);}box(divider,[0,(effect?99:77)-8,544,8]);sourceIcon(divider,'03_Magic',[432,279,541,8]);const active=row.getAttribute('aria-selected')==='true';set(divider,'display',active?'none':'block');if(active){art(row,scene,effect?[432,477,548,101]:[433,596,546,78],effect?[[450,491,513,70]]:[[448,608,515,53]],undefined,'world-selection');}else for(const n of qa('svg[data-key="world-selection"]',row))set(n,'display','none');
  const strong=q(':scope>strong',row);box(strong,effect?[108,14,327,32]:[30,15,406,48]);
  const recordForLabel=api.records[api.state.tab]?.[Number(row.dataset.record)];
  // Mod-added names may wrap over two lines; never use ellipsis/truncation.
  const labelSize=effect?23:Math.max(16,Math.min(22,22*34/Math.max(34,(recordForLabel?.name||'').length)));
  type(strong,labelSize*K);set(strong,'max-width','none');set(strong,'text-transform','uppercase');
  set(strong,'line-height','1.12');set(strong,'overflow','visible');set(strong,'white-space','normal');
  set(strong,'overflow-wrap','anywhere');set(strong,'z-index','3');
  const small=q(':scope>small',row);if(effect){box(small,[108,50,320,31]);type(small,25*K);set(small,'font-style','italic');set(small,'display','block');}else set(small,'display','none');
  const record=api.records[api.state.tab]?.[Number(row.dataset.record)];let icon=q('.magic34-icon',row);
  if(effect){
   if(!icon){icon=D.createElement('i');icon.className='magic34-icon';row.append(icon);}
   box(icon,[12,9,82,78]);set(icon,'z-index','3');set(icon,'border','0');set(icon,'border-radius','0');
   const ri=['Resist Frost','The Warrior Stone','Fortify Health','Carry Slots'].indexOf(record?.name),r=[[444,290,80,79],[444,387,80,81],[444,487,81,83],[445,587,79,79]][ri];
   if(r)sourceIcon(icon,'18_Active_Effects',r);else set(icon,'display','none');
  }else if(icon)icon.remove();
  let cost=q('.concept62-row-cost',row);if(!cost){cost=D.createElement('span');cost.className='concept62-row-cost';row.append(cost);}text(cost,effect?(record?.remaining||''):String(record?.cost||'').split(' /')[0]);box(cost,effect?[412,28,124,34]:[468,16,65,44]);type(cost,(effect?21:22)*K);set(cost,'text-align','right');set(cost,'z-index','3');set(cost,'white-space','nowrap');
  for(const n of qa('.remaining',row))set(n,'display','none');
  const fav=q('.fav',row);if(fav){box(fav,[398,21,35,35]);type(fav,29*K);set(fav,'z-index','3');}
 }
 const archive=q('.magic62-archive',names);if(archive){box(archive,[64,638,442,45]);clean(archive);set(archive,'background','none');type(archive,25*K);set(archive,'text-align','center');set(archive,'z-index','3');}
 box(info,[994,98,598,697]);material(info);shapedMaterial(info,[994,98,598,697],magicContours71.info);clean(info);set(info,'overflow','visible');
 const imageHole=magicPreview73;
 art(info,scene,[994,98,598,697],effect?[[1150,151,296,40],[1102,207,364,85],[1068,291,477,50],[1084,342,420,39],[1040,418,517,98],[1067,533,453,23],[1044,610,511,59]]:[imageHole],effect?undefined:[...ring([994,98,598,697],12,30),[994,98,598,386],[1008,531,572,13],[1008,632,572,14],[1008,666,572,9],[1195,676,15,101],[1384,676,15,101]]);
 const content=q('.magic28-content',info);set(content,'z-index','2');
 const live=q('.magic42-live-preview',info);if(live){box(live,[14,46,572,337]);set(live,'clip-path','polygon('+magicPreview73.map(([x,y])=>((x-1008)/572*100)+'% '+((y-144)/337*100)+'%').join(',')+')');clean(live);set(live,'background','transparent');
  const currentName=live.dataset.spell||'',shock=/spark|lightning|shock|chain/i.test(currentName);for(const n of qa('.study-copy59,.preview-label,.offline-model',live))set(n,'display','none');const img=q('.study-plate59',live);if(img){set(img,'object-fit','contain');set(img,'width','100%');set(img,'height','100%');set(img,'position','absolute');set(img,'inset','0');set(img,'display','block');}for(const n of qa('svg[data-key="world-spell-fixture"]',live))set(n,'display','none');}
 const ititle=q('.magic42-title',info);box(ititle,effect?[56,191,486,57]:[25,384,548,57]);type(ititle,(effect?30:27)*K);set(ititle,'text-align','center');set(ititle,'line-height',(55*K)+'px');set(ititle,'text-transform','uppercase');set(ititle,'white-space','normal');set(ititle,'overflow','auto');
 for(const n of qa('.magic42-rule',info))set(n,'display','none');
 const prose=q('.magic42-prose',info);box(prose,effect?[53,515,492,121]:[48,454,505,92]);type(prose,(effect?22:21)*K);set(prose,'font-style','italic');set(prose,'text-align','center');set(prose,'line-height','1.28');set(prose,'max-height','none');set(prose,'overflow-y','auto');set(prose,'z-index','3');
 const facts=q('.spell34-facts',info);if(facts){box(facts,[23,575,552,104]);set(facts,'display','grid');set(facts,'grid-template-columns','repeat(3,minmax(0,1fr))');set(facts,'border','0');set(facts,'padding','0');for(const cell of qa(':scope>div',facts)){set(cell,'border','0');set(cell,'padding','0');set(cell,'height','100%');set(cell,'position','relative');for(const f of qa('svg',cell))set(f,'display','none');const label=q('small',cell),value=q('strong',cell);box(label,[0,8,184,25]);type(label,17*K);set(label,'text-transform','uppercase');set(label,'text-align','center');box(value,[0,45,184,42]);type(value,22*K);set(value,'text-align','center');set(value,'white-space','normal');}}
 if(effect){let head=q('.concept62-effect-heading',info);if(!head){head=D.createElement('h3');head.className='concept62-effect-heading';info.append(head);}text(head,'Effect details');box(head,[105,55,388,40]);type(head,29*K);set(head,'text-align','center');set(head,'text-transform','uppercase');set(head,'z-index','3');
  const source=q('.magic42-effect-source',info);box(source,[64,242,470,45]);type(source,26*K);set(source,'text-align','center');set(source,'font-style','italic');
  for(const[i,stat]of qa('.magic42-effect-stat',info).entries()){box(stat,[i?333:47,318,i?217:259,94]);type(stat,31*K);set(stat,'text-align','center');const lab=q('small',stat);type(lab,18*K);set(lab,'line-height',(33*K)+'px');set(lab,'margin-bottom',10*K+'px');}
  const select=q('#magic61-effects-filter',names);if(select){set(select,'display','none');let tabs=q('.concept62-effect-tabs',names);if(!tabs){tabs=D.createElement('div');tabs.className='concept62-effect-tabs';names.append(tabs);for(const f of ['ALL','TIMED','PASSIVE']){const b=D.createElement('button');b.type='button';b.textContent=f;b.dataset.filter62=f;b.onclick=()=>{select.value=f;select.dispatchEvent(new Event('change',{bubbles:true}));};tabs.append(b);}}box(tabs,[35,105,503,48]);art(tabs,scene,[449,209,503,49],[[471,217,460,32]]);set(tabs,'z-index','3');for(const[i,b]of qa('button',tabs).entries()){box(b,[i*167,0,167,48]);type(b,25*K);set(b,'background','none');set(b,'border','0');set(b,'padding','0');b.setAttribute('aria-pressed',String(api.state.effectFilter===b.dataset.filter62));if(api.state.effectFilter===b.dataset.filter62)art(b,scene,[452,210,170,46],[[472,218,126,28]],undefined,'world-filter-selected');else for(const x of qa('svg',b))set(x,'display','none');}}
 }
 fidelityMagic63(effect);footerMagic(effect);approvedMagic80(effect);
}
// R82: approved layout is expressed in the same 1672×941 coordinate space
// as the common shell. The complete original artwork is fitted uniformly.
const worldLayout82=Object.freeze({
 magic:{schools:[72,114,344,690],list:[468,114,548,690],detail:[1084,114,516,690],
  schoolRows:[72,184,344,62],spellRows:[468,242,548,66],effectRows:[468,283,548,96],
  preview:[1084,182,516,306],banners:[],footer:[340,868,992,40]},
 journal:{list:[56,160,584,676],familyHeight:52,questHeight:48,
  detail:[698,102,914,734],date:[1320,102,292,56],banners:[],footer:[496,866,680,40]}
});
function originalWorld82(parent,id,key,r,k=K){
 const host=make(parent,id,'world82-original');box(host,r,k);set(host,'display','block');set(host,'pointer-events','none');set(host,'overflow','visible');set(host,'filter','none');set(host,'background','none');
 host.setAttribute('aria-hidden','true');
 const api=window.OuroborosOriginal81;
 if(api?.data.assets[key]){const svg=api.node(host,key);set(svg,'display','block');}
 else host.replaceChildren();
 return host;
}
// R85 uses the installed regular System serif for the approved Magic/Journal
// typography. It is Liberation Serif, not a synthetic light weight of DejaVu.
const referenceFont85='OuroborosConceptSystemRoman,"Times New Roman",serif';
function referenceSerif85(owner){set(owner,'--concept62-type',referenceFont85);}
function releaseReferenceSerif85(owner){if(owner?.style.getPropertyValue('--concept62-type')===referenceFont85)owner.style.removeProperty('--concept62-type');}
function dividerEnvelope85(r,key='nordic-divider'){
 const a=window.OuroborosOriginal81?.data.assets[key];if(!a)return r;
 const [x,y,w,h]=r,[,,bw,bh]=a.opticalBounds,fitH=w*bh/bw;
 return [x,y+(h-fitH)/2,w,fitH];
}
function tintController85(host,key){
 const palette={A:['#386c20','#8caf62'],B:['#781214','#c42820'],X:['#12537b','#63a6c9'],Y:['#8f570c','#d7ae52']}[key];
 if(!host||!palette)return;
 const icon=q('svg',host);if(!icon||icon.dataset.referenceTint85===key)return;
 const circles=qa('circle',icon);if(!circles.length)return;icon.dataset.referenceTint85=key;
 circles[0].setAttribute('fill',palette[0]);circles[0].setAttribute('stroke','#c9cdbf');
 if(circles[1])circles[1].setAttribute('stroke',palette[1]);
 for(const label of qa('svg text',host)){label.setAttribute('fill','#f4f0df');set(label,'font-family','Arial,sans-serif');set(label,'font-weight','400');}
}
// Use the installed font's advances to keep every mod-description word above
// the footer. The optional measurer makes the wrapping contract testable.
let proseCanvas82;
function descriptionPages82(value,tab,measure){
 if(!measure){
  proseCanvas82=proseCanvas82||D.createElement('canvas');const ctx=proseCanvas82.getContext?.('2d');
  if(!ctx)return null;
  const style=getComputedStyle(q('.magic42-prose')||D.documentElement);
  const family=style.fontFamily||style.getPropertyValue('--concept62-type')||'Georgia,serif';
  ctx.font=(22*K)+'px '+family;measure=s=>ctx.measureText(s).width/K;
 }
 const lines=[];
 for(const paragraph of String(value||'').replace(/\r\n?/g,'\n').split('\n')){
  let line='';const words=paragraph.trim().split(/\s+/).filter(Boolean);
  for(const word of words){
   if(line&&measure(line+' '+word)<=505){line+=' '+word;continue;}
   if(line){lines.push(line);line='';}
   if(measure(word)<=505){line=word;continue;}
   for(const letter of word){if(line&&measure(line+letter)>505){lines.push(line);line='';}line+=letter;}
  }
  lines.push(line);
 }
 const height=108,lineHeight=22*1.4;
 if(lines.length*lineHeight<=height)return [lines.join('\n')];
 const perPage=Math.max(1,Math.floor((height-28)/lineHeight)),pages=[];
 for(let i=0;i<lines.length;i+=perPage)pages.push(lines.slice(i,i+perPage).join('\n'));
 return pages;
}
function fitMagicProse82(info,api,effect){
 const prose=q('.magic42-prose',info);if(!prose)return;
 const r=[25,590,505,108],record=api.records[api.state.tab]?.[api.state.selected[api.state.tab]],pages=record?descriptionPages82(record.description,api.state.tab):null;
 let pager=q('.magic42-prose-pages',info);
 if(pages){
  api.state.description=Math.min(api.state.description,pages.length-1);text(prose,pages[api.state.description]);
  if(pages.length>1&&!pager){pager=D.createElement('div');pager.className='magic42-prose-pages';pager.innerHTML='<button data-description="-1">Previous</button><span></span><button data-description="1">Next</button>';info.append(pager);}
  if(pager){
   set(pager,'display',pages.length>1?'flex':'none');text(q('span',pager),(api.state.description+1)+' / '+pages.length);
   for(const b of qa('button',pager)){b.type='button';b.onclick=()=>{api.state.description=Math.max(0,Math.min(pages.length-1,api.state.description+Number(b.dataset.description)));api.draw();};b.disabled=Number(b.dataset.description)<0?api.state.description===0:api.state.description===pages.length-1;}
  }
 }
 const hasPages=pages?pages.length>1:!!pager;
 box(prose,[r[0],r[1],r[2],r[3]-(hasPages?28:0)]);type(prose,22*K,1.4);set(prose,'font-style','normal');set(prose,'text-align','left');set(prose,'white-space','pre-wrap');set(prose,'overflow-wrap','anywhere');set(prose,'overflow-y',pages?'hidden':'auto');
 box(pager,[r[0],r[1]+r[3]-28,r[2],28]);type(pager,17*K);
}
function magicChrome86(page,crm,effect){
 const id='magicChromeOverlay86';let svg=$(id);
 if(!svg){svg=D.createElementNS('http://www.w3.org/2000/svg','svg');svg.id=id;svg.setAttribute('viewBox','0 0 1672 941');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');Object.assign(svg.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'0',overflow:'visible'});page.prepend(svg);}
 set(svg,'display','block');set(svg,'z-index','0');
 const stamp=(crm?'crimson':'silver')+':'+(effect?'eff':'sp')+':v92';
 if(svg.dataset.stamp===stamp)return;svg.dataset.stamp=stamp;
 const hi=crm?'#e0b8bc':'#dfd9cc',mid=crm?'#901c28':'#8f8b82';
 const rule=(x1,y1,x2)=>`<image href="../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r92/magic_header_diamond_divider.png" x="${x1}" y="${y1-11}" width="${x2-x1}" height="22" preserveAspectRatio="xMidYMid meet"/>`;
 svg.innerHTML=`<defs>
  <radialGradient id="magStage_${stamp}" cx="50%" cy="46%" r="72%">
   <stop offset="0%" stop-color="${crm?'#18070a':'#0e1014'}"/><stop offset="65%" stop-color="${crm?'#0c0406':'#08090b'}"/><stop offset="100%" stop-color="#040406"/>
  </radialGradient>
  <linearGradient id="magVGrad_${stamp}" x1="0" y1="0" x2="0" y2="1">
   <stop offset="0%" stop-color="${mid}" stop-opacity="0"/><stop offset="12%" stop-color="${mid}" stop-opacity="0.45"/><stop offset="88%" stop-color="${mid}" stop-opacity="0.45"/><stop offset="100%" stop-color="${mid}" stop-opacity="0"/>
  </linearGradient>
 </defs>
 <rect width="1672" height="941" fill="url(#magStage_${stamp})"/>
 ${rule(72,166,416)}
 ${rule(468,166,1016)}
 ${rule(468,796,1016)}
 ${rule(1084,166,1600)}
 ${effect?'':rule(1084,496,1600)}
 <line x1="442" y1="116" x2="442" y2="804" stroke="url(#magVGrad_${stamp})" stroke-width="1"/>
 <line x1="1050" y1="116" x2="1050" y2="804" stroke="url(#magVGrad_${stamp})" stroke-width="1"/>`;
}
function updateSpellPreviewStage86(live,record,crm){
 if(!live)return;
 const name=(record?.name||'').toLowerCase(),school=(record?.school||'').toLowerCase();
 let tone='fire';
 if(/frost|ice|blizzard/.test(name))tone='frost';
 else if(/spark|lightning|shock|storm/.test(name))tone='shock';
 else if(/heal|ward|turn|restore/.test(name)||school==='restoration')tone='restore';
 else if(/flesh|light|paraly|alter/.test(name)||school==='alteration')tone='alter';
 else if(/bound|summon|conj|soul/.test(name)||school==='conjuration')tone='conjure';
 else if(/calm|fear|frenzy|invis|muffle/.test(name)||school==='illusion')tone='illusion';
 const toneFilter={
  fire:'none',
  frost:'hue-rotate(175deg) saturate(1.15)',
  shock:'hue-rotate(215deg) saturate(1.2)',
  restore:'hue-rotate(28deg) brightness(1.12)',
  alter:'hue-rotate(120deg) saturate(0.95)',
  conjure:'hue-rotate(255deg) saturate(1.15)',
  illusion:'hue-rotate(75deg) saturate(1.05)'
 }[tone]||'none';
 let stage=q('.magic86-preview-stage',live);
 if(!stage){stage=D.createElement('div');stage.className='magic86-preview-stage';live.append(stage);}
 box(stage,[0,0,516,306]);set(stage,'z-index','1');set(stage,'pointer-events','none');set(stage,'overflow','hidden');
 const stamp='r92:'+tone+':'+(crm?'c':'s');
 if(stage.dataset.stamp!==stamp){
  stage.dataset.stamp=stamp;
  stage.innerHTML=`<svg viewBox="0 0 516 306" width="100%" height="100%" aria-hidden="true">
   <image href="../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r92/magic_spell_preview_flames_2k.png" x="18" y="-12" width="480" height="256" preserveAspectRatio="xMidYMid meet" style="filter:${toneFilter}"/>
   <text x="258" y="252" text-anchor="middle" fill="#e5e0d4" font-family="var(--concept62-type)" font-size="16" letter-spacing="3.5" opacity="0.88">LIVE SPELL PREVIEW</text>
   <text x="258" y="274" text-anchor="middle" fill="#9a958b" font-family="var(--concept62-type)" font-size="11.5" letter-spacing="2.2" opacity="0.8">AVAILABLE IN SKYRIM</text>
  </svg>`;
 }
}
const MAGIC_SCHOOL_KEYS92=['destruction','alteration','conjuration','illusion','restoration','shouts','powers','active_effects','all'];
function approvedMagic80(effect){
 const page=$('nativePage'),api=window.OuroborosMagic61,categories=q('.magic61-categories',page),names=q('.magic42-names',page),info=q('.magic42-info',page);if(!categories||!names||!info)return;
 const crm=D.documentElement.dataset.weatheredFinish==='crimson';
 referenceSerif85(page);
 magicChrome86(page,crm,effect);
 box(categories,worldLayout82.magic.schools);box(names,worldLayout82.magic.list);box(info,worldLayout82.magic.detail);
 for(const owner of [categories,names,info]){clean(owner);set(owner,'z-index','3');set(owner,'background','none');set(owner,'clip-path','none');set(owner,'overflow','visible');for(const old of qa('svg.concept62-art,[data-reference-well],.concept62-shaped-ground,.nordic80-rule',owner))if(!old.closest('.category-icon62'))set(old,'display','none');}
 const head=make(categories,'magicSchools80');text(head,'SCHOOLS');box(head,[4,6,340,40]);type(head,24*K);set(head,'display','block');set(head,'text-align','left');set(head,'letter-spacing',3.2*K+'px');set(head,'text-transform','uppercase');set(head,'color','#ded9cc');
 const actSchoolBg=crm?'linear-gradient(90deg,rgba(148,22,34,0.34),rgba(196,28,44,0.68) 12%,rgba(128,16,26,0.48) 54%,rgba(44,6,10,0.14) 88%,transparent)':'url("../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r92/magic_school_entry_selected_9slice.png") center / 100% 100% no-repeat';
 const actSpellBg=crm?'linear-gradient(90deg,rgba(148,22,34,0.34),rgba(196,28,44,0.68) 12%,rgba(128,16,26,0.48) 54%,rgba(44,6,10,0.14) 88%,transparent)':'url("../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r92/magic_spell_entry_selected_9slice.png") center / 100% 100% no-repeat';
 const rowBorder=crm?'1px solid rgba(164,42,54,0.28)':'1px solid rgba(176,170,158,0.22)';
 for(const button of qa('.magic61-category',categories)){
  const i=Number(button.dataset.magicCategory),on=button.classList.contains('active');
  const schoolKey=MAGIC_SCHOOL_KEYS92[i]||'destruction';
  box(button,[0,68+i*62,344,58]);
  const label=q(':scope>span',button);box(label,[78,12,232,34]);type(label,18.5*K);set(label,'text-transform','uppercase');set(label,'letter-spacing',2.2*K+'px');set(label,'text-align','left');set(label,'background','none');set(label,'color',on?(crm?'#fff5f6':'#141311'):'#ccc6b8');
  const icon=q('.category-icon62',button);
  if(icon){
   box(icon,[12,3,52,52]);
   for(const child of qa('*',icon))set(child,'display','none');
   set(icon,'background',`url("../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r92/magic_school_icon_${schoolKey}_${on?'selected':'unselected'}.png") center / contain no-repeat`);
   set(icon,'filter','none');set(icon,'mask','none');set(icon,'-webkit-mask','none');
  }
  set(button,'border','0');set(button,'border-top','0');set(button,'border-bottom',on?'0':rowBorder);
  if(on)set(button,'background',actSchoolBg);else button.style.removeProperty('background');
  set(button,'box-shadow',on?'0 4px 12px rgba(0,0,0,0.65)':'none');
  let caret=q('.magic86-caret',button);
  if(on){if(!caret){caret=D.createElement('span');caret.className='magic86-caret';caret.textContent='▸';button.append(caret);}box(caret,[318,14,18,30]);type(caret,18*K);set(caret,'color',crm?'#fff2f4':'#e6e0d4');set(caret,'text-align','right');set(caret,'display','block');}
  else if(caret)set(caret,'display','none');
 }
 set(q('.magic42-title',names),'display','none');const selectedCategory=q('.magic61-category.active>span',categories);
 const title=make(names,'magicListTitle84');text(title,(selectedCategory?selectedCategory.textContent:'Spells').toUpperCase());set(title,'display','block');box(title,[4,6,540,40]);type(title,24*K);set(title,'text-transform','uppercase');set(title,'letter-spacing',3*K+'px');set(title,'text-align','left');set(title,'background','none');set(title,'white-space','nowrap');set(title,'color','#ded9cc');
 const filter=q('.magic61-filter',names);box(filter,[4,74,540,34]);type(filter,17.5*K);set(filter,'padding','0');
 if(filter){const input=q('input',filter);box(input,[0,4,24,24]);set(input,'appearance','none');set(input,'-webkit-appearance','none');set(input,'border','0');set(input,'background',`url("../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r92/magic_checkbox_${input?.checked?'selected':'unselected'}.png") center / contain no-repeat`);for(const label of qa('span',filter)){box(label,[38,1,460,32]);type(label,17.5*K);set(label,'text-transform','uppercase');set(label,'letter-spacing',1.8*K+'px');set(label,'color','#beb8aa');set(label,'white-space','nowrap');}}
 const rows=q('.magic42-rows',names);box(rows,effect?[0,126,548,480]:[0,126,548,492]);set(rows,'overflow-y','auto');set(rows,'overflow-x','hidden');set(rows,'scrollbar-width','none');
 for(const row of qa('.magic42-row',names)){
  const record=api.records[api.state.tab]?.[Number(row.dataset.record)],sel=row.getAttribute('aria-selected')==='true';
  set(row,'height',(effect?94:62)*K+'px');set(row,'min-height',(effect?94:62)*K+'px');set(row,'margin-bottom',6*K+'px');
  for(const icon of qa('.magic34-icon,.concept62-spell-divider',row))set(icon,'display','none');
  const strong=q(':scope>strong',row);box(strong,effect?[12,14,300,38]:[14,13,340,36]);
  type(strong,Math.max(15,Math.min(19.5,19.5*29/Math.max(29,(record?.name||'').length)))*K);
  set(strong,'text-transform','uppercase');set(strong,'letter-spacing',2*K+'px');set(strong,'color',sel?(crm?'#fff5f6':'#141311'):'#e4dfd3');
  set(row,'border','0');set(row,'border-top','0');set(row,'border-bottom',sel?'0':rowBorder);
  if(sel)set(row,'background',actSpellBg);else row.style.removeProperty('background');
  set(row,'box-shadow',sel?'0 4px 12px rgba(0,0,0,0.65)':'none');
  const small=q(':scope>small',row);if(effect){box(small,[12,50,300,26]);type(small,17*K);set(small,'color','#a8a296');}
  const rank=q('.concept62-row-cost',row);box(rank,effect?[392,26,136,34]:[392,14,132,34]);type(rank,17*K);set(rank,'text-align','right');set(rank,'text-transform','uppercase');set(rank,'letter-spacing',1.6*K+'px');set(rank,'color',sel?(crm?'#fff0f2':'#e4ded2'):'#bab4a8');
  if(!effect)text(rank,api.state.tab===0?(record?.rank||''):api.state.tab===2?'SHOUT':'POWER');
  const favourite=q('.fav',row);box(favourite,[356,effect?20:15,24,30]);type(favourite,20*K);
  let caret=q('.magic86-caret',row);
  if(sel){if(!caret){caret=D.createElement('span');caret.className='magic86-caret';caret.textContent='▸';row.append(caret);}box(caret,[528,15,16,32]);type(caret,17*K);set(caret,'color',crm?'#fff2f4':'#e6e0d4');set(caret,'text-align','right');set(caret,'display','block');}
  else if(caret)set(caret,'display','none');
 }
 const count=q('.magic42-count',names);box(count,[4,638,200,32]);type(count,17*K);set(count,'text-transform','uppercase');set(count,'letter-spacing',1.6*K+'px');set(count,'color','#bab4a8');set(count,'text-align','left');
 if(count)text(count,String(count.textContent||'').toUpperCase());
 const pager=q('.magic42-pager',names);box(pager,[214,638,130,32]);type(pager,18*K);set(pager,'display',qa('button',pager||names).some(b=>pager?.contains(b)&&!b.disabled)?'flex':'none');
 const archive=q('.magic62-archive',names);box(archive,[356,638,188,32]);set(archive,'white-space','nowrap');type(archive,17*K);set(archive,'text-align','right');set(archive,'padding','0');set(archive,'border','0');set(archive,'text-transform','uppercase');set(archive,'letter-spacing',1.6*K+'px');set(archive,'color','#bab4a8');if(archive)text(archive,'FORGOTTEN ('+api.spellManager.forgotten.size+')');
 const ititle=q('.magic42-title',info);box(ititle,[4,6,508,40]);type(ititle,24*K);set(ititle,'text-transform','uppercase');set(ititle,'letter-spacing',3*K+'px');set(ititle,'text-align','left');set(ititle,'line-height',40*K+'px');set(ititle,'background','none');set(ititle,'color','#ded9cc');
 const live=q('.magic42-live-preview',info);box(live,[0,68,516,306]);set(live,'clip-path','none');set(live,'background','none');
 const activeRecord=api.records[api.state.tab]?.[api.state.selected[api.state.tab]];
 if(!effect)updateSpellPreviewStage86(live,activeRecord,crm);
 const facts=q('.spell34-facts',info);box(facts,[0,400,516,144]);set(facts,'display','block');
 qa(':scope>div',facts||info).filter(n=>n.parentElement===facts).forEach((cell,i)=>{
  box(cell,[0,i*48,516,48]);set(cell,'border-bottom',rowBorder);set(cell,'box-shadow','none');
  for(const s of qa('.world82-original',cell))set(s,'display','none');
  const lbl=q('small',cell),val=q('strong',cell);
  box(lbl,[4,10,230,28]);type(lbl,17.5*K);if(lbl){text(lbl,String(lbl.textContent||'').toUpperCase());}set(lbl,'text-align','left');set(lbl,'text-transform','uppercase');set(lbl,'letter-spacing',1.6*K+'px');set(lbl,'color','#c8c2b4');
  box(val,[240,10,272,28]);type(val,17.5*K);if(val){text(val,String(val.textContent||'').toUpperCase());}set(val,'text-align','right');set(val,'text-transform','uppercase');set(val,'letter-spacing',1.4*K+'px');set(val,'color','#ece6d8');
 });
 const prose=q('.magic42-prose',info);if(prose){box(prose,[4,562,508,118]);type(prose,20.5*K,1.42);set(prose,'font-style','italic');set(prose,'text-align','left');set(prose,'color','#ded8c8');}
 if(effect){
  const tabs=q('.concept62-effect-tabs',names);box(tabs,[0,76,548,42]);for(const[i,b]of qa('button',tabs||names).filter(n=>n.parentElement===tabs).entries()){box(b,[i*548/3,0,548/3,42]);type(b,18*K);set(b,'background',b.getAttribute('aria-pressed')==='true'?actBg:'none');set(b,'color',b.getAttribute('aria-pressed')==='true'?(crm?'#fff5f6':'#141311'):'#ccc6b8');}
  const source=q('.magic42-effect-source',info);box(source,[0,78,516,44]);type(source,22*K);
  for(const[i,stat]of qa('.magic42-effect-stat',info).entries()){box(stat,[i?268:0,218,i?248:248,94]);type(stat,28*K);type(q('small',stat),20*K);}
  const meter=q('.magic42-duration',info)||q('.effect-duration61',info);box(meter,[0,355,516,12]);
 }
}
const magicContours71={"schools":[[81,169],[100,148],[384,148],[403,169],[403,774],[385,791],[100,791],[81,774]],"names":[[414,156],[436,135],[597,135],[646,122],[700,106],[755,122],[805,135],[965,135],[986,156],[986,776],[965,794],[436,794],[414,776]],"info":[[994,183],[1002,169],[1012,158],[1024,148],[1042,138],[1073,128],[1120,124],[1254,120],[1288,98],[1325,120],[1468,124],[1525,132],[1558,148],[1583,169],[1592,183],[1592,773],[1570,795],[1016,795],[994,773]]};
function fidelityMagic63(effect){
 const page=$('nativePage'),api=window.OuroborosMagic61,categories=q('.magic61-categories',page),names=q('.magic42-names',page),info=q('.magic42-info',page);if(!names||!info||!categories)return;
 set(categories,'background','none');art(categories,effect?'18_Active_Effects':'03_Magic',[81,146,322,645],[],[magicContours71.schools]);
 for(const b of qa('.magic61-category',categories)){
  const i=Number(b.dataset.magicCategory),on=b.classList.contains('active');
  for(const n of qa(':scope>span,:scope>.category-icon62',b))set(n,'opacity','1');
  for(const n of qa('svg[data-key="world-row"]',b))set(n,'display','none');
   if(on)art(b,'03_Magic',[82,173,316,68],[[101,183,283,47]],undefined,'reference63-selected');else for(const n of qa('svg[data-key="reference63-selected"]',b))set(n,'display','none');
   for(const n of qa('svg[data-key="reference63-neutral"]',b))set(n,'display','none');
 }
 if(effect){fidelityEffects63(names,info,api);return;}
 for(const n of [names,info]){set(n,'background','none');for(const g of qa(':scope>.concept62-shaped-ground',n))set(g,'display','none');}
 const namesShape=[[414,156],[436,135],[597,135],[646,122],[700,106],[755,122],[805,135],[965,135],[986,156],[986,776],[965,794],[436,794],[414,776]];
 // The 03_Magic PNG contains historic icon tiles and literal spell names.
 // Each row masks that *entire* central cavity. All readable content is live.
 const rowsHole=[[426,211,553,511]];
 art(names,'03_Magic',[414,106,572,688],[[751,152,85,35],[881,152,52,35],...rowsHole,[774,749,64,31]],[magicContours71.names]);
 const cleanList=referenceWell63(names,'list-ground-r71',[12,105,553,511],'black-leather-r62',[0,0,1672,941]);set(cleanList,'z-index','1');
 for(const n of qa('.magic42-rows,.magic28-content',names))set(n,'background','none');
 for(const n of qa(':scope>[data-reference-well^="record-"]',names))set(n,'display','none');
 referenceWell63(names,'count',[337,46,85,35],'03_Magic',[756,681,85,35]);
 referenceWell63(names,'pages',[467,46,52,35],'03_Magic',[890,682,52,35]);
 referenceWell63(names,'forgotten-count',[360,643,64,31],'03_Magic',[435,680,539,42]);
 const filter=q('.magic61-filter',names);if(filter){for(const node of [...filter.childNodes])if(node.nodeType===3){let s=q('.reference63-filter-label',filter);if(!s){s=D.createElement('span');s.className='reference63-filter-label';s.textContent=node.textContent;filter.replaceChild(s,node);}else node.remove();}for(const s of qa('span',filter))set(s,'opacity','1');const input=q('input',filter);if(input){set(input,'opacity','1');box(input,[0,3,27,27]);set(input,'appearance','auto');set(input,'accent-color','#b8d3df');}}
 const count=q('.magic42-count',names);type(count,22*K);const pager=q('.magic42-pager',names);for(const b of qa('button',pager||names))if(pager?.contains(b))set(b,'opacity','1');
 const rows=q('.magic42-rows',names);for(const [visibleIndex,row] of qa('.magic42-row',rows).entries()){
  const record=api.records[api.state.tab]?.[Number(row.dataset.record)],label=q(':scope>strong',row),cost=q('.concept62-row-cost',row),active=row.getAttribute('aria-selected')==='true';
  // All neutral rows use the neutral source cavity. Sampling row six used to
  // preserve the baked Lightning Bolt selection even when nothing was selected.
  const sy=519,src=[434,sy,544,77];
  // Keep the sculpted outer rail; mask the source icon, name and old cost.
  art(row,'03_Magic',src,[[441,sy+3,531,67]],undefined,'reference63-live-row');
  for(const legacy of qa('.magic34-icon,.spell-icon43,[data-reference-well="name"],[data-reference-well="cost"],[data-reference-well="source-star"]',row))legacy.remove();
  for(const oldRow of qa('svg[data-key="reference63-neutral-row"]',row))oldRow.remove();
  const charCount=(record?.name||'').length;
  const px=Math.max(16,Math.min(22,22*34/Math.max(34,charCount)))*K;
  type(label,px);box(label,[30,15,404,48]);set(label,'opacity','1');set(label,'line-height','1.12');
  set(label,'white-space','normal');set(label,'overflow-wrap','anywhere');set(label,'overflow','visible');
  type(cost,22*K);box(cost,[468,16,65,44]);set(cost,'opacity','1');set(cost,'text-align','right');
  const fav=q('.fav',row);if(fav){box(fav,[432,22,26,32]);type(fav,19*K);set(fav,'opacity','1');}
  for(const divider of qa('.concept62-spell-divider',row))set(divider,'display',active?'none':'block');
  const selectedArt=q('svg[data-key="world-selection"]',row);set(selectedArt,'z-index','2');set(selectedArt,'display',active?'block':'none');
 }
 const archive=q('.magic62-archive',names);if(archive){text(archive,'Forgotten ('+String(api.spellManager?.forgotten.size||0)+')');type(archive,24*K);set(archive,'text-align','center');}
 const hole=magicPreview73;
 const title=q('.magic42-title',info),prose=q('.magic42-prose',info);
 const titleMatch=false,proseMatch=false,factsMatch=false; // Live, not baked, content.
 const cells=qa('.spell34-facts>div',info),captionRects=[[1032,679,160,25],[1217,679,162,25],[1406,679,163,25]],captionChanges=cells.map(()=>true);
 art(info,'03_Magic',[994,98,598,697],[hole,...(!titleMatch?[[1106,489,384,39]]:[]),...(!proseMatch?[[1043,552,510,67]]:[]),...(!factsMatch?[[1040,719,156,42],[1219,719,160,42],[1412,719,146,42]]:[]),...captionRects.filter((r,i)=>captionChanges[i])],[magicContours71.info]);
 const nameWell=referenceWell63(info,'name',[112,391,384,39],'03_Magic',[545,680,384,39]);set(nameWell,'display',titleMatch?'none':'block');
 const proseWell=referenceWell63(info,'prose',[49,454,510,67],'03_Magic',[435,680,510,42]);set(proseWell,'display',proseMatch?'none':'block');
 set(q('[data-reference-well="values"]',info),'display','none');for(const[i,r]of [[46,621,156,42],[225,621,160,42],[418,621,146,42]].entries()){const well=referenceWell63(info,'value-'+i,r,'03_Magic',[440,678,518,42]);set(well,'display',factsMatch?'none':'block');}
 box(title,[25,384,548,57]);type(title,27*K);set(title,'letter-spacing',.5*K+'px');set(title,'opacity',titleMatch?'0':'1');
 type(prose,21*K,1.3);set(prose,'font-style','italic');set(prose,'opacity',proseMatch?'0':'1');
 for(const[i,st]of cells.entries()){const label=q('small',st);set(label,'opacity',captionChanges[i]?'1':'0');const r=captionRects[i],well=referenceWell63(info,'fact-label-'+i,[r[0]-994,r[1]-98,r[2],r[3]],'03_Magic',[435,680,200,31]);set(well,'display',captionChanges[i]?'block':'none');set(label,'overflow','hidden');set(label,'white-space','nowrap');label.title=label.textContent;const value=q('strong',st);type(value,22*K);set(value,'opacity',factsMatch?'0':'1');}

}
function footerMagic(effect){
 $('magicFooterFinials86')?.remove();
 const f=$('referenceControls34');if(!f)return;box(f,[340,868,992,40]);clean(f);set(f,'background','none');set(f,'z-index','25');set(f,'display','flex');set(f,'justify-content','center');set(f,'align-items','center');set(f,'gap','0');
 referenceSerif85(f);
 for(const old of qa(':scope>svg.concept62-art,[data-reference-well]',f))set(old,'display','none');
 for(const b of qa(':scope>[data-action]',f)){
  const removed=['schools','spells'].includes(b.dataset.action),hidden=removed||(effect?b.dataset.action!=='close':b.dataset.action==='close');
   set(b,'display',hidden?'none':'inline-flex');set(b,'position','relative');set(b,'inset','auto');set(b,'width','auto');set(b,'height',26*K+'px');set(b,'opacity','1');set(b,'z-index','2');set(b,'padding','0 '+18*K+'px');set(b,'background','none');set(b,'flex','0 0 auto');set(b,'align-items','center');type(b,17.5*K);set(b,'letter-spacing',1.4*K+'px');set(b,'text-transform','uppercase');
   for(const n of qa('span',b))set(n,'opacity','1');const label=q('.key34+span',b);type(label,17.5*K);if(label){set(label,'text-transform','uppercase');set(label,'letter-spacing',1.4*K+'px');}
   for(const key of qa('.key34',b)){set(key,'margin-right',9*K+'px');set(key,'width',26*K+'px');set(key,'height',26*K+'px');if(typeof promptDevice!=='undefined'&&promptDevice==='gamepad')tintController85(key,b.dataset.action==='favorite'?'Y':b.dataset.action==='close'?'B':'');}
 }
 const visBtns=qa(':scope>[data-action]',f).filter(b=>b.style.display!=='none');
 visBtns.forEach((b,idx)=>set(b,'border-left',idx>0?'1px solid rgba(212,206,192,0.28)':'0'));
}
function referenceMaterial63(n,scene='06_Journal',sample=[535,640,1005,170]){if(!n)return;A().referenceSurface(n,{scene,sample});set(n,'isolation','isolate');}
function referenceWell63(parent,key,r,scene,sample,k=K){let n=q(':scope>[data-reference-well="'+key+'"]',parent);if(!n){n=D.createElement('i');n.dataset.referenceWell=key;n.setAttribute('aria-hidden','true');parent.prepend(n);}box(n,r,k);referenceMaterial63(n,scene,sample);set(n,'z-index','0');set(n,'display','block');set(n,'pointer-events','none');return n;}
function renderJournalChrome86(shell,crimson){
 let host=$('journalDossierChrome86');
 if(!host){host=D.createElementNS('http://www.w3.org/2000/svg','svg');host.id='journalDossierChrome86';host.setAttribute('viewBox','0 0 1672 941');host.setAttribute('preserveAspectRatio','none');host.setAttribute('aria-hidden','true');Object.assign(host.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'1',overflow:'visible'});shell.prepend(host);}
 set(host,'display','block');
 const stamp=(crimson?'crimson':'silver')+':v92-journal-mockup';
 if(host.dataset.stamp===stamp)return;
 host.dataset.stamp=stamp;
 const hi=crimson?'#e0b8bc':'#e6e2d6',mid=crimson?'#851822':'#948e80';
 host.innerHTML=`<defs>
  <linearGradient id="jrnRule86" x1="0" y1="0" x2="1" y2="0">
   <stop offset="0%" stop-color="${hi}" stop-opacity="0"/>
   <stop offset="15%" stop-color="${mid}" stop-opacity="0.65"/>
   <stop offset="50%" stop-color="${hi}" stop-opacity="0.88"/>
   <stop offset="85%" stop-color="${mid}" stop-opacity="0.65"/>
   <stop offset="100%" stop-color="${hi}" stop-opacity="0"/>
  </linearGradient>
 </defs>
 <!-- Left heading underline + 2K vertical diamond-capped center spindle at x=665 -->
 <line x1="56" y1="154" x2="642" y2="154" stroke="url(#jrnRule86)" stroke-width="1.2"/>
 <image href="../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r92/journal_vertical_spindle_divider.png" x="653" y="96" width="24" height="752" preserveAspectRatio="none"/>
 <!-- Quest title underline & 2K sculpted Celtic knot divider beneath OBJECTIVES -->
 <line x1="704" y1="224" x2="1592" y2="224" stroke="url(#jrnRule86)" stroke-width="1.2"/>
 <image href="../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r92/journal_objectives_celtic_divider.png" x="704" y="410" width="888" height="44" preserveAspectRatio="xMidYMid meet"/>`;
}
function journal(){
 const scene=$('scene-pause'),shell=q('.pause-shell',scene),side=$('pauseSide'),right=$('pauseRight');if(!shell||!side||!right)return;
 referenceSerif85(shell);
 const crimson=D.documentElement.dataset.weatheredFinish==='crimson';
 const renderWing=window.OuroborosQuestNotifications46?.renderWing;
 shell.dataset.worldJournal82Active='true';clean(shell);box(shell,[0,0,1672,941],C);set(shell,'background','none');set(shell,'overflow','visible');
 for(const n of qa('svg.concept62-art,.concept62-shaped-ground,[data-reference-well],#questBook79,#journalBanner82_0,#journalBanner82_1,#journalListRule82,#journalTitleRule82,#journalObjectivesRule82,#questScenery80',shell))set(n,'display','none');
 renderJournalChrome86(shell,crimson);
 $('journalFooterFinials86')?.remove();
 const content=q('.pause-content',shell);box(content,[0,0,1672,941],C);clean(content);set(content,'background','none');set(content,'overflow','visible');set(content,'z-index','3');
 const scroll=side.closest('.fix36-scroll-shell')||make(content,'questListHost82');box(scroll,worldLayout82.journal.list,C);clean(scroll);set(scroll,'background','none');set(scroll,'overflow','visible');set(side,'display','none');
 const accordion=make(scroll,'questAccordion80');set(shell,'--journal82-unit',C+'px');set(accordion,'--journal82-unit',C+'px');box(accordion,[0,0,worldLayout82.journal.list[2],worldLayout82.journal.list[3]],C);set(accordion,'display','block');set(accordion,'overflow-x','hidden');set(accordion,'overflow-y','auto');set(accordion,'scrollbar-width','thin');
 const families=[['Main','Main Quest','main'],['MagesGuild','College of Winterhold','college'],['Companion','Companions','companions'],['ThievesGuild','Thieves Guild','thieves'],['DarkBrotherhood','Dark Brotherhood','brotherhood'],['Daedric','Daedric Quests','daedric'],['CivilWar','Civil War','civilwar'],['DLC01','Dawnguard','dawnguard'],['DLC02','Dragonborn','dragonborn'],['Misc','Side Quests','side']];
 const sample=questSample(),selectedFamily=sample[0]==='Favor'?'Misc':sample[0],tracked=window.OuroborosQuestPreview42?.tracked;
 const isTracked=Boolean(tracked?.has(pausePage));
 if(accordion.__selection82!==pausePage){accordion.__selection82=pausePage;accordion.__openFamily82=selectedFamily;}
 const stamp=pausePage+'|'+accordion.__openFamily82+'|'+[...(tracked||[])].join(',')+'|'+(crimson?'crimson':'silver')+'|'+Boolean(renderWing)+'|v94';
 if(accordion.dataset.stamp!==stamp){
  accordion.dataset.stamp=stamp;accordion.replaceChildren();
  for(const [family,name,key] of families){
   const entries=questSamples.filter(e=>e[0]===family||(family==='Misc'&&e[0]==='Favor'));if(!entries.length)continue;
   const familyTracked=entries.some(e=>tracked?.has(e[1]));
   const opened=accordion.__openFamily82===family,header=D.createElement('button');header.type='button';header.className='quest82-family';header.setAttribute('aria-expanded',String(opened));header.dataset.family82=key;header.dataset.tracked=String(familyTracked);
   const ornSlot=D.createElement('span');ornSlot.className='quest82-family-ornament';ornSlot.setAttribute('aria-hidden','true');
   const wing=D.createElement('span');wing.className='quest82-wing';ornSlot.append(wing);
   if(renderWing)renderWing(wing,family,94*C,32*C,'left');
   const label=D.createElement('span');label.className='quest82-family-label';label.textContent=name;
   const badge=D.createElement('span');badge.className='quest82-family-count';badge.textContent=String(entries.length);
   const mark=D.createElementNS('http://www.w3.org/2000/svg','svg');mark.classList.add('quest82-family-mark');mark.setAttribute('viewBox','0 0 22 14');mark.setAttribute('aria-hidden','true');const chevron=D.createElementNS(mark.namespaceURI,'path');chevron.setAttribute('d',opened?'M2 11 L11 3 L20 11':'M2 3 L11 11 L20 3');chevron.setAttribute('fill','none');chevron.setAttribute('stroke',crimson?'#d8b8ba':'#d8d2c4');chevron.setAttribute('stroke-width','1.8');chevron.setAttribute('stroke-linecap','round');chevron.setAttribute('stroke-linejoin','round');mark.append(chevron);
   header.append(ornSlot,label);
   if(familyTracked){const track=D.createElement('span');track.className='quest82-track';track.textContent='◆';track.setAttribute('aria-hidden','true');header.append(track);}
   header.append(badge,mark);header.onclick=()=>{accordion.__openFamily82=opened?null:family;journal();};accordion.append(header);
   if(opened)for(const entry of entries){
    const entryTracked=Boolean(tracked?.has(entry[1]));
    const button=D.createElement('button');button.type='button';button.className='quest82-entry';button.dataset.quest82=entry[1];button.dataset.tracked=String(entryTracked);button.setAttribute('aria-current',String(entry[1]===pausePage));button.setAttribute('aria-label',entry[1]+(entryTracked?' (tracked)':''));
    const label=D.createElement('span');label.className='quest82-entry-label';label.textContent=entry[1];
    button.append(label);
    if(entryTracked){const state=D.createElement('span');state.className='quest82-track';state.textContent='◆';state.setAttribute('aria-hidden','true');button.append(state);}
    button.onclick=()=>{pausePage=entry[1];renderPause();journal();};accordion.append(button);
   }
  }
  const selected=q('[aria-current="true"]',accordion);if(selected){const top=selected.offsetTop,bottom=top+selected.offsetHeight;if(top<accordion.scrollTop)accordion.scrollTop=top;else if(bottom>accordion.scrollTop+accordion.clientHeight)accordion.scrollTop=bottom-accordion.clientHeight;}
 }
 const caption=make(shell,'questBookTitle79');text(caption,'QUESTS');box(caption,[56,104,280,44],C);type(caption,33*C,1.15);set(caption,'display','block');set(caption,'text-align','left');set(caption,'letter-spacing','2px');set(caption,'text-transform','uppercase');set(caption,'z-index','4');
 const count=make(shell,'questCount82');text(count,questSamples.length+' Active Quests');box(count,[380,112,260,34],C);type(count,21*C);set(count,'display','block');set(count,'text-align','right');set(count,'color',crimson?'#c9a6aa':'#b8b4a8');set(count,'z-index','4');
 box(right,worldLayout82.journal.detail,C);clean(right);set(right,'background','none');set(right,'padding','0');set(right,'overflow','visible');set(right,'display','block');set(right,'isolation','isolate');set(right,'z-index','4');
 right.dataset.tracked=String(isTracked);
 for(const n of qa('svg:not([data-original-asset81]),canvas,.book-material-canvas,.concept62-objective-label,.quest-wing46,.objective-knot42',right))set(n,'display','none');
 const famEntry=families.find(([f])=>f===selectedFamily);
 let questBadge=$('journalQuestBadge86');
 if(!questBadge){questBadge=D.createElement('div');questBadge.id='journalQuestBadge86';right.append(questBadge);}
 box(questBadge,[10,4,590,46],C);set(questBadge,'display','inline-flex');set(questBadge,'align-items','center');set(questBadge,'justify-content','flex-start');set(questBadge,'gap',12*C+'px');
 const badgeStamp=selectedFamily+'|'+(crimson?'crimson':'silver')+'|'+Boolean(renderWing)+'|v94';
 if(questBadge.dataset.stamp!==badgeStamp){
  questBadge.dataset.stamp=badgeStamp;questBadge.replaceChildren();
  const wl=D.createElement('span');wl.className='questline86-wing left';wl.setAttribute('aria-hidden','true');
  const bt=D.createElement('span');bt.className='questline86-title';bt.textContent=famEntry?famEntry[1]:'Quest Chronicle';
  const wr=D.createElement('span');wr.className='questline86-wing right';wr.setAttribute('aria-hidden','true');
  questBadge.append(wl,bt,wr);
  if(renderWing){renderWing(wl,selectedFamily,118*C,38*C,'left');renderWing(wr,selectedFamily,118*C,38*C,'right');}
 }
 const questBadgeTitle=q('.questline86-title',questBadge);
 if(questBadgeTitle){type(questBadgeTitle,21*C,1.1);set(questBadgeTitle,'letter-spacing',2.4*C+'px');set(questBadgeTitle,'text-transform','uppercase');set(questBadgeTitle,'white-space','nowrap');set(questBadgeTitle,'color',crimson?'#d8b8ba':'#d6ceb8');}
 const heading=q('.quest-heading',right);box(heading,[6,56,888,60],C);set(heading,'display','block');set(heading,'background','none');set(q('img',heading),'display','none');
 const title=q('h2',right);box(title,[0,0,888,58],C);set(title,'display','inline-flex');set(title,'align-items','center');set(title,'width','auto');set(title,'max-width',888*C+'px');type(title,Math.max(30,Math.min(42,42*32/Math.max(32,title?.textContent.length||0)))*C);set(title,'text-transform','none');set(title,'text-align','left');set(title,'justify-content','flex-start');set(title,'gap',14*C+'px');set(title,'margin','0');set(title,'background','none');set(title,'white-space','normal');set(title,'overflow-wrap','anywhere');set(title,'color','#f5efe2');
 const prose=q(':scope>p',right);box(prose,[6,142,884,126],C);type(prose,26.5*C,1.44);set(prose,'margin','0');set(prose,'overflow-y','auto');set(prose,'color','#e4dece');
 const objectives=make(right,'questObjectives80');text(objectives,'OBJECTIVES');box(objectives,[298,280,300,34],C);type(objectives,23*C,1.1);set(objectives,'display','block');set(objectives,'text-align','center');set(objectives,'text-transform','uppercase');set(objectives,'letter-spacing','5px');set(objectives,'color',crimson?'#d8c2c4':'#e6dec8');
 const objective=q(':scope>h3',right);if(objective){const cleanObj=objective.textContent.replace(/^[◆◇\s]+/,'');text(objective,cleanObj);}box(objective,[6,368,884,220],C);type(objective,27*C,1.44);set(objective,'text-transform','none');set(objective,'margin','0');set(objective,'color',isTracked?'#f5efe2':'#b8b1a3');
 $('questTracking82')?.remove();
 const head=q('.pause-head',shell);box(head,worldLayout82.journal.date,C);set(head,'display','block');set(head,'background','none');set(head,'padding','0');set(head,'z-index','4');set(q('.pause-tabs',head),'display','none');
 const date=q(':scope>div:last-child',head);if(date){if(!date.dataset.originalTime82)date.dataset.originalTime82=date.textContent;const value=date.dataset.originalTime82.replace(/\s*·\s*/,'\n');text(date,value);box(date,[0,0,292,56],C);type(date,19.5*C,1.35);set(date,'text-align','right');set(date,'white-space','pre-line');set(date,'background','none');set(date,'color','#c8c0b0');}
 const foot=q('.pause-foot',shell);box(foot,worldLayout82.journal.footer,C);set(foot,'background','none');set(foot,'z-index','4');set(q('.pause-level',shell),'display','none');
 for(const button of qa('button:not([data-journal82])',foot))set(button,'display','none');
  const keyline=q('.keyline',foot)||foot;set(keyline,'gap',36*C+'px');set(keyline,'justify-content','center');set(keyline,'width','100%');
 const trackBtnText=isTracked?'Untrack quest':'Track quest';
 for(const [id,key,label,action] of [['journalTrack82','A',trackBtnText,()=>{if(tracked){tracked.has(pausePage)?tracked.delete(pausePage):tracked.add(pausePage);window.OuroborosQuestPreview42.renderHUD();renderPause();journal();}}],['journalMap82','X','Show on map',()=>window.OuroborosUnified44?.select(3)]]){
  let button=$(id);if(!button){button=D.createElement('button');button.id=id;button.dataset.journal82='true';const glyph=D.createElement('span');glyph.className='key';glyph.dataset.gamepad=key;glyph.dataset.keyboard=id==='journalTrack82'?'Enter':'M';const span=D.createElement('span');span.className='journal82-btn-label';span.textContent=label;button.append(glyph,span);keyline.append(button);}else{const span=q('.journal82-btn-label',button);if(span&&span.textContent!==label)span.textContent=label;}button.onclick=action;set(button,'display','inline-flex');set(button,'gap',8*C+'px');set(button,'align-items','center');set(button,'padding','0');set(button,'border','0');set(button,'background','none');type(button,21.5*C);const glyph=q('.key',button),pad=typeof promptDevice!=='undefined'&&promptDevice==='gamepad',cap=pad?key:glyph.dataset.keyboard;button.setAttribute('aria-label',cap+': '+label);glyph.setAttribute('aria-hidden','true');set(glyph,'padding','0');set(glyph,'width',(pad?30:52)*C+'px');set(glyph,'height',30*C+'px');set(glyph,'min-width','0');set(glyph,'background','none');set(glyph,'border',pad?'0':(crimson?'1px solid #851822':'1px solid #a4aaa1'));set(glyph,'border-radius',pad?'0':'3px');if(glyph.dataset.cap82!==cap){glyph.dataset.cap82=cap;glyph.replaceChildren();if(pad){const svg=D.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('width','100%');svg.setAttribute('height','100%');const rim=D.createElementNS(svg.namespaceURI,'circle');rim.setAttribute('cx','16');rim.setAttribute('cy','16');rim.setAttribute('r','14');rim.setAttribute('fill',key==='A'?'#264a17':'#0f4262');rim.setAttribute('stroke','#b7bfb5');rim.setAttribute('stroke-width','1.6');const edge=D.createElementNS(svg.namespaceURI,'circle');edge.setAttribute('cx','16');edge.setAttribute('cy','16');edge.setAttribute('r','11.5');edge.setAttribute('fill','none');edge.setAttribute('stroke',key==='A'?'#588d30':'#287cad');edge.setAttribute('stroke-width','1');const letter=D.createElementNS(svg.namespaceURI,'text');letter.setAttribute('x','16');letter.setAttribute('y','22');letter.setAttribute('fill','#f1f2ed');letter.setAttribute('font-family','Arial,sans-serif');letter.setAttribute('font-size','18');letter.setAttribute('text-anchor','middle');letter.textContent=key;svg.append(rim,edge,letter);glyph.append(svg);}else text(glyph,cap);}
   if(pad)tintController85(glyph,key);
  }
  A().applySharedContent79(shell,'journal',C);nav('06_Journal');
}
function releaseJournal63(){
 for(const id of ['questBook79','questBookTitle79','questAccordion80','questScenery80','questObjectives80','questCount82','questTracking82','journalTrack82','journalMap82','journalListRule82','journalTitleRule82','journalObjectivesRule82','journalBanner82_0','journalBanner82_1','journalDossierChrome86','journalQuestBadge86','journalFooterFinials86'])set($(id),'display','none');
 const shell=q('#scene-pause .pause-shell');if(!shell)return;
  releaseReferenceSerif85(shell);
 if(shell.dataset.worldJournal82Active==='true'){delete shell.dataset.worldJournal82Active;
  // R84: hand the shared date header back untouched. It used to keep the Journal's
  // position and stay visible, so it was drawn over the System and General Stats headings.
  {const head84=q('.pause-head',shell),date84=q('.pause-head>div:last-child',shell);for(const p of ['position','left','top','width','height','margin','transform','inset','display','background','padding'])head84?.style.removeProperty(p);for(const p of ['position','left','top','width','height','margin','transform','inset','font-family','font-size','line-height','font-weight','letter-spacing','color','text-align','white-space','background'])date84?.style.removeProperty(p);}
  for(const button of qa('.pause-foot button:not([data-journal82])',shell))button.style.removeProperty('display');q('.pause-tabs',shell)?.style.removeProperty('display');const date=q('.pause-head>div:last-child',shell);if(date?.dataset.originalTime82){text(date,date.dataset.originalTime82);delete date.dataset.originalTime82;}}
 for(const n of qa('.concept62-journal-list-title,.concept62-objective-label,[data-reference-well],svg.concept62-art[data-scene="06_Journal"]',shell))set(n,'display','none');
}
const dialogueChoices62=['Do you have any work?','I’d like to rent a room.','What can you tell me about Whiterun?','Goodbye.'];
let dialogueFixtureReady62=false;
function dialogueFixture(){
 const scene=$('scene-dialogue'),frame=$('dialogueRuntime'),list=$('choiceList');if(!scene||!frame||!list)return;
 const world=q('.world',scene)||scene;
 set(world,'background','#0b0e12 url("../runtime/45-Dialogue/PrismaUI/views/OuroborosDialogue/assets/concepts-v2/dialogue-world-r62.png") center/cover no-repeat');
 scene.dataset.worldFixture79='tavern';
 for(const n of qa('.traveller,.portrait-figure,.dialogue-character,.npc-figure',scene))set(n,'display','none');
 if(!dialogueFixtureReady62){
  dialogueFixtureReady62=true;
  window.startDialogue=function(line){const w=frame.contentWindow;if(!w?.RelicDialogue)return;dialogueLine++;w.RelicDialogue.update({epoch:1,line:dialogueLine,text:typeof line==='string'?line:'There is always work for those willing to look.',speaker:'Hulda',cps:30,portraitEnabled:true,portraitToken:previewPortraitToken,portrait:'',width:56,bottom:70/941*100});};
  list.replaceChildren();dialogueChoices62.forEach((label,i)=>{const b=fixtureButton(list,label,()=>{highlightReply(b);if(i===3)showScene('hud');else startDialogue(['There is always work for those willing to look.','Sure thing. It’s yours for a day.','Whiterun has been good to me. There’s a place here for anyone willing to work.'][i]);});b.dataset.fixtureReply62=String(i);b.className='dialogue-reply';b.tabIndex=-1;b.addEventListener('focus',()=>highlightReply(b));if(i===0)highlightReply(b);});
  frame.addEventListener('load',()=>{startDialogue();schedule();});startDialogue();
 }
 try{
  const doc=frame.contentDocument,img=doc?.getElementById('portrait');
  if(doc?.head){
   const r92Base=new URL('../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r92/',location.href).href;
   let st=doc.getElementById('r92DialogueIframeTheme');
   if(!st){st=doc.createElement('style');st.id='r92DialogueIframeTheme';doc.head.appendChild(st);}
   st.textContent=`
    .portrait-frame>.portrait-book-frame, .speech>.speech-book-frame, .nordic-frame71 {
     display: none !important;
    }
    .portrait-frame {
     background: rgba(8,9,11,0.95) !important;
     clip-path: none !important;
     border: 0 !important;
     filter: drop-shadow(0 8px 20px rgba(0,0,0,0.88)) !important;
    }
    .portrait-window {
     clip-path: none !important;
     background: #07080a !important;
    }
    .portrait-frame::after {
     content: "" !important;
     display: block !important;
     position: absolute !important;
     inset: 0 !important;
     pointer-events: none !important;
     z-index: 6 !important;
     background: url("${r92Base}dialogue_portrait_frame_9slice.png") center / 100% 100% no-repeat !important;
    }
    .speech {
     background: linear-gradient(180deg, rgba(14,15,18,0.94) 0%, rgba(8,9,11,0.97) 100%) !important;
     border: 0 !important;
     box-shadow: 0 12px 28px rgba(0,0,0,0.88), inset 0 0 24px rgba(0,0,0,0.68) !important;
    }
    .speech::after {
     content: "" !important;
     display: block !important;
     position: absolute !important;
     inset: 0 !important;
     pointer-events: none !important;
     z-index: -1 !important;
     background: url("${r92Base}dialogue_subtitle_frame_9slice.png") center / 100% 100% no-repeat !important;
    }
    h1 {
     color: #ece6d8 !important;
     letter-spacing: 0.16em !important;
     text-transform: uppercase !important;
    }
    .line-rule {
     height: 16px !important;
     margin: 2px auto 6px !important;
     width: 84% !important;
     background: url("${r92Base}dialogue_speaker_triple_diamond_divider.png") center / 100% 100% no-repeat !important;
     border: 0 !important;
    }
    .line-rule::before, .line-rule::after, .line-rule * {
     display: none !important;
     content: none !important;
    }
    #subtitle {
     color: #e4ded0 !important;
    }
   `;
  }
  if(img){const owner=img.parentElement,unit=owner.clientWidth/170;const url=new URL(A().url('10_Dialogue'),location.href).href;if(previewPortrait){if(img.src!==url)img.src=url;img.hidden=false;const missing=doc.getElementById('portrait-missing');if(missing)missing.hidden=true;}else{img.hidden=true;const missing=doc.getElementById('portrait-missing');if(missing)missing.hidden=false;}set(img,'position','absolute');set(img,'width',1672*unit+'px');set(img,'height',941*unit+'px');set(img,'left',-69*unit+'px');set(img,'top',-666*unit+'px');set(img,'max-width','none');set(img,'object-fit','fill');img.dataset.offlineConceptPortrait='Hulda';}
 }catch(_){/* Native PrismaUI owns its separate real portrait packet. */}
}
function dialogue(){
 dialogueFixture();const scene=$('scene-dialogue');if(!scene)return;const choices=q('.choices',scene),list=$('choiceList');
 const lbTop=make(scene,'kcd2LetterboxTop','kcd2-letterbox top'),lbBot=make(scene,'kcd2LetterboxBottom','kcd2-letterbox bottom');
 box(lbTop,[0,0,1672,42],C);set(lbTop,'z-index','3');set(lbTop,'pointer-events','none');
 box(lbBot,[0,885,1672,56],C);set(lbBot,'z-index','3');set(lbBot,'pointer-events','none');
 $('kcd2Standing86')?.remove();
 if(choices){
  $('kcd2ChoicesHeader86')?.remove();
  box(choices,[1030,526,594,341],C);clean(choices);set(choices,'background','none');set(choices,'padding','0');set(choices,'overflow','visible');set(choices,'z-index','5');
  for(const old of qa(':scope>.book-frame-canvas,:scope>.book-material-canvas,:scope>.dialogue-choice-material70,:scope>svg.concept62-art,:scope>.menu-skin',choices))set(old,'display','none');
  const vellum=make(choices,'kcd2ChoicesVellum86','kcd2-choices-vellum');box(vellum,[4,4,586,333],C);set(vellum,'z-index','0');set(vellum,'pointer-events','none');
  const frameBox=make(choices,'kcd2ChoicesFrame86','kcd2-choices-frame');box(frameBox,[0,0,594,341],C);set(frameBox,'z-index','1');set(frameBox,'pointer-events','none');set(frameBox,'overflow','visible');
  if(frameBox.dataset.built!=='r92'){
   frameBox.dataset.built='r92';
   frameBox.innerHTML='<img src="../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r92/dialogue_choices_frame_9slice.png" alt="" style="width:100%;height:100%;display:block;pointer-events:none;"/>';
  }
 }
 if(list){
  box(list,[16,20,562,302],C);clean(list);set(list,'background','none');set(list,'display','block');set(list,'overflow-y','auto');set(list,'overflow-x','hidden');set(list,'padding','0');set(list,'z-index','3');
  for(const b of qa('button',list)){
   clean(b);set(b,'position','relative');set(b,'display','block');set(b,'width','100%');set(b,'height','auto');set(b,'min-height',62*C+'px');set(b,'max-height','none');set(b,'padding',13*C+'px '+28*C+'px');
   b.style.removeProperty('background');
   type(b,23*C,1.3);b.style.removeProperty('color');set(b,'text-align','left');set(b,'white-space','normal');set(b,'overflow-wrap','break-word');set(b,'margin','0');set(b,'z-index','2');
  }
 }
 const exit=q('.exitbox',scene)||$('dialogueExit');
 if(exit){
  box(exit,[1324,884,300,44],C);clean(exit);set(exit,'background','url("../runtime/15-Ouroboros-Menu-Theme/Interface/Ouroboros/r92/dialogue_prompt_pill_9slice.png") center / 100% 100% no-repeat');set(exit,'z-index','6');type(exit,19.5*C);set(exit,'padding','0 '+18*C+'px');set(exit,'display','flex');set(exit,'align-items','center');set(exit,'justify-content','center');set(exit,'gap',20*C+'px');
  for(const n of qa('svg.concept62-art',exit))set(n,'display','none');
  const pad=typeof promptDevice!=='undefined'&&promptDevice==='gamepad';
  let sel=$('dialogueSelect62');
  if(!sel&&exit.id!=='dialogueExit'){
   sel=D.createElement('button');sel.id='dialogueSelect62';sel.type='button';
   const g=D.createElement('span');g.className='key';g.dataset.keyboard='Enter';g.dataset.gamepad='A';
   const lbl=D.createElement('span');lbl.textContent='Select';
   sel.append(g,D.createTextNode(' '),lbl);
   sel.onclick=()=>{const act=list?.querySelector('.active');if(act)act.click();};
   exit.prepend(sel);
  }
  const stylePromptBtn=(btn,k,kb)=>{
   if(!btn)return;
   type(btn,19.5*C);set(btn,'padding','0');set(btn,'background','none');set(btn,'border','0');set(btn,'display','inline-flex');set(btn,'align-items','center');set(btn,'gap',8*C+'px');set(btn,'color','#e8e2d6');set(btn,'cursor','pointer');
   const g=q('.key',btn);
   if(g){
    const face=pad?k:kb;
    g.textContent=face;
    set(g,'display','inline-flex');set(g,'align-items','center');set(g,'justify-content','center');set(g,'text-align','center');set(g,'line-height','1');set(g,'letter-spacing','0');set(g,'text-indent','0');set(g,'margin','0');set(g,'position','static');set(g,'transform','none');
    if(pad){
     g.dataset.concept62Glyph=k;
     const tones={A:['#4e7a27','#244612','#0d1c07'],B:['#9e3c2b','#661b14','#240806']}[k]||['#6a7478','#384044','#16191b'];
     set(g,'width',26*C+'px');set(g,'height',26*C+'px');set(g,'min-width','0');set(g,'padding','0');set(g,'font-size',15*C+'px');set(g,'border-radius','50%');set(g,'border','1.5px solid #c8c4bc');set(g,'color','#f5f1e4');
     set(g,'background','linear-gradient(180deg,'+tones.join(',')+')');set(g,'box-shadow','inset 0 0 0 2px '+tones[2]+',0 1px 3px #000');
    }else{
     delete g.dataset.concept62Glyph;
     set(g,'width','auto');set(g,'padding','0 '+8*C+'px');set(g,'height',26*C+'px');set(g,'min-width',34*C+'px');set(g,'border','1px solid #b8b4aa');set(g,'border-radius',3*C+'px');set(g,'background','linear-gradient(180deg,#202226,#0e1013)');set(g,'box-shadow','inset 0 1px 0 rgba(255,255,255,.16),0 1px 2px #000');set(g,'color','#ece6d8');set(g,'font-size',14.5*C+'px');
    }
   }
  };
  for(const b of qa('button',exit))if(b.id!=='dialogueExit'&&b.id!=='dialogueSelect62')set(b,'display','none');
  stylePromptBtn(sel,'A','Enter');
  stylePromptBtn($('dialogueExit'),'B','Tab');
  for(const n of [...exit.children])if(!n.classList.contains('concept62-art'))set(n,'opacity','1');
 }
}

function releaseWorldModal62(force=false){
 const popup=$('popup');if(!popup?.dataset.conceptWorldModal)return;
 const owned=popup.classList.contains('actions34')&&!popup.classList.contains('item-details61')||popup.classList.contains('spell-archive62')&&!popup.classList.contains('confirm62');
 if(!force&&!popup.hidden&&owned)return;
 for(const key of ['position','left','top','right','bottom','width','height','transform','margin','inset','padding','max-height','overflow','clip-path','background','background-image','background-color','background-size','background-position','background-repeat','isolation'])popup.style.removeProperty(key);
 for(const node of qa(':scope>svg.concept62-art,:scope>.concept62-shaped-ground',popup))node.remove();
 delete popup.dataset.conceptWorldModal;
}
const inspectOuter62=[[45,97],[68,70],[301,70],[338,57],[494,57],[515,55],[798,55],[835,32],[872,55],[1158,55],[1183,69],[1601,69],[1626,97],[1626,878],[1604,904],[67,904],[45,878]];
let inspectState62=null;
function closeModelInspect62(){
 if(!inspectState62)return;const old=inspectState62;inspectState62=null;
 window.OuroborosItemModels?.clear(old.well);const popup=$('popup');popup.replaceChildren(...old.nodes);popup.classList.remove('model-inspection62');popup.hidden=$('veil').hidden=true;
 if(old.style===null)popup.removeAttribute('style');else popup.setAttribute('style',old.style);
 if(old.origin?.isConnected)old.origin.focus({preventScroll:true});
}
function openModelInspect62(node){
 const morph=window.OuroborosMorph62;if(morph&&!morph.isForwarding())return morph.action(()=>openModelInspect62(node),'modal-open',{scope:'modal',exit:false});
 if(inspectState62)closeModelInspect62();if(!node?.isConnected)return false;
 const record=window.OuroborosInventoryInspect?.model(node);if(!record)return false;
 window.OuroborosInventoryInspect.close();releaseWorldModal62(true);
 const popup=$('popup');inspectState62={origin:node,nodes:[...popup.childNodes],style:popup.getAttribute('style'),record,well:null};
 popup.replaceChildren();popup.classList.add('model-inspection62');popup.hidden=$('veil').hidden=false;
 box(popup,[45,32,1581,872],C);clean(popup);set(popup,'padding','0');set(popup,'max-width','none');set(popup,'max-height','none');set(popup,'overflow','visible');set(popup,'clip-path','none');set(popup,'z-index','1500');
 shapedMaterial(popup,[45,32,1581,872],inspectOuter62);
 art(popup,'16_Item_Inspect',[45,32,1581,872],[[620,95,432,57],[73,184,1526,629],[1400,149,180,40]],[inspectOuter62]);
 const name=D.createElement('h2');name.textContent=record.name;popup.append(name);box(name,[355,59,872,68],C);type(name,52*C);set(name,'letter-spacing',.5*C+'px');set(name,'text-transform','uppercase');set(name,'text-align','center');set(name,'z-index','3');
 const subtitle=D.createElement('p');subtitle.textContent='Item inspection';popup.append(subtitle);box(subtitle,[450,121,681,40],C);type(subtitle,29*C);set(subtitle,'text-transform','uppercase');set(subtitle,'letter-spacing',4*C+'px');set(subtitle,'text-align','center');set(subtitle,'z-index','3');set(subtitle,'opacity','0');
 const well=D.createElement('div');well.className='concept62-inspect-model';popup.append(well);box(well,[48,170,1485,610],C);set(well,'z-index','3');set(well,'overflow','hidden');inspectState62.well=well;
 window.OuroborosItemModels?.show(well,{owner:record.owner,itemId:record.id,instanceId:record.instanceId,formId:record.formId,name:record.name});
 const footer=D.createElement('div');footer.className='concept62-inspect-footer';popup.append(footer);box(footer,[260,796,1061,55],C);set(footer,'display','flex');set(footer,'justify-content','space-evenly');set(footer,'align-items','center');set(footer,'z-index','3');
 for(const label of ['L  Orbit','R  Zoom']){const hint=D.createElement('span');hint.textContent=label;footer.append(hint);type(hint,26*C);set(hint,'opacity','0');}
 const reset=fixtureButton(footer,'Y  Reset',()=>window.OuroborosItemModels?.control(well,'reset'));
 const close=fixtureButton(footer,'B  Close',closeModelInspect62);close.id='popupNo';
 for(const button of [reset,close]){type(button,26*C);set(button,'opacity','0');set(button,'padding','0');set(button,'border','0');set(button,'background','none');set(button,'position','relative');}
 const control=(op,value)=>window.OuroborosItemModels?.control(well,op,value);
 well.onpointerdown=e=>{if(e.button!==0)return;well.setPointerCapture(e.pointerId);let x=e.clientX,y=e.clientY;well.onpointermove=next=>{control('orbit',{x:(next.clientX-x)/100,y:(next.clientY-y)/100});x=next.clientX;y=next.clientY;};well.onpointerup=()=>{well.onpointermove=null;};};
 well.onwheel=e=>{e.preventDefault();control('zoom',-Math.sign(e.deltaY)*.12);};close.focus();return true;
}
window.OuroborosConceptModelInspect62={open:openModelInspect62,close:closeModelInspect62,active:()=>!!inspectState62,state:()=>inspectState62?{active:true,name:inspectState62.record.name,identity:{owner:inspectState62.record.owner,itemId:inspectState62.record.id,instanceId:inspectState62.record.instanceId,formId:inspectState62.record.formId},modelState:inspectState62.well.dataset.modelState}:{active:false},handlePad(p,edge){if(!inspectState62)return false;if(edge(1)||edge(8)){closeModelInspect62();return true;}const well=inspectState62.well,axis=i=>Math.abs(p.axes?.[i]||0)>.16?p.axes[i]:0;window.OuroborosItemModels?.control(well,'orbit',{x:axis(0)*.04,y:axis(1)*.04});if(axis(3))window.OuroborosItemModels?.control(well,'zoom',-axis(3)*.025);if(edge(3))window.OuroborosItemModels?.control(well,'reset');return true;}};
window.addEventListener('ouroboros-route-changed',closeModelInspect62);
window.addEventListener('keydown',e=>{if(!inspectState62)return;if(['Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown','KeyR'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape')closeModelInspect62();else{const well=inspectState62.well;if(e.code==='KeyR')window.OuroborosItemModels?.control(well,'reset');else if(e.code.startsWith('Page'))window.OuroborosItemModels?.control(well,'zoom',e.code==='PageUp'?.1:-.1);else window.OuroborosItemModels?.control(well,'orbit',{x:e.code==='ArrowLeft'?-.08:e.code==='ArrowRight'?.08:0,y:e.code==='ArrowUp'?-.08:e.code==='ArrowDown'?.08:0});}}},true);
function fidelityActions63(popup,list,eq){
 const slots=[171,208,246,276,307,347,379,420,450,490,520,550,590,620,650,680],sourceLabels=['Equipment & loadouts','Inspect selected item','Drop selected item','Split selected stack','Recharge selected item','Rotate held item left','Rotate held item right','Sort inventory','Trash','Items','Quest items','Keys','Level up','Edit item definitions','Inventory artwork','Settings'];
 const buttons=qa(':scope>button',list),holes=slots.filter((y,i)=>eq||buttons[i]?.textContent.trim()!==sourceLabels[i]).map(y=>[682,y+3,321,29]);holes.push([650,205,372,42]);if(eq)holes.push([678,124,317,42]);
 set(popup,'background','none');set(popup,'clip-path','none');art(popup,'15_Item_Actions',[637,75,400,787],holes,[[[637,121],[659,103],[811,103],[836,75],[861,103],[1016,103],[1037,121],[1037,828],[1017,846],[854,846],[836,862],[818,846],[657,846],[637,828]]]);
 for(const[y,i]of slots.map((y,i)=>[y,i])){const w=referenceWell63(popup,'action-'+i,[45,y-75+3,321,29],'06_Journal',[560+(i%3)*40,681+(i%2)*45,321,29],C);set(w,'display',eq||buttons[i]?.textContent.trim()!==sourceLabels[i]?'block':'none');}
 referenceWell63(popup,'old-selection',[13,130,372,42],'06_Journal',[550,680,372,42],C);
 const title=q(':scope>h2',popup);set(title,'opacity',eq?'1':'0');type(title,27*C);
 box(list,[22,96,356,608],C);for(const[i,b]of buttons.entries()){const sy=slots[i]??(717+(i-16)*34);box(b,[0,sy-171,356,i===1?38:34],C);set(b,'padding',2*C+'px '+29*C+'px');type(b,24*C);set(b,'line-height',30*C+'px');set(b,'white-space','nowrap');set(b,'overflow','hidden');set(b,'color',!eq&&b.textContent.trim()===sourceLabels[i]?'transparent':'var(--concept62-ink)');set(b,'text-shadow','none');}
 const back=q('#popupNo',popup);box(back,[22,640,356,44],C);set(back,'opacity','0');
}
function actions(){
 const popup=$('popup');if(!popup||popup.hidden||!popup.classList.contains('actions34')||popup.classList.contains('item-details61'))return;
 const eq=!!q('.equipment-manager34',popup);popup.dataset.conceptWorldModal='actions';clean(popup);box(popup,[637,75,400,787],C);material(popup);set(popup,'max-height','none');set(popup,'overflow','visible');set(popup,'padding','0');set(popup,'clip-path','polygon(0 4%,8% 1%,43% 1%,50% 0,57% 1%,92% 1%,100% 4%,100% 97%,93% 100%,7% 100%,0 97%)');
 art(popup,'15_Item_Actions',[637,75,400,787],[[678,124,317,42],[659,171,356,607],[676,784,326,47]]);
 const title=q(':scope>h2',popup);box(title,[30,47,340,52],C);type(title,29*C);set(title,'text-align','center');set(title,'text-transform','uppercase');set(title,'z-index','3');
 const list=q('.action-list34,.equipment-manager34',popup);box(list,[22,98,356,600],C);set(list,'display','block');set(list,'overflow-y','auto');set(list,'padding','0');set(list,'z-index','3');for(const b of qa(':scope>button',list)){clean(b);set(b,'display','block');set(b,'position','relative');set(b,'width','100%');set(b,'min-height',39*C+'px');set(b,'height','auto');set(b,'padding',6*C+'px '+22*C+'px');set(b,'margin','0');set(b,'background','none');type(b,(eq?24:26)*C);set(b,'text-align','left');set(b,'white-space','normal');set(b,'line-height','1.18');if(b===D.activeElement)art(b,'15_Item_Actions',[651,205,371,41],[[664,213,342,24]],undefined,'world-selection');else qa('svg[data-key="world-selection"]',b).forEach(n=>set(n,'display','none'));for(const img of qa('img',b)){set(img,'display','inline-block');set(img,'width',30*C+'px');set(img,'height',30*C+'px');set(img,'margin-right',9*C+'px');}}
 const back=q('#popupNo',popup);box(back,[45,714,310,49],C);clean(back);set(back,'background','none');type(back,25*C);set(back,'z-index','3');set(back,'text-align','center');set(back,'padding','0');fidelityActions63(popup,list,eq);
}
function fidelityArchive63(popup,canvas,rows){
 set(popup,'background','none');const shape=[[409,217],[431,198],[757,198],[790,193],[837,176],[884,193],[913,198],[1241,198],[1263,217],[1263,766],[1244,787],[428,787],[409,766]];
 const pageLabel=qa(':scope>p',canvas).find(n=>/^\d+\s*\//.test(n.textContent.trim())),pageMatches=pageLabel?.textContent.replace(/\s+/g,'')==='1/1';art(popup,'17_Forgotten_Spells',[409,176,854,611],[[459,349,755,267],...(!pageMatches?[[800,632,104,41]]:[])],[shape]);set(pageLabel,'opacity','1');if(!pageMatches)referenceWell63(popup,'page-number',[391,456,104,41],'17_Forgotten_Spells',[490,665,104,41],C);else set(q('[data-reference-well="page-number"]',popup),'display','none');
 for(const n of qa('h2,:scope>p:not(.reference63-pages)',canvas))if(!/^\d+\s*\//.test(n.textContent.trim()))set(n,'opacity','0');
 for(const n of qa('.concept62-archive-footer',canvas))set(n,'opacity','0');
 box(rows,[50,173,755,267],C);const original=['Candlelight','Oakflesh','Bound Sword'];for(const[i,row]of qa('.spell62-row',rows).entries()){
  const strong=q('strong',row),plugin=q('small',row),button=q('button',row),name=strong?.textContent.trim()||'',si=original.indexOf(name),known=si>=0&&plugin?.textContent.trim()==='Skyrim.esm',ri=known?si:i%3,sy=349+ri*89;
  const recordArt=art(row,'17_Forgotten_Spells',[459,sy,755,89],[...(!known?[[589,sy+7,398,70],[491,sy+10,66,62]]:[]),[1001,sy+21,199,42]],undefined,'reference63-archive-record');set(recordArt,'z-index','1');set(strong,'opacity','1');set(plugin,'opacity','1');set(q('.concept62-archive-icon',row),'opacity',known?'0':'1');
  if(!known){const well=referenceWell63(row,'record',[130,7,398,70],'06_Journal',[600,680,398,70],C);set(well,'display','block');const icon=q('.concept62-archive-icon',row);if(rowIcons[name]){sourceIcon(icon,'03_Magic',rowIcons[name]);set(icon,'opacity','1');}else{set(icon,'opacity','0');referenceWell63(row,'record-icon',[32,10,66,62],'06_Journal',[600,680,66,62],C);}}else set(q('[data-reference-well="record"]',row),'display','none');
  box(button,[542,21,199,42],C);set(button,'opacity','1');set(button,'color','#e7e3dc');set(button,'text-shadow','none');art(button,'17_Forgotten_Spells',button===D.activeElement?[1001,370,199,42]:[1001,459,199,42],[],undefined,'world-restore');type(strong,27*C);type(plugin,22*C);
 }
 const close=q('#popupNo',canvas);set(close,'opacity','0');for(const b of qa('[data-archive-page]',canvas))set(b,'opacity','0');
}
function fidelityEffects63(names,info,api){
 for(const host of [names,info]){set(host,'background','none');for(const g of qa(':scope>.concept62-shaped-ground',host))set(g,'display','none');}
 const records=['Resist Frost','The Warrior Stone','Fortify Health','Carry Slots'],sources=['Nord Blood','Standing Stone','Potion of Health','Potion of Strength'],times=['Permanent','Permanent','00:45','05:00'];
 const count=q('.magic42-count',names),pager=q('.magic42-pager',names),pageValue=q('span',pager),countMatches=count?.textContent.replace(/\s+/g,'').toLowerCase()==='4effects',pageMatches=pageValue?.textContent.replace(/\s+/g,'')==='1/1';
 const effectFilter=api.state.effectFilter||'ALL',filterOutline=[[448,233],[467,207],[935,207],[955,233],[935,260],[467,260]];
 art(names,'18_Active_Effects',[414,106,572,688],[[434,283,544,396],...(!countMatches?[[454,746,120,35]]:[]),...(!pageMatches?[[683,746,85,35]]:[]),...(effectFilter==='ALL'?[]:[filterOutline])]);
 set(q('.magic61-filter',names),'display','none');set(count,'opacity','1');set(pageValue,'opacity','1');for(const b of qa('button',pager))set(b,'opacity','0');
 for(const[key,r,match]of [['effect-count',[40,640,120,35],countMatches],['effect-page',[269,640,85,35],pageMatches]]){const well=referenceWell63(names,key,r,'06_Journal',[600,680,r[2],r[3]]);set(well,'display',match?'none':'block');}

 set(q('.magic42-title',names),'opacity','0');const tabs=q('.concept62-effect-tabs',names);if(tabs){for(const b of qa('button',tabs)){set(b,'color','transparent');set(b,'text-shadow','none');for(const s of qa('svg',b))set(s,'display','none');}for(const s of qa(':scope>svg',tabs))set(s,'display','none');}
 const filterGround=referenceWell63(names,'filter-rail',[34,101,507,53],'18_Active_Effects',[441,680,507,53]);
 set(filterGround,'clip-path','polygon(0 49%,3.75% 0,96% 0,100% 49%,96% 100%,3.75% 100%)');set(filterGround,'display',effectFilter==='ALL'?'none':'block');
 if(tabs){box(tabs,[35,103,503,49]);for(const[i,b]of qa('button',tabs).entries()){
  box(b,[i*167,0,167,49]);set(b,'overflow','visible');
  for(const n of qa('.reference63-filter-caption,[data-reference-well="filter-all"],[data-reference-well="filter-caption"],.reference63-all-ink',b))set(n,'display','none');
  if(effectFilter==='ALL')continue;
  const cap=[[780,211],[932,211],[940,219],[951,233],[940,248],[932,257],[780,257]];
  let plate;if(i===0){
   plate=art(b,'18_Active_Effects',[780,209,173,49],[[800,218,132,29]],[cap],'reference63-filter-neutral');set(plate,'transform','scaleX(-1)');
   referenceWell63(b,'filter-caption',[20.3,9.5,127.4,28],'18_Active_Effects',[628,218,29,29]);
   let ink=q('.reference63-all-ink',b);if(!ink){ink=D.createElement('span');ink.className='reference63-all-ink';b.append(ink);}text(ink,'ALL');box(ink,[0,0,167,49]);type(ink,25*K);set(ink,'display','grid');set(ink,'place-items','center');set(ink,'font-style','normal');set(ink,'z-index','2');set(ink,'pointer-events','none');
  }else if(i===1)plate=art(b,'18_Active_Effects',[620,209,167,49],[],[[620,211,167,46]],'reference63-filter-neutral');
  else plate=art(b,'18_Active_Effects',[780,209,173,49],[],[cap],'reference63-filter-neutral');
  set(plate,'display','block');if(i!==0)set(plate,'transform','none');
  if(b.dataset.filter62===effectFilter){const frame=art(b,'18_Active_Effects',[449,209,175,49],[[472,218,132,29]],[[[451,233],[467,212],[474,210],[607,210],[624,233],[607,256],[474,257],[467,254]]],'reference63-filter-active');set(frame,'z-index','2');set(frame,'display','block');}
 }}
 const rows=q('.magic42-rows',names);for(const row of qa('.magic42-row',rows)){
  const record=api.records[3]?.[Number(row.dataset.record)],i=records.indexOf(record?.name),known=i>=0&&record.source===sources[i]&&record.remaining===times[i],si=i>=0?i:0,sy=283+si*99,active=row.getAttribute('aria-selected')==='true';
  art(row,'18_Active_Effects',[434,sy,544,99],known?[]:[[541,sy+8,426,79],[442,sy+4,87,89]],si===2&&!active?[[449,sy+14,515,73]]:undefined,'reference63-effect-record');
  if(si===2&&!active)art(row,'18_Active_Effects',[434,283,544,99],[[449,297,515,73]],undefined,'reference63-effect-neutral');else for(const n of qa('svg[data-key="reference63-effect-neutral"]',row))set(n,'display','none');
  for(const n of qa(':scope>strong,:scope>small,.magic34-icon,.concept62-row-cost',row))set(n,'opacity','1');
  for(const n of qa('.concept62-spell-divider',row))set(n,'display','none');const sel=q('svg[data-key="world-selection"]',row);set(sel,'z-index','2');set(sel,'display',active&&si!==2?'block':'none');
 }
 const title=q('.magic42-title',info),selected=api.records[3]?.[api.state.selected[3]],same=selected?.name==='Fortify Health'&&selected.source==='Potion of Health'&&selected.remaining==='00:45'&&selected.strength==='20 points'&&selected.description==='Health is increased by 20 points.';
 art(info,'18_Active_Effects',[994,98,598,697],same?[]:[[1068,291,477,50],[1084,342,420,39],[1086,462,168,47],[1359,462,189,47],[1071,535,453,15],[1044,610,511,59],...(selected?.passive?[[1041,416,259,33]]:[])]);
 for(const n of qa('.concept62-effect-heading',info))set(n,'opacity','0');for(const n of qa('.magic42-title,.magic42-effect-source,.magic42-effect-stat,.magic42-prose',info))set(n,'opacity',same?'0':'1');
 const statFields=qa('.magic42-effect-stat',info);for(const stat of statFields)set(q('small',stat),'opacity','0');const durationCaption=referenceWell63(info,'passive-caption',[47,318,259,33],'06_Journal',[600,680,259,33]);set(durationCaption,'display',selected?.passive?'block':'none');if(selected?.passive)set(q('small',statFields[0]),'opacity','1');type(q('.magic42-title',info),36*K);type(q('.magic42-prose',info),28*K);set(q('[data-reference-well="effect-values"]',info),'display','none');const durationWell=referenceWell63(info,'duration-progress',[77,437,453,15],'18_Active_Effects',[1385,535,132,15]);set(durationWell,'display',same?'none':'block');
 if(!same)for(const[key,r]of [['effect-name',[74,193,477,50]],['effect-source',[90,244,420,39]],['effect-time',[92,364,168,47]],['effect-strength',[365,364,189,47]],['effect-prose',[50,512,511,59]]])referenceWell63(info,key,r,'06_Journal',[600,680,r[2],r[3]]);else for(const n of qa('[data-reference-well^="effect-"]',info))set(n,'display','none');
}
function archive(){
 const popup=$('popup');if(!popup||popup.hidden||!popup.classList.contains('spell-archive62')||popup.classList.contains('confirm62'))return;
 popup.dataset.conceptWorldModal='archive';clean(popup);box(popup,[409,176,854,611],C);material(popup);set(popup,'padding','0');set(popup,'max-height','none');set(popup,'overflow','visible');art(popup,'17_Forgotten_Spells',[409,176,854,611],[[581,231,522,49],[540,295,630,43],[460,348,746,267],[800,632,104,41],[779,682,115,31],[587,727,514,48]]);
 const canvas=q('.spell62-canvas',popup);box(canvas,[0,0,854,611],C);set(canvas,'background','none');set(canvas,'overflow','visible');set(canvas,'z-index','2');for(const n of qa('svg,canvas,.spell62-frame',canvas))if(!n.classList.contains('concept62-art'))set(n,'display','none');
 const h=q('h2',canvas);box(h,[126,52,602,64],C);type(h,36*C);set(h,'text-align','center');set(h,'z-index','3');let ps=qa(':scope>p',canvas);for(const p of ps){const t=p.textContent.trim();if(/^\d+\s*\//.test(t)){box(p,[330,449,194,40],C);type(p,29*C);}else{box(p,[83,118,688,46],C);type(p,27*C);set(p,'font-style','italic');}set(p,'text-align','center');}
 let rows=q('.concept62-archive-rows',canvas);if(!rows){rows=D.createElement('div');rows.className='concept62-archive-rows';const originals=qa(':scope>.spell62-row',canvas);canvas.append(rows);originals.forEach(r=>rows.append(r));}box(rows,[47,171,755,266],C);set(rows,'overflow-y','auto');set(rows,'z-index','3');for(const[i,row]of qa('.spell62-row',rows).entries()){set(row,'position','relative');set(row,'left','0');set(row,'top','0');set(row,'width','100%');set(row,'height',89*C+'px');const strong=q('strong',row),plugin=q('small',row),button=q('button',row);box(strong,[139,10,393,34],C);type(strong,30*C);box(plugin,[139,47,393,29],C);type(plugin,22*C);box(button,[548,22,199,42],C);type(button,25*C);set(button,'background','none');set(button,'border','0');set(button,'padding','0');art(button,'17_Forgotten_Spells',[1001,370,199,42],[[1028,379,143,24]],undefined,'world-restore');let icon=q('.concept62-archive-icon',row);if(!icon){icon=D.createElement('i');icon.className='concept62-archive-icon';row.prepend(icon);}box(icon,[10,8,108,76],C);sourceIcon(icon,'17_Forgotten_Spells',[[470,351,104,76],[470,440,104,76],[470,530,104,76]][i%3]);}
 for(const b of qa('[data-archive-page]',canvas)){box(b,[b.dataset.archivePage==='-1'?327:486,450,40,39],C);clean(b);type(b,28*C);set(b,'background','none');set(b,'padding','0');}const close=q('#popupNo',canvas);box(close,[331,496,196,43],C);clean(close);type(close,27*C);set(close,'padding','0');set(close,'background','none');art(close,'17_Forgotten_Spells',[740,672,196,43],[[771,683,131,25]],undefined,'world-close');
 let footer=q('.concept62-archive-footer',canvas);if(!footer){footer=D.createElement('div');footer.className='concept62-archive-footer';footer.innerHTML='<span>◉ Restore</span><span>◯ Back</span><span>◈ Navigate</span>';canvas.append(footer);}box(footer,[180,552,502,42],C);type(footer,25*C);set(footer,'display','flex');set(footer,'justify-content','space-between');set(footer,'pointer-events','none');fidelityArchive63(popup,canvas,rows);
}
function notification(){const n=$('questNotice46');if(!n||n.hidden)return;clean(n);set(n,'background','none');window.OuroborosQuestNotifications46?.sync?.();}

const skillNames=['One-Handed','Two-Handed','Archery','Block','Smithing','Heavy Armor','Light Armor','Pickpocket','Lockpicking','Sneak','Alchemy','Speech','Alteration','Conjuration','Destruction','Illusion','Restoration','Enchanting'];
const skillLevels62=[56,31,42,38,45,48,25,18,32,36,24,30,20,22,29,18,26,34];
let perkSelection='One-Handed',perkNode='Savage Strike',mapSelection='Whiterun',mapZoom=1;
function fixtureButton(parent,label,run,cls=''){const b=D.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.onclick=run;parent.append(b);return b;}
function fixtureFooter(parent,scene,rect,items){const f=make(parent,'conceptWorldFooter62-'+scene,'concept62-world-footer');box(f,rect);set(f,'background','none');if(scene!=='04_Perk_Tree')art(f,scene,rect,[]);if(!f.dataset.built){f.dataset.built='true';for(const[label,run]of items)fixtureButton(f,label,run);}set(f,'display','block');
 const positions=scene==='04_Perk_Tree'?[[350,0,175,49],[575,0,170,49],[805,0,180,49],[1035,0,110,49],[1200,0,110,49]]:[[664,0,212,45],[0,0,0,0],[0,0,0,0],[0,0,0,0],[921,0,100,45]];
 for(const[i,b]of qa('button',f).entries()){type(b,23*K);box(b,positions[i]||[0,0,0,0]);set(b,'z-index','3');set(b,'background','none');set(b,'border','0');set(b,'padding','0');set(b,'opacity','1');set(b,'display',positions[i]?.[2]?'block':'none');}}

const perkNodeContour62=[[788,166],[801,181],[817,187],[832,186],[825,200],[839,214],[824,227],[824,244],[807,244],[789,261],[773,246],[756,247],[751,230],[737,215],[751,200],[751,184],[769,184]];
const perkInfoKeep62=[...ring([1300,73,356,788],10,46),[[1320,128],[1341,105],[1610,105],[1636,128],[1610,153],[1341,153]],[1329,262,293,6],[[1346,256],[1356,265],[1346,274],[1336,265]],[[1606,256],[1616,265],[1606,274],[1596,265]],'M1495 264A18 18 0 1 0 1459 264A18 18 0 1 0 1495 264',[1327,411,300,5],[[1462,414],[1477,402],[1493,414],[1477,425]],[1327,510,300,3],[1327,555,300,3],[1327,603,300,3],[1327,638,300,5],[[1462,640],[1477,629],[1493,640],[1477,650]],[[1320,695],[1341,669],[1618,669],[1639,695],[1619,723],[1341,723]]];
const perkInfoHoles62=[[1340,112,279,39],[1352,680,260,32]];
function socketContour63(r){const[x,y,w,h]=r;return [[.5,0],[.61,.16],[.79,.22],[.84,.39],[1,.5],[.83,.61],[.77,.79],[.61,.84],[.5,1],[.39,.84],[.21,.78],[.16,.61],[0,.5],[.17,.39],[.23,.21],[.39,.16]].map(([u,v])=>[x+u*w,y+v*h]);}
function plaqueContour63(r){const[x,y,w,h]=r;return [[x+.1*w,y],[x+.9*w,y],[x+w,y+.5*h],[x+.9*w,y+h],[x+.1*w,y+h],[x,y+.5*h]];}
function fidelityPerks63(host,rail,tree,detail){
 // Live text always remains visible. The approved sculpted node art is content,
 // not a generic frame target; its source glyphs are the icon owner.
 for(const n of qa('h2,h3,h4,p,button,span,b,i',host))set(n,'opacity','1');
 for(const n of qa('[data-reference-well]',host))set(n,'display','none');
 for(const b of qa('button',rail)){
  const on=perkSelection===b.dataset.skillName;set(q('.perk62-row-frame',b),'display',on?'block':'none');
  const label=q('span',b);type(label,23*K);box(label,[54,3,204,31]);set(label,'white-space','nowrap');
  type(q('b',b),23*K);box(q('b',b),[260,3,34,31]);
 }
 const th=q('h2',tree),title=q('.perk62-title-text',th);
 for(const n of qa(':scope>.concept62-shaped-ground',th))set(n,'display','none');
 set(th,'background','none');set(title,'opacity','1');type(title,30*K);
 const constellation=make(tree,'conceptPerkConstellation63');box(constellation,[312,77,416,492]);set(constellation,'z-index','0');
 art(constellation,'04_Perk_Tree',[639,150,416,492],[],[[[676,623],[735,488],[872,315],[896,289],[866,270],[850,247],[864,229],[887,233],[922,252],[958,193],[977,169],[1006,159],[1027,166],[1039,190],[1031,212],[1002,229],[957,300],[974,315],[969,334],[951,345],[929,335],[922,352],[788,518]]],'protected-constellation78');
 set(constellation,'display',perkSelection==='One-Handed'?'block':'none');
 const frames={'Armsman':[737,164,104,98],'Fighting Stance':[552,329,101,99],'Savage Strike':[948,443,112,111],'Critical Charge':[1064,583,105,110],'Dual Flurry':[422,535,98,100],'Dual Savagery':[580,532,100,97],'Paralyzing Strike':[838,585,105,102],'Critical Strike':[914,326,98,99]};
  const labels={'Armsman':[724,267,129,34],'Fighting Stance':[535,432,143,54],'Savage Strike':[952,560,104,54],'Critical Charge':[1042,700,149,54]};
 for(const b of qa('.concept62-perk-node',tree)){
  const r=frames[b.dataset.perkName];if(!r)continue;
  box(b,[r[0]-327,r[1]-73,r[2],r[3]]);q('svg[data-key="world-perk-node"]',b)?.remove();
  art(b,'04_Perk_Tree',r,[],[socketContour63(r)],'protected-perk-node78');
  set(q('.perk62-node-icon',b),'display','none');
  set(b,'filter',b.dataset.perkName===perkNode?'drop-shadow(0 0 5px #8ad7f4)':'none');
  const label=q('span',b),lr=labels[b.dataset.perkName];
  if(label&&lr){
   box(label,[lr[0]-r[0],lr[1]-r[1],lr[2],lr[3]]);for(const n of qa('svg',label))n.remove();
   set(label,'color','#e7e3dc');set(label,'text-shadow','0 2px 3px #000');set(label,'background','none');
   set(label,'clip-path','none');set(label,'padding','0');set(label,'line-height','1.14');type(label,20*K,1.14);
  }
 }
 const legend=q('.concept62-perk-legend',tree);box(legend,[90,736,780,38]);type(legend,22*K);set(legend,'text-align','center');
 for(const n of qa('svg',legend))n.remove();
 type(q('h2',detail),27*K);type(q('h3',detail),23*K);type(q('.perk62-rank',detail),22*K);
 type(q('.perk62-description',detail),24*K,1.35);type(q('.perk62-requirement',detail),22*K,1.75);
 const reqHead=q('h4',detail);box(reqHead,[14,382,328,32]);type(reqHead,20.5*K);type(q('.perk62-unlock',detail),22*K);type(q('.perk62-points',detail),22*K);
 set(q('.perk62-description',detail),'overflow','visible');
 const links=q('.concept62-perk-links',tree);set(links,'z-index','1');set(links,'pointer-events','none');
}
// R64 offline preview only: measured silhouettes retain the original symbol
// pixels while excluding scenery baked around them in the concept PNG.
// These masks do not replace Skyrim's discovered-location marker owner.
const mapSymbols64={
 "Solitude":{"rect":[392,127,60,45],"keep":[[[426,127],[430,127],[430,133],[431,133],[431,136],[432,136],[432,139],[431,139],[433,141],[432,157],[433,157],[434,157],[434,156],[437,157],[437,154],[439,153],[439,149],[441,148],[441,149],[442,149],[442,153],[444,154],[444,158],[448,159],[448,164],[451,166],[451,167],[451,168],[447,169],[447,168],[441,168],[441,167],[440,167],[439,169],[438,169],[438,168],[437,168],[437,169],[436,169],[436,168],[435,168],[435,169],[434,169],[433,169],[433,168],[429,169],[427,161],[424,160],[424,168],[423,168],[423,169],[422,169],[421,169],[421,168],[418,169],[417,166],[416,166],[415,169],[414,169],[413,169],[412,166],[411,166],[410,169],[408,168],[408,167],[408,166],[404,167],[403,169],[402,169],[401,169],[400,165],[399,165],[398,165],[397,169],[396,169],[396,168],[392,169],[392,165],[393,165],[394,165],[394,157],[396,155],[401,157],[401,150],[402,150],[403,146],[406,146],[407,149],[414,148],[414,149],[417,149],[419,151],[419,150],[419,149],[418,149],[419,135],[421,134],[421,135],[422,135],[422,140],[423,140],[424,140],[424,134],[425,134]]]},
 "Whiterun":{"rect":[762,402,80,61],"keep":[[[805,404],[807,405],[807,408],[808,408],[808,416],[809,416],[809,421],[810,421],[809,425],[811,426],[811,437],[812,437],[812,434],[813,434],[813,430],[816,429],[816,430],[817,430],[817,436],[818,436],[818,444],[819,444],[820,444],[821,442],[823,444],[826,443],[826,442],[828,444],[832,444],[832,441],[834,440],[834,436],[836,435],[838,437],[838,442],[839,442],[839,459],[833,461],[833,460],[832,460],[832,456],[831,456],[830,456],[829,453],[828,453],[827,456],[825,454],[823,456],[822,456],[821,456],[820,454],[819,454],[819,455],[816,454],[815,458],[814,458],[813,458],[812,456],[809,457],[808,454],[807,454],[806,454],[804,462],[801,462],[800,458],[798,460],[796,458],[794,460],[793,460],[792,460],[792,459],[791,459],[790,459],[790,460],[786,459],[786,460],[785,460],[784,458],[783,458],[782,458],[781,460],[778,459],[777,461],[771,461],[771,460],[770,460],[769,462],[768,462],[768,461],[763,462],[763,461],[762,461],[762,457],[763,457],[763,456],[769,456],[769,455],[769,454],[773,452],[773,440],[772,440],[772,439],[774,438],[774,437],[774,436],[776,434],[778,435],[778,438],[780,439],[780,440],[780,441],[779,441],[779,442],[779,443],[780,443],[782,441],[782,440],[782,439],[783,439],[783,433],[784,433],[784,432],[787,433],[787,438],[788,438],[788,437],[791,438],[792,431],[795,430],[797,438],[799,440],[799,426],[801,425],[801,420],[802,420],[801,418],[802,418],[802,414],[803,414],[803,407],[804,407]]]},
 "Windhelm":{"rect":[1327,216,65,49],"keep":[[[1360,216],[1363,216],[1363,217],[1363,218],[1364,218],[1364,224],[1365,224],[1365,230],[1366,230],[1365,232],[1367,233],[1367,250],[1368,250],[1368,249],[1372,250],[1373,242],[1374,242],[1374,241],[1375,241],[1376,241],[1376,242],[1379,241],[1379,242],[1380,242],[1380,243],[1380,244],[1379,244],[1379,245],[1380,245],[1380,253],[1382,251],[1388,252],[1388,253],[1389,253],[1389,258],[1392,260],[1392,261],[1392,262],[1391,262],[1391,263],[1386,263],[1386,262],[1383,261],[1382,263],[1381,263],[1381,262],[1380,262],[1379,262],[1379,263],[1378,263],[1377,263],[1377,262],[1376,262],[1376,263],[1375,263],[1374,263],[1374,262],[1373,262],[1372,262],[1372,263],[1364,263],[1364,262],[1363,262],[1363,255],[1362,255],[1362,254],[1362,253],[1359,253],[1359,262],[1358,262],[1358,263],[1355,263],[1355,262],[1354,262],[1354,263],[1353,263],[1352,263],[1352,262],[1349,263],[1349,262],[1346,262],[1346,261],[1344,263],[1343,263],[1343,262],[1342,262],[1341,262],[1341,263],[1340,263],[1339,263],[1339,262],[1338,262],[1338,263],[1327,263],[1327,259],[1332,257],[1332,252],[1334,250],[1338,251],[1338,244],[1340,243],[1340,242],[1339,242],[1340,238],[1343,239],[1343,242],[1344,242],[1345,242],[1345,241],[1345,240],[1348,239],[1349,241],[1353,241],[1355,243],[1355,242],[1355,241],[1354,241],[1354,233],[1357,232],[1358,223],[1359,223],[1359,217],[1360,217]]]},
 "Markarth":{"rect":[135,361,78,54],"keep":[[[163,367],[164,367],[164,368],[167,368],[167,367],[168,367],[168,368],[171,368],[171,367],[174,368],[174,369],[174,370],[172,372],[172,373],[173,373],[173,376],[172,376],[172,392],[171,392],[171,393],[169,392],[169,399],[177,394],[179,382],[180,382],[180,379],[182,378],[182,379],[183,379],[184,392],[185,392],[185,391],[190,391],[191,389],[192,389],[192,390],[195,389],[196,392],[197,392],[197,395],[196,395],[196,405],[195,405],[196,410],[197,410],[197,400],[198,400],[198,399],[207,399],[207,398],[209,399],[209,400],[209,401],[206,403],[207,409],[206,409],[205,413],[203,412],[203,407],[202,407],[202,406],[201,406],[201,411],[200,411],[199,415],[191,414],[186,408],[184,410],[183,410],[182,410],[182,409],[181,409],[180,409],[177,406],[172,406],[172,407],[169,407],[167,410],[166,410],[165,410],[166,413],[164,415],[158,415],[157,413],[156,413],[156,414],[153,413],[152,415],[146,415],[145,413],[143,415],[138,415],[138,414],[137,414],[138,409],[141,408],[141,391],[140,391],[141,388],[140,388],[140,384],[141,384],[141,383],[142,383],[142,384],[143,384],[144,384],[144,383],[145,383],[145,384],[146,384],[146,383],[151,384],[152,382],[153,382],[154,382],[154,383],[157,382],[157,383],[158,383],[159,381],[162,382],[162,368],[163,368]]]},
 "Riften":{"rect":[1134,647,67,55],"keep":[[[1168,657],[1170,658],[1171,669],[1174,671],[1174,683],[1178,680],[1180,682],[1180,685],[1181,685],[1181,684],[1186,684],[1187,686],[1190,687],[1190,690],[1192,689],[1192,690],[1196,690],[1196,691],[1197,691],[1197,695],[1198,695],[1199,698],[1197,700],[1194,697],[1192,699],[1189,699],[1189,698],[1186,699],[1186,698],[1185,698],[1184,700],[1181,700],[1181,699],[1180,699],[1179,699],[1179,700],[1173,699],[1173,700],[1172,700],[1172,699],[1171,699],[1171,695],[1169,693],[1168,693],[1167,693],[1165,695],[1165,699],[1164,699],[1164,700],[1160,700],[1158,698],[1158,697],[1158,696],[1157,696],[1156,699],[1154,697],[1152,699],[1151,699],[1150,699],[1149,696],[1148,696],[1148,697],[1148,698],[1146,700],[1145,700],[1144,700],[1144,699],[1143,699],[1143,695],[1141,696],[1140,700],[1135,700],[1134,698],[1138,695],[1138,688],[1139,688],[1139,687],[1144,687],[1144,682],[1147,681],[1148,678],[1149,678],[1150,678],[1151,681],[1154,681],[1155,679],[1156,679],[1157,679],[1161,683],[1161,671],[1165,669],[1166,659]]]},
 "Compass":{"rect":[36,82,40,77],"keep":[[[48,83],[52,83],[54,85],[57,93],[58,93],[58,90],[59,90],[59,87],[60,87],[58,84],[59,84],[59,83],[64,83],[64,84],[65,84],[63,86],[62,93],[61,93],[59,101],[58,101],[57,101],[55,99],[52,91],[51,91],[51,94],[50,94],[51,101],[49,102],[49,101],[45,101],[45,100],[44,100],[46,98],[47,92],[48,92],[48,87],[49,87],[47,85]],[[53,104],[55,105],[58,122],[62,122],[62,123],[66,123],[66,124],[71,124],[73,126],[72,128],[68,128],[68,129],[64,129],[64,130],[59,130],[59,131],[58,131],[57,142],[56,142],[56,151],[55,151],[55,158],[54,158],[54,159],[52,158],[52,154],[51,154],[51,144],[50,144],[49,130],[44,130],[44,129],[36,128],[36,124],[41,124],[41,123],[49,122],[51,107],[52,107]]]},
};
function fidelityMap63(host){
 const sel=$('conceptMapSelection62'),same=mapSelection==='Whiterun';set(sel,'background','none');art(sel,'05_World_Map',[1095,826,564,58],same?[]:[[1144,837,157,35]],[[[1095,853],[1115,826],[1636,826],[1659,853],[1636,880],[1115,880]]]);const field=q('.map62-location',sel);type(field,24*K);set(field,'opacity',same?'0':'1');const well=referenceWell63(sel,'location',[49,11,157,35],'06_Journal',[600,680,157,35]);set(well,'display',same?'none':'block');set(q('.map62-discovered',sel),'opacity','0');set(q('.map62-travel',sel),'opacity','0');
 for(const b of qa('.concept62-map-marker',host)){const name=b.childNodes[0]?.textContent||'';type(b,(name==='Whiterun'?25:18)*K);set(q('.map62-symbol',b),'clip-path','none');}
 const compass=make(host,'conceptMapCompass63');box(compass,mapSymbols64.Compass.rect);art(compass,'05_World_Map',mapSymbols64.Compass.rect,[],mapSymbols64.Compass.keep);
 const terrain=$('conceptMapTerrain62');if(!terrain.dataset.wheel63){terrain.dataset.wheel63='true';terrain.addEventListener('wheel',e=>{e.preventDefault();mapZoom=Math.min(1.7,Math.max(1,mapZoom-Math.sign(e.deltaY)*.1));schedule();},{passive:false});}
}
function perks(){
 set($('referenceControls34'),'display','none');const page=$('nativePage');if(!page)return;page.hidden=false;clean(page);box(page,[0,0,1672,941]);set(page,'background','none');page.dataset.conceptWorld='perks';
 let host=$('conceptPerks62');if(!host){host=make(page,'conceptPerks62','concept62-world-fixture');host.setAttribute('aria-label','Perk tree browser fixture; native Skyrim uses the player’s skill and perk records');
  const tree=make(host,'conceptPerkTree62');tree.innerHTML='<h2></h2><div class="concept62-perk-links" aria-hidden="true"></div><div class="concept62-perk-legend">✧ LEARNED　│　✦ AVAILABLE　│　♙ LOCKED</div>';
  const nodes=[['Armsman',788,215,[763,189,49,49]],['Fighting Stance',599,379,[574,350,50,54]],['Savage Strike',1004,499,[979,472,51,51]],['Critical Charge',1113,636,[1088,608,50,51]],['Dual Flurry',470,582,[444,555,49,49]],['Dual Savagery',630,582,[612,562,35,43]],['Paralyzing Strike',891,639,[870,614,42,49]],['Critical Strike',960,374,[944,352,34,43]]];
  for(const[name,x,y,icon]of nodes){const b=fixtureButton(tree,'',()=>{perkNode=name;schedule();},'concept62-perk-node');b.dataset.perkName=name;b.setAttribute('aria-label',name);b.dataset.x=x;b.dataset.y=y;b.dataset.icon=JSON.stringify(icon);const i=D.createElement('i');i.className='perk62-node-icon';b.append(i);if(['Armsman','Fighting Stance','Savage Strike','Critical Charge'].includes(name)){const label=D.createElement('span');label.textContent=name;b.append(label);}}
  const rail=make(host,'conceptPerkRail62');rail.innerHTML='<h2>Skills</h2><p class="perk62-available">2 perk points</p>';skillNames.forEach((name,i)=>{const b=fixtureButton(rail,'',()=>{perkSelection=name;schedule();});b.dataset.skillIndex=i;b.dataset.skillName=name;b.setAttribute('aria-label',name+', '+skillLevels62[i]);b.innerHTML='<i></i><span>'+name+'</span><b>'+skillLevels62[i]+'</b>';});
  make(host,'conceptPerkDetail62').innerHTML='<h2></h2><h3></h3><p class="perk62-rank">Rank 0 / 1</p><p class="perk62-description"></p><h4>Next rank requirements</h4><p class="perk62-requirement"></p><button type="button" class="perk62-unlock"><span>A</span> Unlock next rank</button><p class="perk62-points">Cost: 1 perk point</p>';
  q('.perk62-unlock',host).onclick=()=>notify('Preview fixture. Native Skyrim checks the real requirements and asks before spending a perk point.');
 }
 box(host,[0,0,1672,941]);set(host,'background',`url("${A().url('perk-world-r62')}") center/cover no-repeat`);set(host,'z-index','1');
 const rail=$('conceptPerkRail62'),tree=$('conceptPerkTree62'),detail=$('conceptPerkDetail62');box(rail,[17,73,302,788]);clean(rail);set(rail,'background','linear-gradient(90deg,rgba(7,9,13,0.72),rgba(7,9,13,0.42))');set(rail,'border-right','1px solid rgba(185,176,162,0.22)');const h=q('h2',rail);box(h,[70,10,164,31]);type(h,28*K);set(h,'text-align','center');set(h,'text-transform','uppercase');set(h,'z-index','3');const available=q('.perk62-available',rail);box(available,[41,52,220,30]);type(available,26*K);set(available,'z-index','3');set(available,'white-space','nowrap');set(available,'text-align','center');set(available,'text-transform','uppercase');
 for(const b of qa('button',rail)){const i=Number(b.dataset.skillIndex);box(b,[6,96+i*34.5,295,34.5]);type(b,25*K);set(b,'background','none');set(b,'border','0');set(b,'padding','0');set(b,'text-align','left');set(b,'z-index','3');const active=perkSelection===b.dataset.skillName;b.setAttribute('aria-pressed',String(active));let rowframe=q('.perk62-row-frame',b);if(!rowframe){rowframe=D.createElement('i');rowframe.className='perk62-row-frame';b.prepend(rowframe);}box(rowframe,[0,-2,295,38]);set(rowframe,'z-index','1');set(rowframe,'display',active?'block':'none');set(rowframe,'background',active?'linear-gradient(90deg,rgba(120,24,36,0.45),rgba(120,24,36,0.12),transparent)':'none');set(rowframe,'border-left',active?'2px solid #d44452':'none');let icon=q('.perk62-skill-icon',b);if(!icon){icon=qa('i',b).find(n=>!n.classList.contains('perk62-row-frame'));icon.classList.add('perk62-skill-icon');}box(icon,[20,1,35,33]);set(icon,'z-index','3');art(icon,'04_Perk_Tree',GLYPHS78.skills[i].rect,[],GLYPHS78.skills[i].keep,'world-icon');const label=q('span',b);box(label,[69,3,192,29]);set(label,'z-index','3');type(label,24*K);set(label,'text-transform','uppercase');set(label,'white-space','nowrap');const value=q('b',b);box(value,[248,3,28,29]);set(value,'z-index','3');type(value,26*K);set(value,'text-align','right');}
 box(tree,[327,73,963,788]);clean(tree);const th=q('h2',tree);box(th,[221,30,574,54]);clean(th);type(th,34*K);set(th,'text-align','center');set(th,'text-transform','uppercase');set(th,'z-index','4');let titleText=q('.perk62-title-text',th);if(!titleText){for(const n of [...th.childNodes])if(n.nodeType===3)n.remove();titleText=D.createElement('span');titleText.className='perk62-title-text';th.append(titleText);}box(titleText,[0,0,574,54]);type(titleText,34*K);set(titleText,'line-height',54*K+'px');set(titleText,'z-index','3');text(titleText,perkSelection+'  '+skillLevels62[skillNames.indexOf(perkSelection)]);set(th,'line-height',54*K+'px');
 const links=q('.concept62-perk-links',tree);box(links,[0,0,963,788]);if(!links.dataset.built){links.dataset.built='true';links.innerHTML='<svg viewBox="327 73 963 788"><g fill="none" stroke="#a2e2ff" stroke-width="2"><path d="M788 215L599 379L470 582 M599 379L630 582 M788 215L960 374 M599 379L1004 499L1113 636 M1004 499L891 639"/></g></svg>';}
 for(const b of qa('.concept62-perk-node',tree)){const x=+b.dataset.x,y=+b.dataset.y;box(b,[x-327-52,y-73-49,104,98]);set(b,'background','none');set(b,'border','0');set(b,'padding','0');set(b,'z-index','3');set(b,'overflow','visible');const selected=b.dataset.perkName===perkNode;b.setAttribute('aria-pressed',String(selected));art(b,'04_Perk_Tree',[737,164,104,98],[[763,189,49,49]],[perkNodeContour62],'world-perk-node');set(b,'filter',selected?'drop-shadow(0 0 5px #67c9f9) drop-shadow(0 0 3px #c7f5ff)':'none');const icon=q('.perk62-node-icon',b),ir=JSON.parse(b.dataset.icon);box(icon,[28,25,48,48]);sourceIcon(icon,'04_Perk_Tree',ir);set(icon,'clip-path','polygon(50% 0,100% 50%,50% 100%,0 50%)');const label=q('span',b);if(label){const two=b.dataset.perkName!=='Armsman';box(label,[two?-14.5:-12.5,96,two?133:129,two?48:33]);type(label,22*K,1.03);set(label,'text-transform','uppercase');set(label,'text-align','center');set(label,'z-index','4');material(label);art(label,'04_Perk_Tree',two?[541,417,133,48]:[724,258,129,33],two?[[558,425,99,32]]:[[741,267,96,18]],undefined,'world-node-label');set(label,'padding',two?3*K+'px '+8*K+'px':4*K+'px');set(label,'line-height',two?20*K+'px':22*K+'px');set(label,'overflow','visible');set(label,'white-space','normal');set(label,'clip-path','polygon(8% 0,90% 0,100% 50%,91% 100%,8% 100%,0 50%)');}}
 const legend=q('.concept62-perk-legend',tree);box(legend,[99,734,620,44]);type(legend,24*K);set(legend,'z-index','3');
 box(detail,[1300,73,356,788]);clean(detail);set(detail,'background','linear-gradient(270deg,rgba(7,9,13,0.72),rgba(7,9,13,0.42))');set(detail,'border-left','1px solid rgba(185,176,162,0.22)');const dh=q('h2',detail);box(dh,[40,39,279,39]);type(dh,31*K);set(dh,'text-align','center');set(dh,'text-transform','uppercase');text(dh,perkNode);const dn=q('h3',detail);box(dn,[35,91,286,31]);type(dn,27*K);set(dn,'text-align','center');set(dn,'text-transform','uppercase');text(dn,perkSelection);const rank=q('.perk62-rank',detail);box(rank,[55,131,246,31]);type(rank,27*K);set(rank,'text-align','center');set(rank,'text-transform','uppercase');const desc=q('.perk62-description',detail);box(desc,[31,229,296,104]);type(desc,29*K,1.24);set(desc,'text-align','center');set(desc,'overflow-y','auto');text(desc,perkNode==='Savage Strike'?'Standing power attacks do 25% bonus damage.':perkNode==='Armsman'?'One-handed weapons do 20% more damage.':perkNode+' improves your '+perkSelection.toLowerCase()+' abilities.');for(const field of qa('h2,h3,h4,p,button',detail))set(field,'z-index','3');const reqTitle=q('h4',detail);box(reqTitle,[27,382,300,31]);type(reqTitle,23*K);set(reqTitle,'white-space','nowrap');set(reqTitle,'margin','0');set(reqTitle,'text-align','center');set(reqTitle,'text-transform','uppercase');const req=q('.perk62-requirement',detail);box(req,[32,442,292,95]);type(req,26*K,1.6);set(req,'text-align','left');set(req,'white-space','pre-line');text(req,perkSelection+' 50   ✓\nFighting Stance   ✓');const unlock=q('.perk62-unlock',detail);box(unlock,[21,596,316,54]);type(unlock,24*K);set(unlock,'white-space','nowrap');set(unlock,'text-transform','uppercase');set(unlock,'background','none');set(unlock,'border','0');set(unlock,'padding','0');const key=q('span',unlock);set(key,'display','inline');set(key,'position','static');set(key,'color','#9fd36f');set(key,'margin-right',8*K+'px');const pts=q('.perk62-points',detail);box(pts,[69,662,230,33]);type(pts,26*K);set(pts,'font-style','italic');set(pts,'text-align','center');
 fixtureFooter(host,'04_Perk_Tree',[17,879,1638,49],[['◈  Select perk',()=>qa('.concept62-perk-node',tree)[0].focus()],['LT / RT  Skills',()=>qa('button',rail)[0].focus()],['A  Learn rank',()=>q('.perk62-unlock',detail).click()],['R  Zoom',()=>notify('The native perk camera supports controller zoom and pan.')],['B  Exit',()=>showScene('hud')]]);
 fidelityPerks63(host,rail,tree,detail);nav('04_Perk_Tree');
}

function map(){
 set($('referenceControls34'),'display','none');const page=$('nativePage');if(!page)return;
 page.hidden=false;clean(page);box(page,[0,0,1672,941]);set(page,'background','none');page.dataset.conceptWorld='map';
 let host=$('conceptMap62');if(!host){host=make(page,'conceptMap62','concept62-world-fixture');}
 if(host.dataset.vanillaMap79!=='true'){
  host.replaceChildren();host.dataset.vanillaMap79='true';
  host.setAttribute('aria-label','Vanilla Skyrim map — available in game');
  const note=D.createElement('div');note.className='vanilla-map79-note';
  host.append(note);
 }
 box(host,[0,0,1672,941]);set(host,'background','#171714');set(host,'z-index','1');
 const enc=D.documentElement.dataset.overencumbered==='true';
 const note=q('.vanilla-map79-note',host);
 note.innerHTML='<strong>SKYRIM MAP</strong><p>The live vanilla map appears inside this frame in Skyrim.</p><p>Terrain, locations, zoom, panning and fast travel are supplied by the game.</p>'+(enc?'<p style="color:#ff6a70;margin-top:18px;letter-spacing:0.6px">OVER-ENCUMBERED — Fast travel is disabled while locked inventory slots are occupied.</p>':'');
 box(note,[250,310,1172,340]);type(note,28*K,1.5);set(note,'text-align','center');set(note,'color','#cecac0');
 nav('05_World_Map');
}
function update(){queued=false;if(!A())return;const route=typeof current==='string'?current:'';const tab=typeof invTab==='string'?invTab:'';const pt=typeof pauseTab==='string'?pauseTab:'';const active=route==='inventory'&&['MAGIC','PERK TREE','MAP'].includes(tab)?tab:route==='pause'&&pt==='JOURNAL'?'JOURNAL':route==='dialogue'?'DIALOGUE':'';D.documentElement.dataset.conceptWorldR62=active;
  if(active!=='MAGIC'){releaseReferenceSerif85($('nativePage'));releaseReferenceSerif85($('referenceControls34'));set($('magicChromeOverlay86'),'display','none');set($('magicFooterFinials86'),'display','none');}
 if(active!=='JOURNAL')releaseJournal63();
 for(const id of ['conceptPerks62','conceptMap62']){const n=$(id);if(n)set(n,'display',active===(id==='conceptPerks62'?'PERK TREE':'MAP')?'block':'none');}if(active==='MAGIC')magic();else if(active==='JOURNAL')journal();else if(active==='DIALOGUE')dialogue();else if(active==='PERK TREE')perks();else if(active==='MAP')map();
 if(['MAGIC','PERK TREE','MAP'].includes(active)){const routes={'MAGIC':'magic','PERK TREE':'perks','MAP':'map'};A().applySharedContent79($('nativePage'),routes[active],K);if(active==='MAGIC')A().applySharedContent79($('referenceControls34'),'magic',K,[102,831]);set($('invCanvas'),'z-index','2');}
 else if(active==='JOURNAL'){A().applySharedContent79(q('#scene-pause .pause-shell'),'journal',C);set(q('#scene-pause .pause-shell'),'z-index','2');}
 const ownnav=q('#unifiedNav44>svg[data-key="world-nav"]');if(!['MAGIC','JOURNAL','PERK TREE','MAP'].includes(active)){set(ownnav,'display','none');set(q('#unifiedNav44>.concept62-nav-backings'),'display','none');}releaseWorldModal62();if(inspectState62){clean($('popup'));set($('popup'),'background','none');}actions();archive();notification();lastRoute=active;
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(update);}}
async function qaSettle62(){for(let i=0;i<80;i++){await new Promise(r=>setTimeout(r,100));if(!window.OuroborosMorph62?.state.active)break;}update();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}
async function qaOpen62(name,options={}){
 name=String(name).toLowerCase();window.OuroborosConceptModelInspect62?.close();if(window.OuroborosInventoryDetails?.active())window.OuroborosInventoryDetails.close();if(window.OuroborosMagic61?.spellManager.isOpen)window.OuroborosMagic61.spellManager.close();window.OuroborosInventoryInspect?.close();if(!$('popup').hidden)window.OuroborosReference34?.closeActions();await qaSettle62();
 const tabs={magic:1,perks:2,map:3,journal:4,effects:1,archive:1,actions:0,inspect:0};
 if(name in tabs){if(current!=='inventory'&&current!=='pause'){showScene('inventory');await qaSettle62();}window.OuroborosUnified44.select(tabs[name]);await qaSettle62();}
 if(name==='magic'||name==='effects'||name==='archive'){
  const api=window.OuroborosMagic61;api.selectCategory(name==='effects'?7:0);await qaSettle62();
  if(name==='effects'){api.state.selected[3]=2;api.draw();}
  if(name==='magic'){const i=api.records[0].findIndex(e=>e.name==='Lightning Bolt');if(i>=0){api.state.selected[0]=i;api.draw();}}
  if(name==='archive'){if(options.seed!==false&&!api.spellManager.forgotten.size){for(const entry of (options.long?api.records[0].slice(0,9):['Candlelight','Oakflesh','Bound Sword'].map(n=>api.records[0].find(e=>e.name===n)).filter(Boolean)))api.spellManager.forgotten.set('0:'+entry.name,{entry,tab:0,favourite:false,plugin:'Skyrim.esm'});}api.spellManager.open();}
 }else if(name==='dialogue'){showScene('dialogue');await qaSettle62();dialogueFixture();startDialogue(options.long?'The old road leads through the mountains. '.repeat(60):undefined);dialogueWindow()?.RelicDialogue?.finish();}
 else if(name==='notification'){showScene('hud');window.OuroborosQuestNotifications46.announce(options.status||'Started',options.index||0);window.OuroborosQuestNotifications46.seek(1);}
 else if(name==='actions'||name==='inspect'){
  const focus=window.OuroborosReference34.state.focus;focus.board='main';focus.column=0;focus.row=0;focus.equipment=null;window.OuroborosReference34.refresh();await qaSettle62();
  if(name==='actions')window.OuroborosReference34.openActions();else window.OuroborosConceptModelInspect62.open(q('#board .item[data-item-index]')||q('#board [data-item-index]'));
 }else if(name==='container'){if(window.OuroborosConceptContainer62?.open)window.OuroborosConceptContainer62.open();else throw Error('Container is currently a native two-board owner; no browser fixture has been registered.');}
 else if(!(name in tabs))throw Error('Unknown world QA route: '+name);
 await qaSettle62();return {route:name,current,tab:typeof invTab==='string'?invTab:'',popup:!$('popup').hidden,active:D.documentElement.dataset.conceptWorldR62};
}
window.OuroborosConceptWorld62={revision:82,layout82:worldLayout82,descriptionPages82,refresh:schedule,qa:{open:qaOpen62,settle:qaSettle62,routes:['magic','perks','map','journal','dialogue','container','notification','actions','inspect','archive','effects']},fixtures:{get selectedSkill(){return perkSelection;},get selectedMap(){return mapSelection;}},regions:{magic:{categories:worldLayout82.magic.schools,list:worldLayout82.magic.list,detail:worldLayout82.magic.detail},journal:[0,0,1672,941],actions:[637,75,400,787],archive:[409,176,854,611]}};
for(const e of ['resize','ouroboros-route-changed','ouroboros-category-change'])window.addEventListener(e,schedule);D.addEventListener('focusin',schedule);new MutationObserver(schedule).observe($('screen')||D.body,{childList:true,subtree:true});setInterval(schedule,350);document.fonts.ready.then(schedule);schedule();
})();
