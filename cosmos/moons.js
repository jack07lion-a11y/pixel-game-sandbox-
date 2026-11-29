// Моҳҳо: маълумот (a — ҳазор км, d — диаметр км, e — эксцентриситет, r — баръакс). Рақамҳо тақрибианд.
// Формат: 'id|Ном(русӣ)|a|d|флагҳо'. Флагҳо: r=баръакс, e0.16=эксцентриситет, i30=моил, k=намуди ранг (rock/ice/dark/red/tan)
const J='jupiter',S='saturn',UR='uranus',N='neptune',PL='pluto';
const RAW={
[J]:`metis|Метида|128|43|k=dark
adrastea|Адрастея|129|16|k=dark
amalthea|Амальтея|181.4|167|k=red
thebe|Теба|222|99|k=dark
themisto|Фемисто|7284|8|i43
leda|Леда|11165|21|i28
himalia|Гималия|11461|170|e0.16 i28
lysithea|Лиситея|11717|36|i28
elara|Элара|11741|86|i28
dia|Диа|12555|4|i28
carpo|Карпо|17058|3|i53
valetudo|Валетудо|18928|1|e0.22 i34
euporie|Эвпорея|19088|2|r
ananke|Ананке|21276|29|r i148
carme|Карме|23404|46|r i165
pasiphae|Пасифе|23624|60|r i151
sinope|Синопа|23939|38|r i158
callirrhoe|Каллироя|24102|9|r i147
megaclite|Мегаклита|23493|6|r i152
taygete|Тайгета|23280|5|r i165
chaldene|Халдена|23100|4|r i165
iocaste|Иокаста|21060|5|r i149
praxidike|Праксидика|20908|7|r i149
harpalyke|Гарпалика|20858|4|r i149
erinome|Эринома|23196|3|r i165
isonoe|Исоноя|23155|4|r i165
kalyke|Калика|23483|5|r i165
autonoe|Аутоноя|24046|4|r i152
thyone|Тиона|20939|4|r i149
hermippe|Гермиппа|21182|4|r i151
aitne|Этна|23229|3|r i165
eurydome|Эвридома|22865|3|r i150
euanthe|Эвантея|20797|3|r i149
sponde|Спонда|23487|2|r i151
kale|Кале|23217|2|r i165
pasithee|Пасифея|23096|2|r i165
hegemone|Гегемона|23577|3|r i155
mneme|Мнеме|21129|2|r i149
aoede|Аэда|23981|4|r i158
thelxinoe|Телксиноя|21162|2|r i151
arche|Арх|23355|3|r i165
kallichore|Каллихора|24043|2|r i165
helike|Гелика|21263|4|r i155
eukelade|Эвкелада|23328|4|r i165
cyllene|Киллена|23800|2|r i150
kore|Кора|24543|2|r i145
herse|Герса|22134|2|r i164
orthosie|Ортозия|20721|2|r i145`,
[S]:`pan|Пан|133.6|28|k=ice
daphnis|Дафнис|136.5|8|k=ice
atlas|Атлас|137.7|30|k=ice
prometheus|Прометей|139.4|86|k=ice
pandora|Пандора|141.7|81|k=ice
epimetheus|Эпиметей|151.4|116|k=ice
janus|Янус|151.5|179|k=ice
aegaeon|Эгеон|167.5|1|k=ice
mimas|Мимас|185.5|396|k=ice
methone|Мефона|194|3|k=ice
anthe|Анфа|197.7|2|k=ice
pallene|Паллена|212|4|k=ice
tethys|Тефия|294.7|1062|k=ice
telesto|Телесто|294.7|24|k=ice
calypso|Калипсо|294.7|21|k=ice
dione|Диона|377.4|1123|k=ice
helene|Елена|377.4|36|k=ice
polydeuces|Полидевк|377.4|3|k=ice
hyperion|Гиперион|1481|270|e0.1 k=tan
iapetus|Япет|3561|1469|i15 k=ice
kiviuq|Кивиюк|11294|16|i46 k=dark
ijiraq|Ииирак|11441|12|i46 k=dark
phoebe|Феба|12948|213|r i173 k=dark
paaliaq|Пааляк|15200|22|i46 k=dark
skathi|Скади|15541|8|r i152 k=dark
albiorix|Альбиорикс|16182|32|i34 k=red
bebhionn|Бефинд|17119|6|i35 k=red
erriapus|Эррапо|17343|10|i34 k=red
siarnaq|Сиарнак|17531|40|i46 k=dark
skoll|Сколль|17665|6|r i161 k=dark
tarvos|Тарвос|18009|15|i34 k=red
greip|Грип|18206|6|r i173 k=dark
hyrrokkin|Хиррокин|18437|8|r i151 k=dark
mundilfari|Мундильфари|18685|7|r i167 k=dark
narvi|Нарви|19007|7|r i145 k=dark
suttungr|Суттунг|19459|7|r i175 k=dark
bergelmir|Бергельмир|19336|6|r i158 k=dark
hati|Хати|19846|6|r i166 k=dark
bestla|Бестла|20192|7|r i145 k=dark
thrymr|Трюм|20314|7|r i177 k=dark
farbauti|Фарбаути|20377|5|r i158 k=dark
aegir|Эгир|20751|6|r i167 k=dark
kari|Кари|22089|7|r i156 k=dark
fenrir|Фенрир|22454|4|r i163 k=dark
surtur|Сурт|22707|6|r i166 k=dark
ymir|Имир|23040|18|r i173 k=dark
loge|Логи|23058|6|r i167 k=dark
fornjot|Фарнйот|25146|6|r i170 k=dark`,
[UR]:`cordelia|Корделия|49.8|40|k=dark
ophelia|Офелия|53.8|43|k=dark
bianca|Бианка|59.2|51|k=dark
cressida|Крессида|61.8|80|k=dark
desdemona|Дездемона|62.7|64|k=dark
juliet|Джульетта|64.4|94|k=dark
portia|Порция|66.1|135|k=dark
rosalind|Розалинда|69.9|72|k=dark
cupid|Купидон|74.8|18|k=dark
belinda|Белинда|75.3|90|k=dark
perdita|Пердита|76.4|30|k=dark
puck|Пак|86|162|k=dark
mab|Маб|97.7|25|k=ice
miranda|Миранда|129.9|472|k=ice
ariel|Ариэль|190.9|1158|k=ice
umbriel|Умбриэль|266|1169|k=dark
titania|Титания|436.3|1577|k=ice
oberon|Оберон|583.5|1523|k=ice
francisco|Франсиско|4276|22|r i147 k=dark
caliban|Калибан|7231|72|r i141 k=dark
stephano|Стефано|8004|32|r i144 k=dark
trinculo|Тринкуло|8504|18|r i167 k=dark
sycorax|Сикоракса|12179|150|r i159 k=red
margaret|Маргарита|14345|20|e0.68 i57 k=dark
prospero|Просперо|16256|50|r i152 k=dark
setebos|Сетебос|17418|48|r i158 k=dark
ferdinand|Фердинанд|20901|20|r i170 k=dark`,
[N]:`naiad|Наяда|48.2|66|k=dark
thalassa|Таласса|50.1|82|k=dark
despina|Деспина|52.5|150|k=dark
galatea|Галатея|62|176|k=dark
larissa|Ларисса|73.5|194|k=dark
hippocamp|Гиппокамп|105.3|35|k=dark
proteus|Протей|117.6|420|k=dark
nereid|Нереида|5513|340|e0.75 i7 k=ice
halimede|Галимеда|16611|62|r i112 k=dark
sao|Сао|22228|44|i48 k=dark
laomedeia|Лаомедея|23567|42|i34 k=dark
psamathe|Псамата|46738|40|r i137 k=dark
neso|Несо|49285|60|r i132 k=dark`,
[PL]:`styx|Стикс|42.7|16|k=ice
nix|Никта|48.7|50|k=ice
kerberos|Цербер|57.8|19|k=dark
hydra|Гидра|64.7|51|k=ice`};

