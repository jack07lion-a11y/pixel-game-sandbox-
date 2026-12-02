// procedural-terrains@2.1.0 (MIT, ZyFou) дан GLSL-и воқеиро мебарорад → cosmos/lib/terrain/pt_glsl.js
// Истифода: node tools/vendor_pt_glsl.mjs <роҳ ба package/dist>
import fs from 'fs';import path from 'path';import {pathToFileURL,fileURLToPath} from 'url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dist=path.resolve(process.argv[2]||'package/dist');
const m=n=>import(pathToFileURL(path.join(dist,fs.readdirSync(dist).find(f=>f.startsWith(n)))).href);
const bg=await m('biomeGLSL-'),pg=await m('planetGLSL-');
const fn=(src,sig)=>{const i=src.indexOf(sig);if(i<0)throw new Error('нест: '+sig);let d=0,j=src.indexOf('{',i);const s=i;for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'&&--d===0)break}return src.slice(s,j+1)};
const hash12=fn(bg.N,'float hash12(vec2 p)'),prims3=bg.NOISE_STACK_PRIMS3D_GLSL||bg.a,vn3=fn(prims3,'vec4 vnoised3(vec3 p)');
const pl=Object.values(pg).filter(v=>typeof v==='string').join('\n');const hash13=fn(pl,'float hash13(vec3 p3)');
const out=`// АВТОМАТӢ: tools/vendor_pt_glsl.mjs. Манбаъ: procedural-terrains 2.1.0 (MIT © 2026 ZyFou) — cosmos/lib/terrain/LICENSE.procedural-terrains
export const PT_GLSL=${JSON.stringify([hash12,hash13,vn3].join('\n\n'))};\n`;
fs.writeFileSync(path.join(root,'cosmos/lib/terrain/pt_glsl.js'),out);console.log('ok',out.length);
