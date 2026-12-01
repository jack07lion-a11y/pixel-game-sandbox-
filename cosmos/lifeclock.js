// Ҳаёти Замин: соати тамаддун ва симулятсияи қабила (детерминистӣ — бе сақлаш ҳам ҳамон таърих)
// Вақти бозӣ = вақти ҳақиқӣ (ҳамаи сайёраҳо). Танҳо дар Замин «соати тамаддун» CIV_RATE маротиба тезтар мегузарад:
// 24 дақиқаи ҳақиқӣ = 1 рӯзи тамаддун. Бозингар инро намебинад: Офтоб, шабу рӯз — ҳақиқӣ.
export const CIV_RATE=60;
const DAY=86400000;
let genesis=0,fresh=false;
try{genesis=+localStorage.getItem('cosmosGenesis')||0}catch(e){}
if(!genesis){genesis=Date.now();fresh=true;try{localStorage.setItem('cosmosGenesis',String(genesis))}catch(e){}}
// ?civ=<сол> — барои санҷиш/намоиш: таърихро ба пеш мебарад
let preview=0;try{const m=/[?&]civ=([\d.]+)/.exec(location.search);if(m)preview=+m[1]*365.25}catch(e){}
export const isFresh=()=>fresh;
export const civDays=()=>preview+(Date.now()-genesis)/DAY*CIV_RATE;
export const civYMD=d=>{const y=Math.floor(d/365.25),r=d-y*365.25;return{y:y+1,d:Math.floor(r)+1,h:Math.floor((r%1)*24)}};

// ---------- даврҳо ----------
// d0 — оғози давр бо рӯзҳои тамаддун
export const ERAS=[
  {d0:0,     k:'surv', n:'Зинда мондан: одамон аз динозаврҳо мегурезанд|Omon qolish: odamlar dinozavrlardan qochmoqda|Выживание: люди бегут от динозавров'},
  {d0:365*2, k:'fire', n:'Оташ ва капаҳо|Olov va chaylalar|Огонь и шалаши'},
  {d0:365*8, k:'hunt', n:'Қабилаи шикорчиён|Ovchilar qabilasi|Племя охотников'},
  {d0:365*20,k:'farm', n:'Деҳқонӣ: аввалин киштзорҳо|Dehqonchilik: ilk ekinzorlar|Земледелие: первые поля'},
  {d0:365*45,k:'vill', n:'Деҳаҳо: хонаҳои гилин|Qishloqlar: loy uylar|Деревни: глинобитные дома'},
  {d0:365*120,k:'town',n:'Шаҳракҳо ва роҳҳо|Shaharchalar va yo\'llar|Городки и дороги'}];
export function eraAt(d){let i=0;for(let k=0;k<ERAS.length;k++)if(d>=ERAS[k].d0)i=k;return i}
// Динозаврҳо: аввал бисёр, баъд кам мешаванд (ҳамон «сирри» Замин); ширхӯрон зиёд
export const dinoF=d=>{const y=d/365.25;return y<6?1:Math.max(.12,1-(y-6)/40)};
export const mammalF=d=>{const y=d/365.25;return Math.min(1,.35+y/25)};

// ---------- қабила ----------
// ҷойи қабила: водии Зарафшон, наздикии Самарқанд (ҳамон ҷо, ки Ҷумаманзар ва Ҷасурбек сар карданд)
export const TRIBE={lat:39.705,lon:66.905};
const MN=['Aziz','Botir','Jasur','Sardor','Temur','Ulug\'bek','Rustam','Bahrom','Shavkat','Davron','Farrux','Islom','Komil','Laziz','Nodir','Otabek','Sanjar','Tohir','Umid','Zafar','Alisher','Bobur','Doniyor','Elyor','G\'ayrat','Hamid','Jamshid','Murod','Oybek','Po\'lat','Qahramon','Shohruh','Valijon','Xurshid','Yusuf','Anvar','Behruz','Diyor','Firdavs','Javohir'];
const FN=['Nodira','Malika','Gulnora','Dilnoza','Zarina','Sevara','Shahlo','Feruza','Madina','Nigora','Oydin','Barno','Dildora','Gulchehra','Hulkar','Kamola','Lola','Mohira','Nilufar','Ozoda','Robiya','Sabina','Tanzila','Umida','Yulduz','Zilola','Mavjuda','Sitora','Nafisa','Muazzam','Charos','Durdona','Iroda','Jamila','Komila','Laylo','Marjona','Nozima','Parizod','Shoira'];
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
const P=[];let simDay=0,R=rng(19700101),nextId=1,villages=1,emigr=0;
export const LOG=[];   // {d, k, a, b}
const log=(d,k,a,b)=>{LOG.push({d,k,a,b});if(LOG.length>60)LOG.shift()};
function person(sex,birth,mom,dad,name){const p={id:nextId++,sex,b:birth,mom,dad,sp:null,dead:0,kids:0,name:name||(sex?MN:FN)[(R()*(sex?MN:FN).length)|0]};P.push(p);return p}
// оғоз: 26 нафар — пешво Ҷумаманзар, Ҷасурбек ва оилаҳо
{const s=(sex,age,name)=>person(sex,-age*365.25-R()*300,0,0,name);
 const jm=s(1,52,'Jumamanzar'),jw=s(0,47,'Oysha');jm.sp=jw.id;jw.sp=jm.id;
 const js=s(1,22,'Jasurbek');js.mom=jw.id;js.dad=jm.id;
 for(let i=0;i<6;i++){const h=s(1,20+R()*22),w=s(0,18+R()*20);h.sp=w.id;w.sp=h.id;const nk=(R()*3)|0;for(let k=0;k<nk;k++){const c=s(R()<.5?1:0,1+R()*12);c.mom=w.id;c.dad=h.id;w.kids++}}
 while(P.length<26)s(R()<.5?1:0,14+R()*20)}
