// Замин: ба (lat,lon) нишастан, берун шудан, суратгирӣ аз сатҳи чашм. node tests/cosmos_terrain_shot.js lat lon [outDir] [alt_m]
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=process.env.DIST?path.resolve(__dirname,'..','dist'):path.resolve(__dirname,'..');const [la,lo]=[+process.argv[2]||46,+process.argv[3]||8],out=process.argv[4]||'/tmp',alt=+process.argv[5]||300;
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const pg=await(await b.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true})).newPage();const errs=[];
  pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text().slice(0,300))});
  await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?(process.env.DIST?'index.html':'cosmos.html'):u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
  await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});
  await pg.waitForFunction(()=>COSMOS.earth&&COSMOS.earth.ready,null,{timeout:90000}).catch(()=>console.log('EARTH NOT READY'));
  const W=ms=>pg.waitForTimeout(ms),ev=(f,a)=>pg.evaluate(f,a);
  await ev(()=>COSMOS.focus('earth',true));await W(600);await ev(()=>COSMOS.setMode('fly'));await pg.waitForFunction(()=>COSMOS.flight.V.ready,null,{timeout:90000});await W(3000);
  await ev(([la,lo,alt])=>{const m=COSMOS.B.earth,H=COSMOS.H,F=COSMOS.flight.F;F.landedOnce=true;COSMOS.flight.setWaypoint('earth');const a=la*Math.PI/180,b=lo*Math.PI/180,v=H.pos.clone().set(Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)).multiplyScalar(1+alt/6371000);H.pos.copy(m.spinG.localToWorld(v));const to=m.pos.clone().sub(H.pos).normalize();H.yaw=Math.atan2(-to.x,-to.z);H.pitch=Math.asin(to.y);F.vel.set(0,0,0)},[la,lo,alt]);
  await W(2500);await ev(()=>COSMOS.flight.askLand());
  let landed=false;for(let i=0;i<40;i++){await W(1500);const s=await ev(()=>{const F=COSMOS.flight.F;return JSON.stringify({l:F.landed&&F.landed.id,cine:F.cine&&F.cine.k,alt:Math.round(F.alt*1e6)})});if(i%3==0)console.log(s);if(JSON.parse(s).l==='earth'){landed=true;break}}
  console.log('landed',landed);await W(2500);await ev(()=>COSMOS.flight.toggleEva());await W(2500);await ev(()=>{COSMOS.H.pitch=.1});await W(800);
  const tag=process.env.TAG||'';await pg.screenshot({path:path.join(out,`ter${tag}_${la}_${lo}.png`)});
  console.log('geo',await ev(()=>document.querySelector('#geo').textContent),'fps',await ev(()=>COSMOS.fps),'errors',JSON.stringify(errs.slice(0,6)));await b.close()})();