export const PARENT={ // GM (км³/с²), радиуси воқеӣ (км), (k0,k1) харитаи фишурда
  earth:{gm:398600,Rk:6371,k0:.9,k1:.55},mars:{gm:42828,Rk:3390,k0:1.1,k1:.88},
  jupiter:{gm:126687000,Rk:71492,k0:.995,k1:.858},saturn:{gm:37931000,Rk:60268,k0:1.82,k1:.69},
  uranus:{gm:5794000,Rk:25362,k0:1.78,k1:.77},neptune:{gm:6836500,Rk:24764,k0:1.27,k1:.65},pluto:{gm:869.6,Rk:1188,k0:-1.7,k1:1.68}};
// харитаи радиуси мадор (воҳиди ҷаҳон)
export function orbWorld(parentId,parentR,aKm){const P=PARENT[parentId],ratio=aKm/P.Rk;return parentR*Math.max(1.45,P.k0+P.k1*Math.log(ratio))}
// a-и моҳҳои аллакай дар data.js (км)
export const AKM={moon:384400,phobos:9376,deimos:23463,io:421700,europa:671100,ganymede:1070400,callisto:1882700,titan:1221900,enceladus:238000,rhea:527100,triton:354800,charon:19600};
export const ECC={moon:.055};
// давр (рӯз)
export const periodDays=(gm,aKm)=>2*Math.PI*Math.sqrt(aKm*aKm*aKm/gm)/86400;
const hashI=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0)};

