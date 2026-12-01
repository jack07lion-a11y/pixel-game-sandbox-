// Атмосферада (<100 км) ангушт билан бурилиш ишлайдими? node tests/cosmos_drag.js
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await(await b.newContext({viewport:{width:844,height:390},hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?'cosmos.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.json')?'application/json':'application/octet-stream',body:fs.readFileSync(f)})});
await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready);
await pg.evaluate(()=>{COSMOS.focus('earth',true);COSMOS.setMode('fly')});await pg.waitForFunction(()=>COSMOS.flight.V.ready,null,{timeout:60000});await pg.waitForTimeout(1500);
for(const alt of [3000,60]){await pg.evaluate(a=>{const m=COSMOS.B.earth,H=COSMOS.H,F=COSMOS.flight.F;const v=H.pos.clone().set(.3,.5,.8).normalize().multiplyScalar(1+a/6371);H.pos.copy(m.spinG.localToWorld(v));const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);F.vel.set(0,0,0);F.thr=.4},alt);await pg.waitForTimeout(2500);
 const y0=await pg.evaluate(()=>COSMOS.H.yaw);await pg.mouse.move(500,200);await pg.mouse.down();for(let i=1;i<=12;i++){await pg.mouse.move(500-i*12,200);await pg.waitForTimeout(40)}await pg.mouse.up();await pg.waitForTimeout(300);
 const y1=await pg.evaluate(()=>COSMOS.H.yaw);console.log('alt km',alt,'yaw',y0.toFixed(3),'->',y1.toFixed(3),'delta',(y1-y0).toFixed(3),'(ждём ≈ +0.7)')}
console.log('errs',JSON.stringify(errs));await b.close()})();
