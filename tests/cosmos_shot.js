// Коинот: скриншот ва санҷиши хато. Истифода: node tests/cosmos_shot.js <id[,id...]|overview> [lang] [outDir]
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const ids=(process.argv[2]||'sun').split(',');const lang=process.argv[3]||'tg';const out=process.argv[4]||'/tmp';
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const cx=await b.newContext({viewport:{width:1100,height:640},deviceScaleFactor:1}),pg=await cx.newPage();
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  await pg.route('http://cosmos.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,u.pathname==='/'?'cosmos.html':u.pathname);
    if(!fs.existsSync(f))return r.fulfill({status:404,body:'nf'});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
  await pg.addInitScript(l=>{try{localStorage.setItem('cosmosLang',l)}catch(e){}},lang);
  await pg.goto('http://cosmos.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});await pg.waitForTimeout(1500);
  for(const id of ids){
    if(id==='overview')await pg.evaluate(()=>{COSMOS.overview();COSMOS.S.dist=COSMOS.S.distGoal});else await pg.evaluate(i=>{COSMOS.focus(i,true);COSMOS.S.dist=COSMOS.S.distGoal*1.0;void 0},id);
    await pg.waitForTimeout(1800);const f=path.join(out,`cosmos_${id}_${lang}.png`);await pg.screenshot({path:f});console.log('shot',f)}
  console.log('fps',await pg.evaluate(()=>COSMOS.fps),'errors',JSON.stringify(errs.slice(0,6)));await b.close()})();
