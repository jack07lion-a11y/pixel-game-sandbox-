// Роҳи Шир аз берун: node tests/cosmos_gal.js <outDir>
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=process.env.DIST?path.resolve(__dirname,'..','dist'):path.resolve(__dirname,'..');const out=process.argv[2]||'/tmp';
const MIME={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await(await b.newContext({viewport:{width:900,height:420},hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?(process.env.DIST?'index.html':'cosmos.html'):u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});await pg.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:90000});await pg.waitForTimeout(1500);
 const LY=9.4607e9;let i=0;
 for(const [ly,pit,yaw] of [[70000,1.0,0],[70000,-1.0,2.4],[40000,-1.1,1.2]]){await pg.evaluate(([ly,pit,yaw])=>{COSMOS.focus('mwbulge',true);const S=COSMOS.S;S.distGoal=S.dist=ly*9.4607e9;S.pitch=pit;S.yaw=yaw},[ly,pit,yaw]);await pg.waitForTimeout(2500);await pg.screenshot({path:`${out}/gal_${i++}.png`})}
 console.log('errors',errs.slice(0,3));await b.close()})();
