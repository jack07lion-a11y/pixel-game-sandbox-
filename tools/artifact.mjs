// Artifact барои «Замин»: dist/index.html → artifact/index.html (қолаб + боркунак) + game.js + assets/. Пеш аз он: node build.mjs
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'artifact'),ass=path.join(out,'assets');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(ass,{recursive:true});
const html=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
const style=html.match(/<style>[\s\S]*?<\/style>/)[0];
const b0=html.indexOf('<body'),b1=html.indexOf('>',b0)+1,b2=html.lastIndexOf('</body>');let body=html.slice(b1,b2);
const s1=body.indexOf('</script>'),s2=body.indexOf('<script>',s1),s3=body.lastIndexOf('</script>');
const bundle=body.slice(s2+8,s3).replace(/<\\\/script/g,'</script');
const LOADER=`<script>
(async()=>{document.body.dataset.mode='look';
 const bad=m=>{const t=document.querySelector('#toast');if(t){t.textContent=m;t.classList.add('on')}};
 const raw=async(p,type)=>{const r=await fetch(p);if(!r.ok)throw new Error(p);return URL.createObjectURL(new Blob([await r.arrayBuffer()],{type}))};
 const b64=async(p,type)=>{const t=(await(await fetch(p)).text()).trim(),bin=atob(t),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return URL.createObjectURL(new Blob([a],{type}))};
 try{const [ship,astronaut,color,water,dem,clouds,rivers,sats,stars]=await Promise.all([b64('assets/ship.b64.txt','model/gltf-binary'),b64('assets/astronaut.b64.txt','model/gltf-binary'),raw('assets/color.jpg','image/jpeg'),raw('assets/water.jpg','image/jpeg'),raw('assets/dem.jpg','image/jpeg'),raw('assets/clouds.png','image/png'),raw('assets/rivers.json','application/json'),raw('assets/sats.json','application/json'),raw('assets/stars.json','application/json')]);
  window.COSMOS_ASSETS={ship,astronaut,earth:{color,water,dem,clouds,rivers,sats,stars}};window.COSMOS_MODE='earth';
  const s=document.createElement('script');s.src='game.js';document.body.appendChild(s)}catch(e){console.error(e);bad('Yuklashda xato: '+e.message)}})();
</script>`;
fs.writeFileSync(path.join(out,'index.html'),`<title>Yer modeli</title>\n${style}\n${body.slice(0,s2)}${LOADER}${body.slice(s3+9)}`);
fs.writeFileSync(path.join(out,'game.js'),bundle);
const wb=(f,n)=>fs.writeFileSync(path.join(ass,n+'.b64.txt'),fs.readFileSync(path.join(root,'dist/models',f)).toString('base64'));
wb('ship.glb','ship');wb('astronaut.glb','astronaut');
for(const f of['color.jpg','water.jpg','dem.jpg','clouds.png','rivers.json','sats.json','stars.json'])fs.copyFileSync(path.join(root,'dist/earth',f),path.join(ass,f));
console.log('artifact ready',fs.readdirSync(out),fs.readdirSync(ass).map(f=>f+':'+(fs.statSync(path.join(ass,f)).size/1024|0)+'K').join(' '))
