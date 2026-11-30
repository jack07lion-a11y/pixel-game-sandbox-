// Коинот: санҷиши ҳолатҳои киштӣ/кайҳоннавард. node tests/cosmos_fly.js <сценария> [outDir]
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=process.env.DIST?path.resolve(__dirname,'..','dist'):path.resolve(__dirname,'..');const scen=process.argv[2]||'ship';const out=process.argv[3]||'/tmp';
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const cx=await b.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true}),pg=await cx.newPage();
  const errs=[];pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n').slice(1,4).join('|')));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?(process.env.DIST?'index.html':'cosmos.html'):u.pathname);
    if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
  await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});
  await pg.waitForFunction(()=>COSMOS.flight&&COSMOS.flight.F&&true);
  const shot=async n=>{await pg.screenshot({path:path.join(out,`fly_${n}.png`)});console.log('shot',n)};
  const ev=(f,a)=>pg.evaluate(f,a);
  const scenario=require(process.env.SCEN||path.join(__dirname,'cosmos_fly_scen.js'));
  await scenario(pg,shot,ev,scen);
  console.log('fps',await ev(()=>COSMOS.fps),'errors',JSON.stringify(errs.slice(0,6)));await b.close()})();
