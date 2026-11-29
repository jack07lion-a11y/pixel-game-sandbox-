// Shovqin (noise) va yordamchi funksiyalar — protsedura bilan "low poly" ranglar uchun
export function hash(i,j,k){let h=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(k,1274126177);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295}
const sm=t=>t*t*(3-2*t),lr=(a,b,t)=>a+(b-a)*t;
export function noise(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),u=sm(x-xi),v=sm(y-yi),w=sm(z-zi);
  return lr(lr(lr(hash(xi,yi,zi),hash(xi+1,yi,zi),u),lr(hash(xi,yi+1,zi),hash(xi+1,yi+1,zi),u),v),
            lr(lr(hash(xi,yi,zi+1),hash(xi+1,yi,zi+1),u),lr(hash(xi,yi+1,zi+1),hash(xi+1,yi+1,zi+1),u),v),w)}
export function fbm(x,y,z,o=4){let s=0,a=.5,f=1,n=0;for(let i=0;i<o;i++){s+=a*noise(x*f+i*7.3,y*f+i*3.1,z*f+i*5.7);n+=a;f*=2.03;a*=.5}return s/n}
export const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)};
export const hx=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
export const mx=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
export function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967295}}
// Kraterlar maydoni: yo'nalish bo'yicha (-chuqurlik ... +chekka) siljish va qorong'ilik
export function makeCraters(n,seed,rMin,rMax){const r=rng(seed),a=[];
  for(let i=0;i<n;i++){const z=r()*2-1,t=r()*6.2832,q=Math.sqrt(1-z*z),big=Math.pow(r(),2.2);
    a.push({x:q*Math.cos(t),y:z,z:q*Math.sin(t),r:rMin+(rMax-rMin)*big,d:.35+.65*r()})}
  return a}
export function craterAt(cs,x,y,z){let d=0,sh=0;
  for(const c of cs){const dt=x*c.x+y*c.y+z*c.z;if(dt<.2)continue;const ang=Math.acos(dt>1?1:dt)/c.r;
    if(ang<1){const k=1-ang*ang;d-=c.d*k*.9;sh=Math.min(sh,-c.d*k)}else if(ang<1.35){d+=c.d*(1.35-ang)*.55;sh=Math.max(sh,.4*c.d*(1.35-ang))}}
  return[d,sh]}
// Yo'l-yo'l (polosa) palitra: v — doimiy son, pal — ranglar ro'yxati (davriy), soft — o'tish yumshoqligi
export function bands(v,pal,soft=.3){const n=pal.length;let i=Math.floor(v),f=v-i;i=((i%n)+n)%n;const j=(i+1)%n;return mx(pal[i],pal[j],ss(.5-soft,.5+soft,f))}
