// Каталоги ҷисмҳои берун аз системаи офтобӣ (бо координатаҳои ҳақиқӣ) → сатрҳо барои world.js
import {LY,ecl,galToWorld,STARS,PULSARS,BHOLES,NEBULAE,CLUSTERS,GALAXIES,MQ,STRUCTS,MW_ARMS,MW_KEEP,EXO,EXO_HOST,NOTE,NM,RSUN_KM} from './galaxy.js';
import {toUz} from './moons.js';

const hashI=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const tri=(a,b,c)=>`${a}|${b}|${c}`;
const WORD={
 wd:['сафеди карлик','oq mitti','белый карлик'],ns:['ситораи нейтронӣ','neytron yulduz','нейтронная звезда'],sg:['абарҳиганти','o\'ta gigant','сверхгигант'],gi:['гиганти','gigant','гигант'],rd:['сурхи карлик','qizil mitti','красный карлик'],ms:['пайдарпайи асосӣ','bosh ketma-ketlik','главной последовательности'],
 neb_e:['туманнокии эмиссионӣ','emission tumanlik','эмиссионная туманность'],neb_p:['туманнокии сайёравӣ','sayyoraviy tumanlik','планетарная туманность'],neb_s:['бақияи абарнав','o\'ta yangi qoldig\'i','остаток сверхновой'],neb_d:['туманнокии торик','qora tumanlik','тёмная туманность'],
 cl_o:['хушаи кушодаи ситораҳо','ochiq yulduz to\'dasi','рассеянное звёздное скопление'],cl_g:['хушаи кураи ситораҳо','sharsimon yulduz to\'dasi','шаровое звёздное скопление'],
 g_s:['галактикаи спиралӣ','spiral galaktika','спиральная галактика'],g_e:['галактикаи эллиптикӣ','elliptik galaktika','эллиптическая галактика'],g_i:['галактикаи номунтазам','nomunosib galaktika','неправильная галактика'],g_l:['галактикаи линзамонанд','linzasimon galaktika','линзовидная галактика']};
const pick=(w,i)=>WORD[w][i];
function starDesc(s){const cls=s.spec==='пулсар'?'ns':s.R<.03?'wd':(s.R>100||/I[ab]/.test(s.spec)&&s.R>20)?'sg':(s.R>8||/III/.test(s.spec))?'gi':(s.T<3900&&s.M<.6)?'rd':'ms';
  const T=[0,1,2].map(i=>cls==='sg'||cls==='gi'?(i===0?`${pick(cls,0)} ${s.spec}`:i===1?`${s.spec} ${pick(cls,1)}`:`${pick(cls,2)} ${s.spec}`):`${pick(cls,i)} (${s.spec})`);
  return tri(`{n} — ситора: ${T[0]}.`,`{n} — yulduz: ${T[1]}.`,`{n} — звезда: ${T[2]}.`)}
const R_STAR=R=>R*RSUN_KM; // км
export const COSMIC=[],COSMIC_REGIONS=[];
const addBody=o=>{o.f=o.f||{};COSMIC.push(o)};
// ---- ситораҳо ----
const starIds=new Set();
for(const s of STARS){starIds.add(s.id);const note=NOTE[s.id]||(s.id==='polaris'?NOTE.polaris:s.id==='proxima'?NOTE.proxima:null);
  addBody({id:s.id,type:'star',far:1,cosmic:'star',n:NM(s.ru),d:NOTE[s.id]||starDesc(s),pos:ecl(s.ra,s.dec,s.ly),T:s.T,L:s.L,lm:s.fam?4e4*LY:60*LY,fk:9,
    f:{diam:2*R_STAR(s.R),ly:s.ly,spec:s.spec,tK:s.T,lum:s.L,rs:s.R,ms:s.M}})}
// ситораҳои мизбон барои экзосайёраҳо
for(const h of EXO){if(!h.ru)continue;const id=h.host;starIds.add(id);const st={spec:h.spec,R:h.R,T:h.T,M:h.M,L:h.L};
  addBody({id,type:'star',far:1,cosmic:'star',n:NM(h.ru),d:starDesc(st),pos:ecl(h.ra,h.dec,h.ly),T:h.T,L:h.L,lm:200*LY,fk:12,f:{diam:2*R_STAR(h.R),ly:h.ly,spec:h.spec,tK:h.T,lum:h.L,rs:h.R,ms:h.M}})}
// экзосайёраҳо
const LOOK={rock:'rock',lava:'lava',ocean:'ocean',ice:'ice',gas:'gas',hotgas:'hotgas',hotblue:'hotblue'};
for(const h of EXO){const host=EXO_HOST[h.host]||h.host;
  for(const p of h.list){const hs=hashI(p.id);
    addBody({id:p.id,type:'exo',parent:host,n:NM(p.ru),orb:p.a*149597.87,vp:Math.max(1.8,Math.min(160,3.3*Math.sqrt(p.per))),ph:(hs%628)/100,inc:(hs>>4)%5,tidal:p.a<.1?1:0,look:LOOK[p.look]||'rock',
      d:tri('{n} — экзосайёра дар гирди {p}.','{n} — {p} atrofidagi ekzosayyora.','{n} — экзопланета у звезды {p}.'),lm:Math.max(1,p.a*149597.87)*20,
      f:{diam:p.R*12742,dist:p.a,distU:'au',per:p.per,re:p.R}})}}
