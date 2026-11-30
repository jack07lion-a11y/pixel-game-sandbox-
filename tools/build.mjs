// Коинот: ҳамаи модулҳоро ба ЯК файли html ҷамъ мекунад → dist/cosmos.html
import {build} from 'esbuild';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const r=await build({entryPoints:[path.join(root,'cosmos/main.js')],bundle:true,minify:true,format:'iife',target:['safari14','chrome90'],write:false,legalComments:'none',
  alias:{three:path.join(root,'cosmos/three.module.min.js')}});
let html=fs.readFileSync(path.join(root,'cosmos.html'),'utf8');
html=html.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/,'').replace(/<script type="module" src="[^"]*"><\/script>/,()=>'<script>'+r.outputFiles[0].text.replace(/<\/script/g,'<\\/script')+'</script>');
import crypto from 'crypto';
const ver=crypto.createHash('sha1').update(html).digest('hex').slice(0,10);
const out=path.join(root,'dist');fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'index.html'),html);fs.writeFileSync(path.join(out,'cosmos.html'),html);
for(const f of fs.readdirSync(path.join(root,'tools/pwa'))){let b=fs.readFileSync(path.join(root,'tools/pwa',f));if(f==='sw.js')b=b.toString().replace('__VERSION__',ver);fs.writeFileSync(path.join(out,f),b)}
fs.mkdirSync(path.join(out,'models'),{recursive:true});for(const f of fs.readdirSync(path.join(root,'cosmos/models')))fs.copyFileSync(path.join(root,'cosmos/models',f),path.join(out,'models',f));
fs.mkdirSync(path.join(out,'earth'),{recursive:true});for(const f of fs.readdirSync(path.join(root,'cosmos/earth')))fs.copyFileSync(path.join(root,'cosmos/earth',f),path.join(out,'earth',f));
console.log('dist/index.html',(html.length/1024).toFixed(0)+' KB, version',ver);