const TPL={
 reg:'{n} — моҳи хурди {p}, ки ба сайёра наздик давр мезанад.|{n} — {p} sayyorasining unga yaqin aylanuvchi kichik yo\'ldoshi.|{n} — небольшой спутник планеты {p}, обращающийся близко к ней.',
 irrP:'{n} — моҳи дури номунтазами {p}; эҳтимол астероиди дастгиршуда.|{n} — {p} sayyorasining uzoq nomunosib yo\'ldoshi; ehtimol, tutib olingan asteroid.|{n} — далёкий нерегулярный спутник планеты {p}, вероятно, захваченный астероид.',
 irrR:'{n} — моҳи дури номунтазами {p}; баръакси гардиши сайёра давр мезанад.|{n} — {p} sayyorasining uzoq yo\'ldoshi; sayyora aylanishiga teskari yo\'nalishda aylanadi.|{n} — далёкий нерегулярный спутник планеты {p}; обращается против вращения планеты.',
 big:'{n} — яке аз моҳҳои калони {p}.|{n} — {p} sayyorasining yirik yo\'ldoshlaridan biri.|{n} — один из крупных спутников планеты {p}.',
 shep:'{n} — моҳи «чӯпон»-и {p}: гирду атрофи ҳалқаҳоро нигоҳ медорад.|{n} — {p} halqalarini «cho\'ponlik» qiluvchi yo\'ldosh.|{n} — спутник-«пастух» планеты {p}, удерживающий вещество колец.'};
const SPECIAL={
 himalia:'Гималия — калонтарин моҳи номунтазами Муштарӣ; гурӯҳи ҳамном дорад.|Himaliya — Yupiterning eng katta nomunosib yo\'ldoshi; o\'z guruhiga nom bergan.|Гималия — крупнейший нерегулярный спутник Юпитера, давший имя целой группе.',
 amalthea:'Амальтея аз ҳама моҳҳои дохилии Муштарӣ калонтар аст ва шакли дарозрӯя дорад.|Amalteya Yupiterning eng katta ichki yo\'ldoshi, cho\'zinchoq shaklga ega.|Амальтея — крупнейший внутренний спутник Юпитера вытянутой формы.',
 hyperion:'Гиперион шакли ғайриоддӣ ва ҳамвори исфанҷмонанд дорад ва ба тартиби номунтазам чарх мезанад.|Giperion g\'ayrioddiy, g\'ovak shaklga ega va tartibsiz aylanadi.|Гиперион имеет необычную губчатую форму и вращается хаотично.',
 iapetus:'Япет ду нимкураи гуногунранг дорад: яке сиёҳ, дигаре сафед — ба «Инь-Ян» монанд.|Yapet ikki xil yarim sharga ega: biri qora, biri oq.|Япет имеет два разных полушария: одно тёмное, другое светлое.',
 phoebe:'Феба баръакси ҳамаи моҳҳои калон давр мезанад; эҳтимол аз камарбанди Койпер омадааст.|Feba katta yo\'ldoshlarga teskari aylanadi; ehtimol Koyper belbog\'idan kelgan.|Феба обращается в обратную сторону; возможно, пришла из пояса Койпера.',
 mimas:'Мимас бо кратери азими Гершел ба «Ситораи марг» монанд аст.|Mimas ulkan Gershel krateri bilan «O\'lim yulduzi»ga o\'xshaydi.|Мимас с огромным кратером Гершель похож на «Звезду Смерти».',
 miranda:'Миранда бо дараю қуллаҳои шигифт — яке аз ғайриоддитарин моҳҳо.|Miranda ulkan jarliklar va g\'alati relyefi bilan mashhur.|Миранда известна огромными обрывами и причудливым рельефом.',
 nereid:'Нереида яке аз мадорҳои эксцентрикии аз ҳама дароз дорад.|Nereida eng cho\'zilgan orbitalardan biriga ega.|Нереида имеет одну из самых вытянутых орбит среди спутников.',
 pan:'Пан дар холигоҳи Энке ҷойгир аст ва шакли «равиоли» дорад.|Pan Enke tirqishida joylashgan va «ravioli» shaklida.|Пан движется в щели Энке и по форме напоминает равиоли.',
 enceladus:null,
 dione:'Диона — моҳи яхии Зуҳал бо хатҳои равшани яхии кӯҳпора.|Dione — Saturnning muzli yo\'ldoshi, yorqin muz tizmalari bor.|Диона — ледяной спутник Сатурна со светлыми ледяными хребтами.',
 tethys:'Тетис бо кратери Одиссей ва дараи азими Итака шинохта мешавад.|Tefiya Odissey krateri va ulkan Itaka jarligi bilan mashhur.|Тефия известна кратером Одиссей и огромным ущельем Итака.',
 ariel:'Ариэль аз моҳҳои Уран ҷавонтарин сатҳро дорад ва пур аз дараҳост.|Ariel Uran yo\'ldoshlari ichida eng yosh sirtga ega.|Ариэль имеет самую молодую поверхность среди спутников Урана.',
 titania:'Титания — бузургтарин моҳи Уран.|Titaniya — Uranning eng katta yo\'ldoshi.|Титания — крупнейший спутник Урана.',
 oberon:'Оберон дуюмин моҳи калони Уран бо кратерҳои қадимӣ аст.|Oberon Uranning ikkinchi yirik yo\'ldoshi, qadimiy kraterlar bilan qoplangan.|Оберон — второй по величине спутник Урана с древними кратерами.',
 umbriel:'Умбриэль торик ва кратердор аст.|Umbriel qorong\'i va kraterlarga boy.|Умбриэль тёмный и покрытый кратерами.',
 puck:'Пак калонтарин моҳи дохилии Уран аст.|Pak Uranning eng katta ichki yo\'ldoshi.|Пак — крупнейший внутренний спутник Урана.',
 proteus:'Протей — бузургтарин моҳи дохилии Нептун; шакли нобаробар дорад.|Proteyus Neptunning eng katta ichki yo\'ldoshi, shakli notekis.|Протей — крупнейший внутренний спутник Нептуна неправильной формы.',
 nix:'Никта ва Гидра моҳҳои хурди Плутон мебошанд, ки бо ҳам хаотикӣ чарх мезананд.|Nikta va Gidra Plutonning kichik yo\'ldoshlari, tartibsiz aylanadi.|Никта — малый спутник Плутона, вращающийся хаотично.',
 janus:'Янус ва Эпиметей мадорҳои ҳамшабоҳат доранд ва ҳар чанд сол ҷойҳояшонро иваз мекунанд.|Yanus va Epimetey har bir necha yilda o\'rinlarini almashtiradi.|Янус и Эпиметей раз в несколько лет меняются орбитами.',
 epimetheus:'Эпиметей бо Янус ҳар чанд сол ҷойҳояшонро иваз мекунанд.|Epimetey Yanus bilan o\'rin almashtirib turadi.|Эпиметей и Янус периодически «меняются местами».'};
