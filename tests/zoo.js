// Санҷиши моделҳои ҷонварон: node tests/zoo.js "<query>" out.png
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');const root=path.resolve(__dirname,'..');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await(await b.newContext({viewport:{width:1200,height:600}})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text().slice(0,200))});
await pg.route('http://z.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:f.endsWith('.js')?'text/javascript':'text/html',body:fs.readFileSync(f)})});
await pg.goto('http://z.local/tests/zoo.html?'+(process.argv[2]||''));await pg.waitForFunction(()=>window.done,null,{timeout:30000}).catch(()=>{});await pg.screenshot({path:process.argv[3]||'/tmp/zoo.png'});console.log('errs',JSON.stringify(errs));await b.close()})();
