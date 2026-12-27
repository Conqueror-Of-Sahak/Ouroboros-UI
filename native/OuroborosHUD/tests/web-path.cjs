const fs=require('fs'),path=require('path');
module.exports=path.resolve(__dirname,'../../../runtime/41-Ouroboros-HUD/PrismaUI/views/OuroborosHUD');
if(!fs.existsSync(path.join(module.exports,'index.html')))throw new Error('Production HUD frontend not found');
