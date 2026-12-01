// Космонавт юриши: суратлар қатори. node tests/cosmos_walk.js <lat> <lon> <out> [run=0|1] [frames]
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');
const [la,lo,out,run,nf]=[+(process.argv[2]||39.7),+(process.argv[3]||66.9),process.argv[4]||'/tmp',process.argv[5]==='1',+(process.argv[6]||6)];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await(await b.newContext({viewport:{width:600,height:420},deviceScaleFactor:1,hasTouch:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?'cosmos.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.json')?'application/json':'application/octet-stream',body:fs.readFileSync(f)})});
 await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});await pg.waitForFunction(()=>COSMOS.earth&&COSMOS.earth.ready,null,{timeout:90000});
 const ev=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
 await ev(()=>{COSMOS.focus('earth',true);COSMOS.setMode('fly')});await pg.waitForFunction(()=>COSMOS.flight.V.ready,null,{timeout:60000});await W(1500);
 await ev(([la,lo])=>{const m=COSMOS.B.earth,H=COSMOS.H,a=la*Math.PI/180,b=lo*Math.PI/180,v=H.pos.clone().set(Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)).multiplyScalar(1.00012);H.pos.copy(m.spinG.localToWorld(v));const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);COSMOS.flight.F.vel.set(0,0,0);COSMOS.flight.F.thr=.8},[la,lo]);
 for(let i=0;i<70;i++){await W(1200);const F=await ev(()=>{const F=COSMOS.flight.F;if(F.landed)return 1;if(!F.cine&&F.alt*1e6>27){const H=COSMOS.H,m=COSMOS.B.earth,up=H.pos.clone().sub(m.pos).normalize();H.pos.addScaledVector(up,-Math.min(40,Math.max(4,F.alt*1e6*.3))*1e-6)}F.thr=0;COSMOS.flight.askLand();return 0});if(F)break}
 await W(1500);await ev(()=>COSMOS.flight.toggleEva());await W(2500);
 await ev(()=>{COSMOS.H.pitch=.1;COSMOS.H.yaw+=1.4});await W(600);
 await ev(r=>{COSMOS.keys.w=1;if(r)COSMOS.keys.Shift=1},run);await W(800);
 const log=[];for(let k=0;k<(+process.env.LOGN||0);k++){log.push(await ev(()=>{const F=COSMOS.flight.F,e=F.eva;return [+(F.geoH||0).toFixed(1),+e.sp.toFixed(2),+(e.slope||0).toFixed(2),e.grounded?1:0]}));await W(200)}if(log.length)console.log('log',JSON.stringify(log));
 for(let k=0;k<nf;k++){await pg.screenshot({path:path.join(out,`walk_${k}.png`),clip:{x:150,y:60,width:300,height:300}});await W(+(process.env.GAP||110))}
 await ev(()=>{COSMOS.keys.w=0;COSMOS.keys.Shift=0});
 console.log('errs',JSON.stringify(errs));await b.close()})();
