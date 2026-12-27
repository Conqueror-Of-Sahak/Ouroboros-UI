/* Check the actual desktop entry points and all embedded local asset mappings. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{fileURLToPath,pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),folder=path.join(root,'PC-Preview');
let compiled=0,assetCount=0;
for(const name of ['Crimson','Silver','Ultra_Silver']){
 const file=path.join(folder,'Ouroboros_'+name+'_Fix62_PC_Preview.html'),html=fs.readFileSync(file,'utf8');
 let jsonSeen=false;
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
    const [,attrs,body]=m;
    if(/\bid="embedded"/.test(attrs)){
        const data=JSON.parse(body);jsonSeen=true;
        for(const [alias,url]of Object.entries(data.assets)){
            const location=new URL(url,pathToFileURL(file));
            if(location.protocol!=='file:'||!fs.existsSync(fileURLToPath(location)))throw Error(name+' references missing '+alias+' -> '+url);
            assetCount++;
        }
    }else if((!attrs.includes('type=')||/type="(?:text|application)\/javascript"/.test(attrs))&&body.trim()){
        new vm.Script(body,{filename:name+'#'+compiled});compiled++;
    }
 }
 if(!jsonSeen)throw Error('Missing data in '+file);
}
process.stdout.write(compiled+' inline scripts parsed; '+assetCount+' local art references resolved across the three material entry points.\n');
