// Se zabon: тоҷикӣ (асосӣ) · o'zbekcha (лотин) · русский
export const LANG_LIST=[['tg','ТҶ'],['uz','UZ'],['ru','RU']];
const IDX={tg:0,uz:1,ru:2};
let cur='tg';try{const s=localStorage.getItem('cosmosLang');if(s&&IDX[s]!=null)cur=s}catch(e){}
export const getLang=()=>cur;
export function setLang(l){if(IDX[l]==null)return;cur=l;try{localStorage.setItem('cosmosLang',l)}catch(e){}document.documentElement.lang=l}
// "тоҷикӣ|o'zbekcha|русский" -> матни забони ҷорӣ
import {toUz} from './moons.js';
// номҳои тоҷикӣ -> русӣ/ўзбекӣ (барои номи кашфкунандагон)
const TJ={'ӣ':'и','Ӣ':'И','ӯ':'у','Ӯ':'У','ҷ':'дж','Ҷ':'Дж','ҳ':'х','Ҳ':'Х','қ':'к','Қ':'К','ғ':'г','Ғ':'Г'};
export const tj2ru=s=>s.replace(/ ва /g,' & ').replace(/[ӣӢӯӮҷҶҳҲқҚғҒ]/g,c=>TJ[c]);
export const personL=s=>{const r=tj2ru(s);return cur==='tg'?s.replace(/ ва /g,' ва '):cur==='ru'?r:toUz(r)};
export const L=s=>{const p=s.split('|');return p[IDX[cur]]||p[0]};
export const UI={
  title:'ЯК РӮЗ ДАР КОИНОТ|KOINOTDA BIR KUN|ОДИН ДЕНЬ ВО ВСЕЛЕННОЙ',
  sub:'Сайри бузург|Buyuk sayohat|Большое путешествие',
  menu:'Рӯйхат|Ro\'yxat|Список',
  all:'Ҳама|Hammasi|Всё',
  fly:'Киштӣ|Kema|Корабль',
  look:'Мушоҳида|Kuzatuv|Обзор',
  go:'Парвоз ба ин ҷо|Shu yerga uchish|Лететь сюда',
  close:'Пӯшидан|Yopish|Закрыть',
  time:'Вақт|Vaqt|Время',
  pause:'Таваққуф|To\'xtatish|Пауза',
  speed:'Суръат|Tezlik|Скорость',
  hint:'Кашед — давр занед · чархак — наздик/дур · ба ном зер кунед|Suring — aylantiring · g\'ildirak — yaqin/uzoq · nomga bosing|Тяните — вращать · колесо — приблизить · нажмите на название',
  hintFly:'W/S — газ · A/D — гардиш · Кашед — самт · G — баромадан · V — телепорт|W/S — gaz · A/D — burilish · Suring — yo\'nalish · G — chiqish · V — teleport|W/S — тяга · A/D — поворот · Тяните — курс · G — выйти · V — телепорт',
  scaleNote:'Андоза ва масофаҳо барои намоиш фишурда шудаанд.|O\'lcham va masofalar ko\'rsatish uchun siqilgan.|Размеры и расстояния сжаты для наглядности.',
  hero:'Ҷасурбек|Jasurbek|Жасурбек',
  system:'Системаи офтобӣ|Quyosh tizimi|Солнечная система',
  grpSun:'Ситора|Yulduz|Звезда',
  grpPlanets:'Сайёраҳо ва моҳҳо|Sayyoralar va yo\'ldoshlar|Планеты и спутники',
  grpSmall:'Ҷисмҳои хурд|Kichik jismlar|Малые тела',
  // намуд
  tStar:'Ситора|Yulduz|Звезда',tPlanet:'Сайёра|Sayyora|Планета',tDwarf:'Сайёраи карлик|Mitti sayyora|Карликовая планета',
  tMoon:'Моҳ (ҳамроҳ)|Yo\'ldosh|Спутник',tBelt:'Камарбанд|Belbog\'|Пояс',tComet:'Комета|Kometa|Комета',
  // далелҳо
  fDiam:'Диаметр|Diametr|Диаметр',fDist:'Масофа аз Офтоб|Quyoshdan masofa|Расстояние от Солнца',fDistP:'Масофа аз сайёра|Sayyoradan masofa|Расстояние от планеты',
  fDay:'Давомоти рӯз|Kun uzunligi|Длина суток',fYear:'Давомоти сол|Yil uzunligi|Длина года',fPer:'Давр дар атрофи сайёра|Sayyora atrofida aylanish|Период обращения',
  fGrav:'Ҷозиба|Tortishish|Гравитация',fTemp:'Ҳарорат|Harorat|Температура',fMoons:'Моҳҳо|Yo\'ldoshlar|Спутники',fTilt:'Моилии меҳвар|O\'q og\'ishi|Наклон оси',
  // воҳидҳо
  uKm:'км|km|км',uBkm:'млрд км|mlrd km|млрд км',uMkm:'млн км|mln km|млн км',uTkm:'ҳазор км|ming km|тыс. км',uH:'соат|soat|ч',uD:'рӯз|kun|сут.',uY:'сол|yil|лет',uG:'м/с²|m/s²|м/с²',uDeg:'°',
  retro:'(баръакс)|(teskari)|(обратно)',
  grpDwarf:'Сайёраҳои карлик|Mitti sayyoralar|Карликовые планеты',grpAst:'Астероидҳо|Asteroidlar|Астероиды',grpComets:'Кометаҳо|Kometalar|Кометы',grpProbes:'Киштиҳо|Kosmik kemalar|Аппараты',grpRegions:'Минтақаҳои калон|Yirik hududlar|Большие области',
  moonsW:'Моҳҳо|Yo\'ldoshlar|Спутники',tAst:'Астероид|Asteroid|Астероид',tProbe:'Киштии кайҳонӣ|Kosmik kema|Космический аппарат',tRegion:'Минтақа|Hudud|Область',fEcc:'Эксцентриситет|Ekssentrisitet|Эксцентриситет',
  fMass:'Масса|Massa|Масса',fDens:'Зичӣ|Zichlik|Плотность',fAtm:'Атмосфера|Atmosfera|Атмосфера',fDisc:'Кашф|Kashf etilgan|Открытие',fMission:'Миссия|Missiya|Миссия',fTempR:'Ҳарорат (диапазон)|Harorat (oraliq)|Температура (диапазон)',
  uKg:'кг|kg|кг',uDens:'г/см³|g/sm³|г/см³',tHypo:'Объекти фарзиявӣ|Faraziy jism|Гипотетический объект',tInter:'Байниситоравӣ|Yulduzlararo|Межзвёздный',grpInter:'Байниситоравӣ|Yulduzlararo jismlar|Межзвёздные объекты',grpHypo:'Фарзиявӣ ва таърихӣ|Faraziy va tarixiy|Гипотетические и исторические',
  tNeb:'Туманнок|Tumanlik|Туманность',tCluster:'Хуша|Yulduz to\'dasi|Скопление',tGalaxy:'Галактика|Galaktika|Галактика',tBH:'Сӯрохии сиёҳ|Qora tuynuk|Чёрная дыра',tPulsar:'Пулсар|Pulsar|Пульсар',tQuasar:'Квазар|Kvazar|Квазар',tExo:'Экзосайёра|Ekzosayyora|Экзопланета',
  grpStars:'Ситораҳо|Yulduzlar|Звёзды',grpNeb:'Туманнокҳо|Tumanliklar|Туманности',grpCl:'Хушаҳои ситора|Yulduz to\'dalari|Звёздные скопления',grpBH:'Сӯрохиҳои сиёҳ, пулсарҳо, квазарҳо|Qora tuynuklar, pulsarlar, kvazarlar|Чёрные дыры, пульсары, квазары',grpGal:'Галактикаҳо|Galaktikalar|Галактики',grpMW:'Роҳи Шир|Somon Yo\'li|Млечный Путь',grpStruct:'Сохторҳои азими Коинот|Koinotning yirik tuzilmalari|Крупные структуры Вселенной',
  exoW:'Экзосайёраҳо|Ekzosayyoralar|Экзопланеты',fDistLy:'Масофа аз Офтоб|Quyoshdan masofa|Расстояние от Солнца',fSpec:'Спектр|Spektr|Спектр',fLum:'Равшанӣ|Yorqinlik|Светимость',fRs:'Радиус|Radius|Радиус',fMs:'Масса|Massa|Масса',fSizeLy:'Андоза|O\'lcham|Размер',fRe:'Радиус (Замин=1)|Radius (Yer=1)|Радиус (Земля=1)',fOrbAu:'Масофа аз ситора|Yulduzdan masofa|Расстояние от звезды',
  uLy:'сол-рӯшноӣ|yorug\'lik yili|св. лет',uMLy:'млн сол-рӯшноӣ|mln yorug\'lik yili|млн св. лет',uBLy:'млрд сол-рӯшноӣ|mlrd yorug\'lik yili|млрд св. лет',uAu:'а.в.|AU|а.е.',uLs:'L☉|L☉|L☉',uRs:'R☉|R☉|R☉',uMs:'M☉|M☉|M☉',
  tm0:'воқеӣ|real vaqt|реальное',tm1:'1 дақ/с|1 daq/s|1 мин/с',tm2:'1 соат/с|1 soat/s|1 ч/с',tm3:'1 рӯз/с|1 kun/s|1 сут/с',tm4:'1 ҳафта/с|1 hafta/s|1 нед/с',tm5:'1 моҳ/с|1 oy/s|1 мес/с',tm6:'1 сол/с|1 yil/s|1 год/с',tmP:'таваққуф|to\'xtatilgan|пауза',
  bWarp:'Телепорт|Teleport|Телепорт',
  fLoc:'Ҷойгоҳ|Joylashuvi|Расположение',locSolar:'Системаи офтобӣ · Бозуи Орион · галактикаи Роҳи Шир|Quyosh tizimi · Orion yelkani · Somon yo\'li galaktikasi|Солнечная система · рукав Ориона · галактика Млечный Путь',
  unk:'—|—|—'
};
export const U=k=>L(UI[k]);
export const fmt=(n,d=0)=>{const s=n.toFixed(d),[a,b]=s.split('.');const g=a.replace(/\B(?=(\d{3})+(?!\d))/g,' ');return b?g+(cur==='uz'?',':',')+b:g};
