// Экранная запись воридшавӣ: node tests/cosmos_rec.js <outDir>
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),out=process.argv[2]||'/tmp';
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const cx=await b.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,recordVideo:{dir:out,size:{width:844,height:390}}}),pg=await cx.newPage();
  await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?'cosmos.html':u.pathname);
    if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
  await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});
  await pg.waitForFunction(()=>COSMOS.earth&&COSMOS.earth.ready,null,{timeout:90000}).catch(()=>{});
  const ev=(f,a)=>pg.evaluate(f,a);
  await ev(()=>COSMOS.focus('earth',true));await pg.waitForTimeout(600);await ev(()=>COSMOS.setMode('fly'));await pg.waitForTimeout(4000);
  await ev(()=>{const m=COSMOS.B.earth,H=COSMOS.H,F=COSMOS.flight.F;F.landedOnce=true;const a=.7,b=1.2,v=H.pos.clone().set(Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)).multiplyScalar(1+450/6371);H.pos.copy(m.spinG.localToWorld(v));const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);F.vel.set(0,0,0);F.thr=1});
  for(let i=0;i<150;i++){await pg.waitForTimeout(400);const s=await ev(()=>{const F=COSMOS.flight.F;return F.landed||F.cine||F.alt*1000<12});if(s)break}
  await pg.waitForTimeout(1500);await cx.close();await b.close();console.log('done')})();
