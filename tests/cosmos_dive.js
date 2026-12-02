// Атмосфераро тез убур кардан: аз 300 км ба Замин, газ 0.8
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=process.env.DIST?path.resolve(__dirname,'..','dist'):path.resolve(__dirname,'..');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await(await b.newContext({viewport:{width:844,height:390},hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?(process.env.DIST?'index.html':'cosmos.html'):u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});
 await pg.waitForFunction(()=>COSMOS.earth&&COSMOS.earth.ready,null,{timeout:90000}).catch(()=>{});await pg.evaluate(()=>COSMOS.focus('earth',true));await pg.waitForTimeout(600);await pg.evaluate(()=>COSMOS.setMode('fly'));await pg.waitForFunction(()=>document.querySelector('#spv'));await pg.waitForTimeout(4000);
 await pg.evaluate(()=>{const m=COSMOS.B.earth,H=COSMOS.H,F=COSMOS.flight.F;F.landedOnce=true;const v=H.pos.clone().set(Math.cos(0.6)*Math.sin(1.2),Math.sin(0.6),Math.cos(0.6)*Math.cos(1.2)).multiplyScalar(1+300/6371);H.pos.copy(m.spinG.localToWorld(v));const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);F.vel.set(0,0,0);F.thr=.8});
 for(let i=0;i<25;i++){await pg.waitForTimeout(1000);const s=await pg.evaluate(()=>{const F=COSMOS.flight.F;return JSON.stringify({altKm:+(F.alt*1000).toFixed(2),kms:+F.speedKms.toFixed(2),brake:F.brake,heat:+F.heat.toFixed(2),landed:F.landed&&F.landed.id})});console.log(s);if(process.env.SHOT&&(i===2||i===5||i===8))await pg.screenshot({path:process.env.SHOT+'/dive_'+i+'.png'});if(JSON.parse(s).landed)break}
 console.log('fps',await pg.evaluate(()=>COSMOS.fps),'errors',errs);await b.close()})();
