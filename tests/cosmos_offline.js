// Санҷиши офлайн: сервер → боз кардан → SW → интернетро қатъ → навсозӣ → бозӣ бояд кор кунад
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dist=path.resolve(__dirname,'../dist');
const MIME={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let f=path.join(dist,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))});
srv.listen(0,async()=>{const port=srv.address().port,url=`http://localhost:${port}/`;
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const ctx=await b.newContext({viewport:{width:844,height:390}});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto(url);await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:60000});
 await pg.evaluate(()=>navigator.serviceWorker.ready);await pg.waitForTimeout(1500);
 console.log('online ok; SW controller after 1st load:',await pg.evaluate(()=>!!navigator.serviceWorker.controller),'toast:',await pg.evaluate(()=>document.querySelector('#toast').textContent));
 await pg.reload();await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready);
 console.log('controlled after reload:',await pg.evaluate(()=>!!navigator.serviceWorker.controller),'caches:',await pg.evaluate(async()=>(await caches.keys()).join()+' '+(await (await caches.open((await caches.keys())[0])).keys()).length+' files'));
 await ctx.setOffline(true);srv.close();
 await pg.reload();await pg.waitForFunction(()=>window.COSMOS&&COSMOS.ready,null,{timeout:30000});
 console.log('OFFLINE reload ok, objects:',await pg.evaluate(()=>COSMOS.list.length),'errors',JSON.stringify(errs));
 await b.close()});
