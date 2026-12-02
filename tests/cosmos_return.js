// Бозгашт ба киштӣ: node tests/cosmos_return.js <масофа_м> [outDir]  (DIST=1 → dist/)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=process.env.DIST?path.resolve(__dirname,'..','dist'):path.resolve(__dirname,'..');const D=+process.argv[2]||60,out=process.argv[3]||'/tmp';
const MIME={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await(await b.newContext({viewport:{width:844,height:390},hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?(process.env.DIST?'index.html':'cosmos.html'):u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});
 await pg.waitForFunction(()=>COSMOS.earth&&COSMOS.earth.ready,null,{timeout:90000}).catch(()=>{});await pg.evaluate(()=>COSMOS.focus('earth',true));await pg.waitForTimeout(600);
 await pg.evaluate(()=>COSMOS.setMode('fly'));await pg.waitForFunction(()=>document.querySelector('#spv'));await pg.waitForTimeout(4000);
 await pg.evaluate(()=>{const m=COSMOS.B.earth,H=COSMOS.H,F=COSMOS.flight.F;F.landedOnce=true;const v=H.pos.clone().set(Math.cos(0.6)*Math.sin(1.2),Math.sin(0.6),Math.cos(0.6)*Math.cos(1.2)).multiplyScalar(1.0006);H.pos.copy(m.spinG.localToWorld(v));const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);F.vel.set(0,0,0);F.thr=0;F.landed=m});
 await pg.waitForTimeout(3000);
 console.log('landed',await pg.evaluate(()=>!!COSMOS.flight.F.landed));
 await pg.evaluate(()=>COSMOS.flight.loadAstro());await pg.waitForFunction(()=>COSMOS.flight.V.ctl,null,{timeout:90000});await pg.evaluate(()=>COSMOS.flight.toggleEva());await pg.waitForTimeout(2500);
 await pg.evaluate(D=>{const F=COSMOS.flight.F,H=COSMOS.H,e=F.eva,M=1e-6;const d=e.p.clone().sub(H.pos).normalize();e.p.addScaledVector(d,D*M)},D);await pg.waitForTimeout(1500);
 console.log('btn',await pg.evaluate(()=>{const b=document.getElementById('bEva');return b.style.display+'|'+b.textContent}));await pg.screenshot({path:out+'/ret_0.png'});
 await pg.evaluate(()=>document.getElementById('bEva').click());
 for(let i=0;i<40;i++){await pg.waitForTimeout(700);console.log(await pg.evaluate(()=>{const F=COSMOS.flight.F,r=F.ret;return JSON.stringify({form:F.form,ph:r&&r.ph,t:r&&+r.t.toFixed(2),dist:r&&+r.dist.toFixed(1),fade:document.getElementById('fade').style.opacity})}));if(i==2)await pg.screenshot({path:out+'/ret_1.png'})}
 console.log('fps',await pg.evaluate(()=>COSMOS.fps),errs);await b.close()})();
