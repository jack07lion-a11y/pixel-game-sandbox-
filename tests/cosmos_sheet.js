// Коинот: контактный лист. node tests/cosmos_sheet.js id1,id2,... out.png [lang]
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'..');const ids=process.argv[2].split(','),out=process.argv[3],lang=process.argv[4]||'tg';
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await(await b.newContext({viewport:{width:760,height:520}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?'cosmos.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await pg.addInitScript(l=>{try{localStorage.setItem('cosmosLang',l)}catch(e){}},lang);
 await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});await pg.addStyleTag({content:'#card,#top,#tools,#hint,#fps,#time{display:none!important}'});await pg.waitForTimeout(800);
 const dir=path.join(path.dirname(out),'tiles_'+path.basename(out,'.png'));fs.mkdirSync(dir,{recursive:true});
 for(const id of ids){await pg.evaluate(i=>{const o=COSMOS.B[i];if(o.d.type==='comet')COSMOS.peri(i);else COSMOS.focus(i,true)},id);await pg.waitForTimeout(900);await pg.screenshot({path:path.join(dir,id+'.png'),clip:{x:130,y:60,width:500,height:400}})}
 console.log('errors',JSON.stringify(errs.slice(0,5)));await b.close();
 execFileSync('python3',['-c',`
import sys,os
from PIL import Image,ImageDraw
d=sys.argv[1];ids=sys.argv[2].split(',');cols=4;w,h=330,264
rows=(len(ids)+cols-1)//cols;W=Image.new('RGB',(cols*w,rows*h))
for k,i in enumerate(ids):
    im=Image.open(os.path.join(d,i+'.png')).resize((w,h));ImageDraw.Draw(im).text((6,4),i,fill=(255,255,255));W.paste(im,((k%cols)*w,(k//cols)*h))
W.save(sys.argv[3])`,dir,ids.join(','),out])})();
