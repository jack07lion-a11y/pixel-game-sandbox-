// Офтоб ва Роҳи Шир аз масофаҳои гуногун: node tests/cosmos_sky.js <outDir> (DIST=1 → dist/)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=process.env.DIST?path.resolve(__dirname,'..','dist'):path.resolve(__dirname,'..');const out=process.argv[2]||'/tmp';
const MIME={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await(await b.newContext({viewport:{width:900,height:420},hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?(process.env.DIST?'index.html':'cosmos.html'):u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});await pg.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:90000});await pg.waitForTimeout(1500);
 const shot=async(n)=>{await pg.waitForTimeout(1800);await pg.screenshot({path:`${out}/sky_${n}.png`})};
 for(const [n,d] of [['sun_near',4.5],['sun_mid',12],['sun_far',120]]){await pg.evaluate(d=>{COSMOS.focus('sun',true);const S=COSMOS.S,R=COSMOS.B.sun.R;S.distGoal=S.dist=R*d;S.pitch=.15},d);await shot(n)}
 const ids=await pg.evaluate(()=>COSMOS.list.filter(o=>/milky|galax|mw/i.test(o.id)).map(o=>o.id+':'+o.R).slice(0,8));console.log(ids);
 console.log('errors',errs.slice(0,3));await b.close()})();
