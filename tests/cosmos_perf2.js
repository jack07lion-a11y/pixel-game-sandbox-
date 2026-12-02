// CPU/draw-call вазъият дар ҳолатҳои гуногун: node tests/cosmos_perf2.js (DIST=1 → dist/)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=process.env.DIST?path.resolve(__dirname,'..','dist'):path.resolve(__dirname,'..');
const MIME={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await(await b.newContext({viewport:{width:844,height:390},hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?(process.env.DIST?'index.html':'cosmos.html'):u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 await pg.goto('http://cosmos.local/?perf');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});await pg.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:90000});await pg.waitForTimeout(1500);
 const rep=async(n)=>{await pg.waitForTimeout(2500);console.log(n,JSON.stringify(await pg.evaluate(()=>{const P=COSMOS.PERF,T=P.t||{};return{fps:+COSMOS.fps.toFixed(1),js:+P.js.toFixed(1),cpu:+P.cpu.toFixed(1),calls:P.calls,tris:Math.round(P.tris/1000)+'k',world:+(T.w||0).toFixed(1),cam:+(T.c||0).toFixed(1),labels:+(T.l||0).toFixed(1),pr:P.pr}})))};
 await rep('overview');
 await pg.evaluate(()=>COSMOS.focus('earth',true));await rep('earth-look');
 await pg.evaluate(()=>COSMOS.setMode('fly'));await pg.waitForTimeout(3000);await rep('fly-space');
 await pg.evaluate(()=>{const m=COSMOS.B.earth,H=COSMOS.H,F=COSMOS.flight.F;F.landedOnce=true;const a=43*Math.PI/180,b=103*Math.PI/180;const v=H.pos.clone().set(Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)).multiplyScalar(1+1/6371);H.pos.copy(m.spinG.localToWorld(v));const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);F.vel.set(0,0,0);F.thr=0;F.landed=m});await rep('landed');
 await pg.evaluate(()=>COSMOS.flight.loadAstro());await pg.waitForFunction(()=>COSMOS.flight.V.ctl,null,{timeout:90000});await pg.evaluate(()=>COSMOS.flight.toggleEva());await pg.waitForTimeout(3000);await rep('eva-ground');
 console.log('scene children',await pg.evaluate(()=>({scene:COSMOS.scene.children.length,far:COSMOS.farScene.children.length,list:COSMOS.list.length})));
 console.log('errors',errs.slice(0,3));await b.close()})();
