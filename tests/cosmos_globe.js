// Глобуси Замин (GLB-бофтаҳо): node tests/cosmos_globe.js [outDir]  (DIST=1 → dist/)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=process.env.DIST?path.resolve(__dirname,'..','dist'):path.resolve(__dirname,'..');const out=process.argv[2]||'/tmp';
const MIME={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.json':'application/json'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await(await b.newContext({viewport:{width:900,height:700}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
 await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?(process.env.DIST?'index.html':'cosmos.html'):u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});
 await pg.waitForFunction(()=>COSMOS.B.earth.globeReal,null,{timeout:90000}).catch(()=>console.log('GLOBE NOT APPLIED'));
 await pg.evaluate(()=>COSMOS.focus('earth',true));await pg.waitForTimeout(6000);await pg.screenshot({path:out+'/globe_a.png'});
 for(const [n,dy] of [['b',Math.PI],['c',Math.PI/2]]){await pg.evaluate(dy=>{COSMOS.S.yaw+=dy;COSMOS.S.pitch=.2},dy);await pg.waitForTimeout(1500);await pg.screenshot({path:out+'/globe_'+n+'.png'})}
 console.log('fps',await pg.evaluate(()=>COSMOS.fps),errs.slice(0,6));await b.close()})();