const NAMES_UZ={}; // автоматӣ аз кирилл

const CYR={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'j',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'x',ц:'s',ч:'ch',ш:'sh',щ:'sh',ъ:"'",ы:'i',ь:'',э:'e',ю:'yu',я:'ya'};
export const toUz=s=>s.split('').map((c,i)=>{const l=c.toLowerCase(),t=CYR[l];if(t==null)return c;const r=(l==='е'&&(i===0))?'ye':t;return c===l?r:r.charAt(0).toUpperCase()+r.slice(1)}).join('');

export function genMoons(Rworld){// Rworld: {parentId:R}
  const out=[],parentName=null;
  for(const pid in RAW){const P=PARENT[pid];
    for(const line of RAW[pid].split('\n')){const [id,ru,a,dm,fl='']=line.split('|'),aKm=parseFloat(a)*1000,diam=parseFloat(dm),f={};
      fl.split(' ').filter(Boolean).forEach(t=>{if(t==='r')f.r=1;else if(t[0]==='e')f.e=parseFloat(t.slice(1));else if(t[0]==='i')f.i=parseFloat(t.slice(1));else if(t.startsWith('k='))f.k=t.slice(2)});
      const hs=hashI(id),Rv=Math.max(.06,Math.min(Rworld[pid]*.35,.58*Math.pow(diam/3474,.45))),orb=orbWorld(pid,Rworld[pid],aKm),per=periodDays(P.gm,aKm);
      const irregular=aKm>P.Rk*40&&f.k!=='x',kind=f.k||(irregular?'dark':'rock');
      const shep=['pan','daphnis','atlas','prometheus','pandora'].includes(id);
      const d={id,type:'moon',parent:pid,n:`${ru}|${toUz(ru)}|${ru}`,orb,e:f.e||0,vp:Math.max(1.6,Math.min(160,3.3*Math.sqrt(per))),ph:(hs%628)/100,R:Rv,tidal:!irregular&&diam>8?1:0,retro:f.r?1:0,inc:f.i!=null?(f.i>90?180-f.i:f.i):((hs>>5)%5),look:kind,pot:diam<400,
        d:SPECIAL[id]||(shep?TPL.shep:diam>1000?TPL.big:irregular?(f.r?TPL.irrR:TPL.irrP):TPL.reg),
        f:{diam,dist:aKm/1000,distU:'tkm',per:per}};
      out.push(d)}}
  return out}
