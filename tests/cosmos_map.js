// Харитаи Замин: node tests/cosmos_map.js [outDir]  (DIST=1 → dist/)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=process.env.DIST?path.resolve(__dirname,'..','dist'):path.resolve(__dirname,'..');const out=process.argv[2]||'/tmp';
const MIME={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await(await b.newContext({viewport:{width:844,height:390},hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?(process.env.DIST?'index.html':'cosmos.html'):u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});
 await pg.waitForFunction(()=>COSMOS.earth&&COSMOS.earth.ready,null,{timeout:90000}).catch(()=>{});await pg.evaluate(()=>COSMOS.focus('earth',true));await pg.waitForTimeout(600);
 await pg.evaluate(()=>COSMOS.setMode('fly'));await pg.waitForFunction(()=>document.querySelector('#spv'));await pg.waitForTimeout(3000);
 await pg.evaluate(()=>window.dispatchEvent(new Event('cosmos:map')));await pg.waitForTimeout(1500);await pg.screenshot({path:out+'/map_0.png'});
 const sh=async(n,f)=>{await pg.evaluate(f);await pg.waitForTimeout(700);await pg.screenshot({path:out+'/map_'+n+'.png'})};
 await pg.mouse.move(420,200);for(let i=0;i<6;i++){await pg.mouse.wheel(0,-300);await pg.waitForTimeout(100)}await pg.waitForTimeout(800);await pg.screenshot({path:out+'/map_1.png'});
 await pg.mouse.click(420,200);await pg.waitForTimeout(800);await pg.screenshot({path:out+'/map_2.png'});
 console.log(errs);await b.close()})();
