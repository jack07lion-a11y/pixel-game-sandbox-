// Замин-студия: node tests/cosmos_earth.js <outDir> [dist]  — look → dive → hold(100км) → land → walk
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=process.env.DIST?path.resolve(__dirname,'..','dist'):path.resolve(__dirname,'..');const out=process.argv[2]||'/tmp';
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const cx=await b.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true}),pg=await cx.newPage();
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?(process.env.DIST?'index.html':'cosmos.html'):u.pathname);
    if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
  await pg.goto('http://cosmos.local/?earth');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});
  await pg.waitForFunction(()=>COSMOS.earth&&COSMOS.earth.ready,null,{timeout:90000}).catch(()=>console.log('EARTH NOT READY'));
  const shot=async n=>{await pg.screenshot({path:path.join(out,`e_${n}.png`)});console.log('shot',n)},W=ms=>pg.waitForTimeout(ms);
  await W(4000);await shot('look');
  await pg.click('#eDive');let seen={};
  for(let i=0;i<1200;i++){await W(500);const s=await pg.evaluate(()=>({p:__edemo.phase,km:COSMOS.flight.F.alt*1000,v:COSMOS.flight.F.speedKms,h:COSMOS.flight.F.heat,form:COSMOS.flight.F.form,landed:!!COSMOS.flight.F.landed}));
    if(i%8===0)console.log(JSON.stringify(s));
    if(s.p==='dive'&&s.km<700&&!seen.a){seen.a=1;await shot('dive700')}
    if(s.p==='dive'&&s.km<130&&!seen.b){seen.b=1;await shot('dive130')}
    if(s.p==='hold'&&!seen.c){seen.c=1;await W(2500);await shot('hold')}
    if(process.env.QUICK&&s.p==='land'&&!seen.q){seen.q=1;await pg.evaluate(()=>{const o=COSMOS.B.earth,H=COSMOS.H,d=H.pos.clone().sub(o.pos).normalize();H.pos.copy(o.pos).addScaledVector(d,o.R+400e-6+COSMOS.flight.F.geoH*1e-6)})}
    if(s.p==='land'&&s.km<70&&!seen.d){seen.d=1;await shot('land70')}
    if(s.p==='land'&&s.km<5&&!seen.e){seen.e=1;await shot('land5')}
    if(s.p==='hold'&&seen.c&&!seen.click){seen.click=1;await pg.click('#eLand')}
    if(s.p==='walk'&&s.form==='eva'){await W(1500);await pg.evaluate(()=>{COSMOS.keys.w=1});await W(3500);await shot('walk');await pg.evaluate(()=>{COSMOS.keys.w=0});break}}
  console.log('fps',await pg.evaluate(()=>COSMOS.fps),'errors',JSON.stringify(errs.slice(0,5)));await b.close()})();