// пулсарҳо ва сӯрохиҳои сиёҳ, квазарҳо
for(const p of PULSARS)addBody({id:p.id,type:'pulsar',cosmic:'pulsar',n:NM(p.ru),pos:ecl(p.ra,p.dec,p.ly),spin:Math.max(.05,p.per)*2,R:.01,lm:3000*LY,fk:12,d:NOTE[p.note]||tri('{n} — ситораи нейтронии пулсар (гардиш ≈'+p.per+' с).','{n} — pulsar neytron yulduzi (aylanish ≈'+p.per+' s).','{n} — нейтронная звезда-пульсар (период ≈'+p.per+' с).'),f:{ly:p.ly,diam:20}});
for(const b of BHOLES){const pos=b.id==='sgra'?[...galToWorld(0,0,0)]:ecl(b.ra,b.dec,b.ly);const R=Math.max(.0029533*b.m,.00006);
  addBody({id:b.id,type:'bh',cosmic:'bh',n:NM(b.ru),pos,R,lm:b.m>1e5?(b.m>1e8?1e12*LY:2e5*LY):3000*LY,fk:9,d:tri('{n} — сӯрохии сиёҳ: ҷисме, ки аз он ҳатто рӯшноӣ намебарояд.','{n} — qora tuynuk: undan yorug\'lik ham qochib chiqa olmaydi.','{n} — чёрная дыра: из неё не может вырваться даже свет.'),f:{ly:b.ly,mText:b.m>=1e6?(b.m/1e6).toPrecision(3)+' млн M☉':b.m>=1e3?Math.round(b.m)+' M☉':b.m+' M☉'}})}
for(const q of MQ)addBody({id:q.id,type:'quasar',cosmic:'quasar',n:NM(q.ru),pos:ecl(q.ra,q.dec,q.ly),R:1e9,lm:1e12*LY,fk:14,d:tri('{n} — квазар: ядрои фаъоли галактика, ки сӯрохии сиёҳи азим онро равшан мекунад.','{n} — kvazar: ulkan qora tuynuk yoritadigan faol galaktika yadrosi.','{n} — квазар: активное ядро галактики, питаемое сверхмассивной чёрной дырой.'),f:{ly:q.ly}});
// туманнокҳо, хушаҳо, галактикаҳо
for(const n of NEBULAE)addBody({id:n.id,type:'nebula',cosmic:'nebula',nonsolid:1,n:NM(n.ru),pos:ecl(n.ra,n.dec,n.ly),R:n.size/2*LY,col:n.col,kind:n.kind,lm:500*n.size/2*LY,fk:2.6,d:tri(`{n} — ${pick('neb_'+n.kind,0)}.`,`{n} — ${pick('neb_'+n.kind,1)}.`,`{n} — ${pick('neb_'+n.kind,2)}.`),f:{ly:n.ly,sizeLy:n.size}});
for(const c of CLUSTERS)addBody({id:c.id,type:'cluster',cosmic:'cluster',nonsolid:1,n:NM(c.ru),pos:ecl(c.ra,c.dec,c.ly),R:c.size/2*LY,kind:c.kind,lm:500*c.size/2*LY,fk:4,d:tri(`{n} — ${pick('cl_'+c.kind,0)}.`,`{n} — ${pick('cl_'+c.kind,1)}.`,`{n} — ${pick('cl_'+c.kind,2)}.`),f:{ly:c.ly,sizeLy:c.size}});
for(const g of GALAXIES)addBody({id:g.id,type:'galaxy',cosmic:'galaxy',nonsolid:1,n:NM(g.ru),pos:ecl(g.ra,g.dec,g.ly),R:g.size/2*LY,kind:g.kind,tilt:g.tilt,pts:g.pts,col:g.col,ly:g.ly,lm:Math.max(300*g.size/2*LY,2e6*LY),fk:2.4,d:tri(`{n} — ${pick('g_'+g.kind,0)}.`,`{n} — ${pick('g_'+g.kind,1)}.`,`{n} — ${pick('g_'+g.kind,2)}.`),f:{ly:g.ly,sizeLy:g.size}});
// ---- минтақаҳо (барчасп) ----
const reg=(id,tg,uzn,ru,d,pos,dist,extra={})=>COSMIC_REGIONS.push({id,type:'region',cosmic:1,n:tri(tg,uzn,ru),d,pos,dist,f:{...extra.f},lm:extra.lm,lmInf:extra.inf,shell:extra.shell,web:extra.web});
for(const s of STRUCTS){const pos=s.id==='cosmicweb'||s.id==='cmb'?[0,0,0]:ecl(s.ra,s.dec,s.ly);
  COSMIC_REGIONS.push({id:s.id,type:'region',cosmic:1,n:NM(s.ru),d:s.desc,pos,dist:Math.max(s.size*LY*.9,2e17),f:{ly:s.ly,sizeLy:s.size},lm:s.id==='cmb'||s.id==='cosmicweb'?undefined:Math.max(s.size*LY*3,3e18),lmInf:s.id==='cmb'||s.id==='cosmicweb',web:s.id==='cosmicweb',cmb:s.id==='cmb'})}
const K=4.4;
for(const a of MW_ARMS){const r=20000,ph=(a.phi0*Math.PI/180)+K*Math.log(r/3000);COSMIC_REGIONS.push({id:a.id,type:'region',cosmic:1,n:NM(a.ru),d:a.desc,pos:galToWorld(Math.cos(ph)*r*LY,Math.sin(ph)*r*LY,0),dist:6e14,f:{},lm:1e16})}
for(const k of MW_KEEP){const pos=k.pos||galToWorld(k.gal[0]*LY,k.gal[1]*LY,k.gal[2]*LY);COSMIC_REGIONS.push({id:k.id,type:'region',cosmic:1,n:NM(k.ru),d:k.desc,pos,dist:k.dist,f:{},lm:5e16,fermi:k.id==='fermi',dark:k.id==='darkhalo'})}
