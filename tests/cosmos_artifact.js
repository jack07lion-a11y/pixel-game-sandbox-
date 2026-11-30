// Санҷиши artifact/ дар Chromium (бо қолаби оддии html/body): node tests/cosmos_artifact.js <outDir>
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..','artifact'),out=process.argv[2]||'/tmp';
const MIME={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.txt':'text/plain'};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const cx=await b.newContext({viewport:{width:844,height:390},hasTouch:true}),pg=await cx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  await pg.route('http://art.local/**',r=>{const u=new URL(r.request().url());let f=u.pathname==='/'?'index.html':u.pathname.slice(1);const p=path.join(root,f);if(!fs.existsSync(p))return r.fulfill({status:404,body:'nf'});
    let body=fs.readFileSync(p);if(f==='index.html')body='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>'+body+'</body></html>';
    r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body})});
  await pg.goto('http://art.local/');await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:90000});
  await pg.waitForFunction(()=>COSMOS.earth&&COSMOS.earth.ready,null,{timeout:90000}).catch(()=>console.log('EARTH NOT READY'));await pg.waitForTimeout(5000);
  await pg.screenshot({path:path.join(out,'art_look.png')});console.log('mode',await pg.evaluate(()=>window.COSMOS_MODE+' '+!!document.querySelector('#eDive')),'errors',JSON.stringify(errs.slice(0,6)));await b.close()})();