const age=(p,d)=>(d-p.b)/365.25;
export const alive=()=>P.filter(p=>!p.dead);
export const byId=id=>P.find(p=>p.id===id);
export const ageOf=(p,d=civDays())=>Math.max(0,Math.floor(age(p,d)));
export const stats=()=>({pop:alive().length,villages,emigr});
// як рӯз: издивоҷ, ҳомиладорӣ/таваллуд, марг (пирӣ, бемориҳо, динозаврҳо — дар аввал хатарноктар)
function stepDay(d){const A=P.filter(p=>!p.dead),n=A.length,cap=90,fert=Math.max(.2,1-n/(cap*1.3)),df=dinoF(d);
  for(const p of A){const a=age(p,d);
    // марг
    let mr=a<5?.00005:a<45?.000015:a<60?.00008:a<75?.0005:.0025;mr+=.00002*df*(eraAt(d)<2?1:.3);
    if(R()<mr){p.dead=d;const s=p.sp&&byId(p.sp);if(s)s.sp=null;log(d,'die',p.name,Math.floor(a));continue}
    if(p.preg&&d>=p.preg){p.preg=0;const dad=byId(p.pd)||{name:''},c=person(R()<.51?1:0,d,p.id,p.pd);p.kids++;log(d,'born',c.name,p.name+'|'+dad.name)}
    // издивоҷ
    if(!p.sp&&p.sex===1&&a>=18&&a<45&&R()<.006){const cand=A.filter(q=>q.sex===0&&!q.sp&&!q.dead&&age(q,d)>=17&&age(q,d)<40&&q.mom!==p.mom);if(cand.length){const w=cand[(R()*cand.length)|0];p.sp=w.id;w.sp=p.id;log(d,'wed',p.name,w.name)}}
    // ҳомиладорӣ
    if(p.sex===0&&p.sp&&!p.preg&&a>=18&&a<42&&R()<.0019*fert*(p.kids<7?1:.2)){p.preg=d+270;p.pd=p.sp}}
  // қабила калон шуд — оилаҳои ҷавон деҳаи нав месозанд
  if(A.length>cap){const fam=A.filter(p=>p.sp&&p.sex===1&&age(p,d)<35).slice(0,5);for(const h of fam){const w=byId(h.sp);for(const q of[h,w])if(q){q.dead=-d;emigr++}for(const c of A)if((c.mom===(w&&w.id))&&age(c,d)<14){c.dead=-d;emigr++}}
    if(fam.length){villages++;log(d,'vill',fam[0].name,villages)}}}
// то рӯзи ҷорӣ ҳисоб мекунад (якбора то 400 рӯз дар як занг, то фрейм нашиканад)
export function syncTribe(maxSteps=400){const D=Math.floor(civDays());let n=0;while(simDay<D&&n<maxSteps){stepDay(simDay);simDay++;n++}return simDay>=D}
// аввалин бор: ҳамаи таърих (то 200 сол ҳам — ҳафтаи тамаддун = ~1 мс)
export function syncAll(){const D=Math.floor(civDays());while(simDay<D){stepDay(simDay);simDay++}}
export const simNow=()=>simDay;
// матни воқеа
export function eventText(e,lang){const {y,d}=civYMD(e.d),T={tg:0,uz:1,ru:2}[lang]||0,dt=[`${y}-сол, ${d}-рӯз`,`${y}-yil, ${d}-kun`,`${y}-й год, ${d}-й день`][T];
  const b=String(e.b||'').split('|');
  const tx={wed:[`${e.a} ва ${e.b} хонадор шуданд 💍`,`${e.a} va ${e.b} turmush qurishdi 💍`,`${e.a} и ${e.b} поженились 💍`],
    born:[`${b[0]} ва ${b[1]} соҳиби фарзанд шуданд: ${e.a} 👶`,`${b[0]} va ${b[1]}ning farzandi tug'ildi: ${e.a} 👶`,`У ${b[0]} и ${b[1]} родился ребёнок: ${e.a} 👶`],
    die:[`${e.a} (${e.b} сола) аз олам гузашт 🕯`,`${e.a} (${e.b} yosh) olamdan o'tdi 🕯`,`${e.a} (${e.b} лет) ушёл(а) из жизни 🕯`],
    vill:[`Оилаи ${e.a} деҳаи нав сохт (${e.b}-ум) 🏘`,`${e.a} oilasi yangi qishloq qurdi (${e.b}-chi) 🏘`,`Семья ${e.a} основала новую деревню (${e.b}-я) 🏘`]}[e.k]||['','',''];
  return dt+' · '+tx[T]}
// хонадоршавии охирин (барои ҷашни тӯй дар шаб)
export const recentWedding=(d=civDays())=>LOG.slice().reverse().find(e=>e.k==='wed'&&d-e.d<2);
