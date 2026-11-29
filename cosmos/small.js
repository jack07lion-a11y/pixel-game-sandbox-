// Ҷисмҳои хурд: сайёраҳои карлик, астероидҳо, кометаҳо, киштиҳо, минтақаҳо. Унсурҳо тақрибианд (AU, °).
import {toUz} from './moons.js';
const N=(ru,uz)=>`${ru}|${uz||toUz(ru)}|${ru}`;
const T={
 ast:'{n} — астероид дар системаи офтобӣ.|{n} — Quyosh tizimidagi asteroid.|{n} — астероид Солнечной системы.',
 dw:'{n} — сайёраи карлик дар канори системаи офтобӣ.|{n} — Quyosh tizimi chekkasidagi mitti sayyora.|{n} — карликовая планета на окраине Солнечной системы.',
 com:'{n} — комета: пораи ях ва ғубор, ки дар наздикии Офтоб дум медорад.|{n} — kometa: Quyosh yaqinida dumli muz va chang bo\'lagi.|{n} — комета: ледяное тело, у Солнца обзаводящееся хвостом.',
 neo:'{n} — астероиди наздики Замин.|{n} — Yerga yaqin asteroid.|{n} — околоземный астероид.'};
// a,e,i,Om,w, R(ҷаҳон), diam km, look, pot, desc
const D=(id,ru,a,e,i,Om,w,R,diam,look,extra={})=>({id,type:extra.type||'dwarf',n:N(ru,extra.uz),a,e,inc:i,Om,w,R,look,pot:extra.pot,bilobe:extra.bilobe,spin:extra.spin||30,tilt:extra.tilt||10,d:extra.d||T[extra.t||'dw'],f:{diam,...(extra.f||{})}});
export const DWARFS=[
 D('eris','Эрида',67.8,.44,44,36,151,1.0,2326,'ice',{uz:'Erida',d:'Эрида — аз Плутон каме хурдтар, вале сангинтар; кашфи он Плутонро аз сайёраҳо ронд.|Erida — Plutondan biroz kichik, lekin og\'irroq; uning kashfi Plutonning sayyoralik maqomini bahsga solgan.|Эрида чуть меньше Плутона, но массивнее; её открытие привело к пересмотру статуса Плутона.'}),
 D('haumea','Хаумеа',43.1,.195,28.2,122,240,1.0,1560,'ice',{pot:[1.7,1,.75],uz:'Haumea',d:'Хаумеа дар як соат ба худ мегардад ва аз ин сабаб шакли тухм дорад.|Haumea o\'z o\'qi atrofida bir necha soatda aylanadi, shuning uchun tuxumsimon.|Хаумеа вращается за несколько часов и потому имеет яйцевидную форму.'}),
 D('makemake','Макемаке',45.4,.16,29,79,297,.9,1430,'red',{uz:'Makemake',d:'Макемаке — яке аз дурахшонтарин ҷисмҳои камарбанди Койпер.|Makemake — Koyper belbog\'idagi yorqin jismlardan biri.|Макемаке — один из ярчайших объектов пояса Койпера.'}),
 D('gonggong','Гонггонг',67.5,.5,30.6,336,207,.85,1230,'red',{uz:'Gonggong'}),
 D('quaoar','Кваоар',43.7,.04,8,189,148,.85,1110,'red',{uz:'Kvaoar',d:'Кваоар ҳалқае дорад, ки аз масофаи нигоҳбонӣ дур аст.|Kvaoar halqaga ega, u kutilgandan ancha uzoqda joylashgan.|У Кваоара есть кольцо, расположенное необычно далеко от тела.'}),
 D('sedna','Седна',506,.85,11.9,144,311,.8,1000,'red',{uz:'Sedna',d:'Седна дар мадори хеле дароз давр мезанад: як давр тақрибан 11 000 сол аст.|Sedna juda cho\'zinchoq orbitada aylanadi: bir davr taxminan 11 000 yil.|Седна движется по очень вытянутой орбите: один оборот занимает около 11 000 лет.'}),
 D('orcus','Оркус',39.4,.22,20.6,268,73,.8,910,'ice',{uz:'Orkus',d:'Оркус «ҷуфти Плутон» аст — мадораш ба Плутон монанд.|Orkus «Pluton egizagi» — orbitasi Plutonga o\'xshash.|Оркус называют «анти-Плутоном»: его орбита зеркальна орбите Плутона.'}),
 D('salacia','Салация',42,.1,23.9,280,312,.7,850,'dark',{uz:'Salatsiya'}),
 D('varuna','Варуна',42.9,.05,17,97,273,.6,670,'red',{pot:[1.4,1,.8],uz:'Varuna'}),
 D('ixion','Иксион',39.5,.24,19.6,71,300,.6,650,'red',{uz:'Iksion'})
];
export const DW_MOONS=[
 {id:'dysnomia',parent:'eris',orb:37273,vp:9,ru:'Дисномия',diam:700,R:.3,look:'dark'},
 {id:'hiiaka',parent:'haumea',orb:49880,vp:8,ru:'Хииака',diam:320,R:.25,look:'ice'},
 {id:'namaka',parent:'haumea',orb:25657,vp:5,ru:'Намака',diam:170,R:.2,look:'ice'},
 {id:'mk2',parent:'makemake',orb:21000,vp:11,ru:'S/2015 (MK2)',diam:175,R:.17,look:'dark'},
 {id:'vanth',parent:'orcus',orb:9000,vp:6,ru:'Ванф',diam:442,R:.3,look:'dark'},
 {id:'weywot',parent:'quaoar',orb:13300,vp:7,ru:'Вейвот',diam:170,R:.17,look:'dark'},
 {id:'dimorphos',parent:'didymos',orb:1.19,vp:3,ru:'Диморф',diam:.16,R:.08,look:'rock'},
 {id:'dactyl',parent:'ida',orb:90,vp:4,ru:'Дактил',diam:1.4,R:.07,look:'rock'}
].map(m=>({id:m.id,type:'moon',parent:m.parent,n:N(m.ru),orb:m.orb,vp:m.vp,ph:m.orb*3,R:m.R,tidal:1,look:m.look,pot:true,d:'{n} — моҳи {p}.|{n} — {p} yo\'ldoshi.|{n} — спутник объекта {p}.',f:{diam:m.diam}}));
const A=(id,ru,a,e,i,Om,w,R,diam,look,extra={})=>D(id,ru,a,e,i,Om,w,R,diam,look,{type:'asteroid',t:extra.neo?'neo':'ast',...extra});
export const ASTEROIDS=[
 A('vesta','Веста',2.36,.09,7.1,104,151,1.0,525,'tan',{uz:'Vesta',d:'Веста — дуюмин асосии калони камарбанд бо кратери азими Реясилвия.|Vesta — belbog\'ning ikkinchi yirik jismi, ulkan Reyasilviya krateri bor.|Веста — одно из крупнейших тел пояса, с гигантским кратером Реясильвия.'}),
 A('pallas','Паллада',2.77,.23,34.9,173,310,.95,512,'dark',{uz:'Pallada'}),
 A('hygiea','Гигея',3.14,.11,3.8,283,313,.85,434,'dark',{uz:'Giseya'}),
 A('interamnia','Интерамния',3.06,.15,17.3,280,95,.75,330,'dark',{uz:'Interamniya'}),
 A('juno','Юнона',2.67,.26,13,170,248,.75,234,'tan',{pot:[1.2,1,.9],uz:'Yunona'}),
 A('psyche','Психея',2.92,.134,3.1,150,228,.8,226,'rock',{pot:[1.2,1,.85],uz:'Psixeya',d:'Психея эҳтимол аз металли оҳану никел иборат аст.|Psixeya, ehtimol, temir-nikel metalidan iborat.|Психея, вероятно, состоит из железа и никеля.'}),
 A('eugenia','Евгения',2.72,.08,6.6,148,87,.6,200,'dark',{uz:'Yevgeniya'}),
 A('lutetia','Лютеция',2.44,.16,3.1,80,250,.55,100,'rock',{uz:'Lyuteciya'}),
 A('mathilde','Матильда',2.65,.27,6.7,180,158,.55,52,'dark',{uz:'Matilda'}),
 A('kleopatra','Клеопатра',2.79,.25,13.1,215,180,.55,217,'rock',{pot:[2.3,.8,.7],uz:'Kleopatra',d:'Клеопатра шакли устухони саг дорад.|Kleopatra it suyagi shaklida.|Клеопатра по форме напоминает собачью кость.'}),
 A('eros','Эрос',1.46,.22,10.8,304,178,.5,17,'tan',{pot:[2.2,.75,.7],neo:1,uz:'Eros',d:'Эрос — аввалин астероиде, ки киштӣ (NEAR Shoemaker) бар он нишаст.|Eros — kosmik kema (NEAR Shoemaker) qo\'ngan birinchi asteroid.|Эрос — первый астероид, на который сел космический аппарат (NEAR Shoemaker).'}),
 A('ida','Ида',2.86,.04,1.1,324,109,.4,31,'rock',{pot:[1.7,.8,.7],uz:'Ida',d:'Ида аввалин астероиде аст, ки моҳи ҳамроҳ (Дактил) дорад.|Ida yo\'ldoshi (Daktil) bor birinchi asteroid.|У Иды впервые обнаружили спутник — Дактиль.'}),
 A('gaspra','Гаспра',2.21,.17,4.1,253,129,.3,12,'tan',{pot:[1.5,.9,.75],uz:'Gaspra'}),
 A('steins','Штейнс',2.36,.13,9.9,56,251,.25,5,'rock',{uz:'Shteyns'}),
 A('itokawa','Итокава',1.32,.28,1.6,69,162,.2,.33,'tan',{pot:[1.9,.9,.7],neo:1,uz:'Itokava',d:'Итокава — аввалин астероиде, ки аз он намуна ба Замин оварда шуд (Hayabusa).|Itokava — namunasi Yerga keltirilgan birinchi asteroid (Hayabusa).|Итокава — первый астероид, образцы которого доставлены на Землю (Hayabusa).'}),
 A('ryugu','Рюгу',1.19,.19,5.9,251,211,.22,.9,'dark',{pot:[1,1,.88],neo:1,uz:'Ryugu'}),
 A('bennu','Бенну',1.126,.204,6,2,66,.2,.49,'dark',{pot:[1,1,.9],neo:1,uz:'Bennu',d:'Бенну шакли чархи тоб дорад; намунааш (OSIRIS-REx) ба Замин расид.|Bennu aylanuvchi cho\'qqi shaklida; namunasi (OSIRIS-REx) Yerga yetkazilgan.|Бенну имеет форму волчка; его образцы (OSIRIS-REx) доставлены на Землю.'}),
 A('apophis','Апофис',.922,.191,3.3,204,126,.2,.34,'rock',{pot:[1.3,1,.8],neo:1,uz:'Apofis',d:'Апофис 13 апрели 2029 аз Замин ба масофаи ~32 000 км мегузарад.|Apofis 2029-yil 13-aprelda Yerdan ~32 000 km masofadan o\'tadi.|13 апреля 2029 года Апофис пролетит около Земли на расстоянии ~32 000 км.'}),
 A('didymos','Дидим',1.64,.384,3.4,73,319,.25,.78,'rock',{neo:1,uz:'Didim',d:'Дидим — ҳадафи миссияи DART (2022): киштӣ ба моҳи Диморф бархӯрд ва мадорашро тағйир дод.|Didim — DART missiyasining (2022) nishoni: kema Dimorfga urilib, orbitasini o\'zgartirdi.|Дидим — цель миссии DART (2022): аппарат врезался в спутник Диморф и изменил его орбиту.'}),
 A('phaethon','Фаэтон',1.27,.89,22.3,265,322,.22,5.8,'dark',{neo:1,uz:'Faeton',d:'Фаэтон манбаи боронҳои шиҳобии Геминид аст.|Faeton Geminid meteor yomg\'irlarining manbai.|Фаэтон — источник метеорного потока Геминиды.'}),
 A('toutatis','Тутатис',2.53,.63,.45,125,278,.25,4.6,'rock',{pot:[1.8,.9,.8],neo:1,uz:'Tutatis'}),
 A('icarus','Икар',1.08,.83,22,88,31,.2,1.4,'rock',{neo:1,uz:'Ikar'}),
 A('chiron','Хирон',13.7,.38,6.9,209,339,.6,200,'dark',{uz:'Xiron',d:'Хирон — кентавр: ҳам астероид, ҳам комета; байни Зуҳал ва Уран давр мезанад.|Xiron — kentavr: ham asteroid, ham kometa; Saturn va Uran orasida aylanadi.|Хирон — кентавр: и астероид, и комета; движется между Сатурном и Ураном.'}),
 A('pholus','Фол',20.4,.57,24.7,119,354,.55,185,'red',{uz:'Fol'}),
 A('arrokoth','Аррокот',44.2,.04,2.5,159,174,.45,35,'red',{bilobe:true,uz:'Arrokot',d:'Аррокот — ҷисми дугона аз камарбанди Койпер, ки «Нью Хорайзонс» дар соли 2019 аз наздик акс гирифт.|Arrokot — Koyper belbog\'idagi ikkita bo\'lakdan iborat jism, «Nyu Xorayzons» 2019-yilda suratga olgan.|Аррокот — двулопастной объект пояса Койпера, снятый «Новыми горизонтами» в 2019 году.'})
];
const C=(id,ru,a,e,i,Om,w,uz,desc)=>({id,type:'comet',n:N(ru,uz),a,e,inc:i,Om,w,R:.28,look:'dark',pot:true,spin:20,tilt:10,d:desc||T.com,f:{}});
export const COMETS=[
 C('halley','Галлей',17.83,.967,162.3,59.4,112.2,'Galley','Комета Галлей ҳар ~76 сол ба Офтоб бармегардад; охирин бор дар соли 1986 буд, дафъаи оянда соли 2061.|Galley kometasi har ~76 yilda Quyoshga qaytadi; oxirgi marta 1986-yilda, keyingisi 2061-yilda.|Комета Галлея возвращается к Солнцу каждые ~76 лет; последний раз в 1986 году, следующий — в 2061-м.'),
 C('halebopp','Хейл–Бопп',186,.995,89.4,282,130.6,'Xeyl–Bopp','Хейл–Бопп соли 1997 бо чашми оддӣ даҳҳо моҳ намоён буд.|Xeyl–Bopp 1997-yilda oddiy ko\'z bilan o\'n oylab ko\'rindi.|Хейла–Боппа в 1997 году была видна невооружённым глазом много месяцев.'),
 C('encke','Энке',2.21,.848,11.8,334,187,'Enke','Энке — давраи кӯтоҳтарин (3,3 сол) аз кометаҳои машҳур дорад.|Enke — mashhur kometalar orasida eng qisqa davrga (3,3 yil) ega.|У кометы Энке самый короткий период (3,3 года) среди известных комет.'),
 C('tempel1','Темпел 1',3.12,.51,10.5,68,179,'Tempel 1'),
 C('tempel2','Темпел 2',3.07,.54,12,120,195,'Tempel 2'),
 C('tempeltuttle','Темпел–Таттл',10.34,.906,162.5,235,172.5,'Tempel–Tuttl','Темпел–Таттл манбаи боронҳои шиҳобии Леонид аст.|Tempel–Tuttl Leonid meteor yomg\'irlarining manbai.|Темпеля–Туттля — источник метеорного потока Леониды.'),
 C('swifttuttle','Свифт–Таттл',26.1,.96,113.5,139,153,'Svift–Tuttl','Свифт–Таттл манбаи Персеидҳо ва аз ҳама калонтарин ҷисми ба Замин хатарнок аст (~26 км).|Svift–Tuttl Perseidlar manbai va ~26 km kattalikda Yer uchun xavfli eng yirik jism.|Свифта–Туттля — источник Персеид, около 26 км в поперечнике.'),
 C('hyakutake','Хякутакэ',1700,.9998,124.9,188,130.2,'Xyakutake'),
 C('67p','Чурюмов–Герасименко (67P)',3.46,.64,7,50.2,12.8,'Churyumov–Gerasimenko (67P)','67P-ро киштии «Розетта» тадқиқ кард ва «Филе» бар он нишаст (2014).|67P ni «Rozetta» kemasi o\'rgandi, «Fila» unga qo\'ngan (2014).|67P исследовал аппарат «Розетта»; зонд «Филы» совершил на ней посадку (2014).'),
 C('wild2','Вильд 2',3.45,.54,3.2,136,41.7,'Vild 2','Аз Вильд 2 киштии «Стардаст» ғубор ба Замин овард.|Vild 2 dan «Stardast» kemasi chang namunalarini Yerga olib keldi.|У кометы Вильда 2 аппарат «Стардаст» собрал пыль и доставил на Землю.'),
 C('borrelly','Борелли',3.62,.62,30.3,75,353,'Borelli'),
 C('hartley2','Хартли 2',3.47,.69,13.6,219,181,'Xartli 2'),
 C('gz','Джакобини–Циннер',3.52,.71,32,195,172.5,'Jakobini–Tsinner','Джакобини–Циннер манбаи боронҳои шиҳобии Драконид аст.|Jakobini–Tsinner Drakonid meteor yomg\'irlarining manbai.|Джакобини—Циннера — источник метеорного потока Дракониды.'),
 C('holmes','Холмс (17P)',3.62,.43,19.1,326,24,'Xolms (17P)','Соли 2007 комета Холмс ногаҳон дурахшиш кард ва аз Офтоб калонтар намуд.|2007-yilda Xolms kometasi to\'satdan porlab, Quyoshdan ham kattaroq bo\'lib ko\'rindi.|В 2007 году комета Холмса внезапно вспыхнула и стала больше Солнца.'),
 C('lovejoy','Лавджой',156.8,.9998,134,135,53,'Lavdjoy','Лавджой (2011) аз сатҳи Офтоб гузашта, наҷот ёфт.|Lavdjoy (2011) Quyosh toji orqali o\'tib, omon qoldi.|Комета Лавджоя (2011) пролетела сквозь корону Солнца и уцелела.'),
 C('neowise','NEOWISE',270,.9992,128.9,61,37,'NEOWISE','NEOWISE дар тобистони 2020 бо чашми оддӣ намоён буд.|NEOWISE 2020-yil yozida oddiy ko\'z bilan ko\'rindi.|NEOWISE летом 2020 года была видна невооружённым глазом.'),
 C('ikeyaseki','Икэя–Сэки',92,.9999,142,347,69,'Ikeya–Seki'),
 C('ponsbrooks','Понс–Брукс (12P)',17.2,.955,74.2,255.9,199,'Pons–Bruks (12P)'),
 C('sw1','Швассман–Вахман 1',6,.045,9.4,312,49,'Shvassman–Vaxman 1'),
 C('machholz1','Махольц 1',3,.96,59.9,94.3,149,'Maxolts 1'),
 C('grigg','Григг–Скьеллеруп',2.96,.66,21,213,1,'Grigg–Skyellerup'),
 C('tuttle8p','Таттл (8P)',5.7,.82,54.9,270,207,'Tuttl (8P)'),
 C('brorsen','Брорсен–Меткалф',17,.97,19.3,311,129,'Brorsen–Metkalf'),
 C('crommelin','Кроммелин',9.2,.92,29,250,196,'Krommelin'),
 C('olbers','Ольберс',16.9,.93,44.6,85,65,'Olbers'),
 C('devico','де Вико',17.5,.96,85.4,79,12,'de Viko'),
 C('wirtanen','Виртанен (46P)',3.09,.66,11.7,82,356,'Virtanen (46P)'),
 C('kopff','Копф (22P)',3.46,.57,4.7,120.8,162.8,'Kopf (22P)'),
 C('tgk','Таттл–Джакобини–Кресак',3.1,.66,9.2,141,63,'Tuttl–Jakobini–Kresak'),
 C('hmp','Хонда–Мркос–Паёдушакова',3.03,.82,4.3,233,326,'Xonda–Mrkos–Payodushakova'),
 C('faye','Фай (4P)',3.8,.57,9.1,199,205,'Fay (4P)'),
 C('darrest','д\'Арре (6P)',3.5,.61,19.5,138,178,'d\'Arre (6P)'),
 C('ponswinnecke','Понс–Виннеке',3.43,.64,22.3,93,172,'Pons–Vinneke'),
 C('neujmin1','Нейзмин 1',13.7,.78,15,347,347,'Neyjmin 1')
];
// Киштиҳо: r (AU), lon, lat (дараҷа); ё мадор
const P=(id,ru,desc,extra)=>({id,type:'probe',n:N(ru,extra.uz),R:.003,d:desc,f:{},...extra});
export const PROBES=[
 P('voyager1','Вояджер 1','Вояджер 1 (1977) — дуртарин ҷисми сохтаи инсон; соли 2012 ба фазои байнитораӣ баромад.|Voyager 1 (1977) — insonning eng uzoq jismi; 2012-yilda yulduzlararo fazoga chiqdi.|«Вояджер-1» (1977) — самый далёкий рукотворный объект; в 2012 году вышел в межзвёздное пространство.',{r:170,lon:255,lat:35,uz:'Voyajer 1'}),
 P('voyager2','Вояджер 2','Вояджер 2 ягона киштиест, ки ҳар чор сайёраи калонро (Муштарӣ, Зуҳал, Уран, Нептун) дидааст.|Voyager 2 to\'rt gigant sayyorani ham ziyorat qilgan yagona kema.|«Вояджер-2» — единственный аппарат, посетивший все четыре планеты-гиганта.',{r:143,lon:290,lat:-33,uz:'Voyajer 2'}),
 P('pioneer10','Пионер 10','Пионер 10 — аввалин киштие, ки аз камарбанди астероидҳо гузашт ва ба Муштарӣ расид.|Pioner 10 — asteroid belbog\'idan o\'tgan va Yupiterga yetgan birinchi kema.|«Пионер-10» — первый аппарат, прошедший пояс астероидов и достигший Юпитера.',{r:137,lon:71,lat:-3,uz:'Pioner 10'}),
 P('pioneer11','Пионер 11','Пионер 11 аввалин киштие аст, ки ба Зуҳал расид (1979).|Pioner 11 Saturnga yetgan birinchi kema (1979).|«Пионер-11» — первый аппарат, пролетевший у Сатурна (1979).',{r:113,lon:290,lat:17,uz:'Pioner 11'}),
 P('newhorizons','Нью Хорайзонс','«Нью Хорайзонс» соли 2015 Плутонро аз наздик акс гирифт ва акнун ба Койпер меравад.|«Nyu Xorayzons» 2015-yilda Plutonni suratga oldi, hozir Koyper belbog\'iga ketmoqda.|«Новые горизонты» в 2015 году сфотографировали Плутон и летят вглубь пояса Койпера.',{r:66,lon:285,lat:1,uz:'Nyu Xorayzons'}),
 P('juno_probe','Юнона','Юнона ҳоло дар мадори қутбии Муштарӣ аст.|Yunona hozir Yupiter qutbiy orbitasida.|«Юнона» работает на полярной орбите вокруг Юпитера.',{parent:'jupiter',orb:130,vp:6,ph:1,inc:88,uz:'Yunona'}),
 P('parker','Паркер','Паркер аз ҳама ба Офтоб наздиктарин киштӣ аст (~6,1 млн км аз сатҳ).|Parker Quyoshga eng yaqin kelgan kema (~6,1 mln km).|«Паркер» — самый близкий к Солнцу аппарат (~6,1 млн км от поверхности).',{a:.388,e:.88,inc:3.4,Om:0,w:0,ph:0,uz:'Parker'}),
 P('jwst','Веббо','Телескопи Веббо дар нуқтаи L2 қарор дорад — 1,5 млн км аз Замин.|Vebb teskopi L2 nuqtada, Yerdan 1,5 mln km narida joylashgan.|Телескоп «Джеймс Уэбб» находится в точке L2, в 1,5 млн км от Земли.',{l2:1,uz:'Vebb'})
];
// Минтақаҳо
export const REGIONS=[
 {id:'mainbelt',type:'region',n:'Камарбанди асосии астероидҳо|Asosiy asteroidlar belbog\'i|Главный пояс астероидов',d:'Миллионҳо санги байни Миррих ва Муштарӣ; ҷисми бузургаш — Церера.|Mars va Yupiter orasida millionlab tosh; eng kattasi — Seres.|Миллионы камней между Марсом и Юпитером; крупнейший — Церера.',pos:[449000,0,0],dist:1500000,f:{}},
 {id:'trojans',type:'region',n:'Троянҳои Муштарӣ|Yupiter troyanlari|Троянцы Юпитера',d:'Ду гурӯҳи астероидҳо дар мадори Муштарӣ: 60° пеш ва 60° қафо аз сайёра (нуқтаҳои Лагранж L4 ва L5).|Yupiter orbitasida ikki guruh asteroid: sayyoradan 60° oldinda va 60° orqada (Lagranj nuqtalari L4 va L5).|Две группы астероидов на орбите Юпитера: на 60° впереди и позади планеты (точки Лагранжа L4 и L5).',dyn:'troj',dist:2500000,f:{}},
 {id:'kuiper',type:'region',n:'Камарбанди Койпер|Koyper belbog\'i|Пояс Койпера',d:'Минтақаи яхин берун аз Нептун (30–50 AU): Плутон, Хаумеа, Макемаке ва садҳо ҳазор ҷисми дигар.|Neptundan tashqaridagi muzli hudud (30–50 AU): Pluton, Haumea, Makemake va yuz minglab boshqa jismlar.|Ледяная область за Нептуном (30–50 а.е.): Плутон, Хаумеа, Макемаке и сотни тысяч других тел.',pos:[5990000,0,0],dist:14000000,f:{}},
 {id:'heliopause',type:'region',n:'Гелиопауза|Geliopauza|Гелиопауза',d:'Сарҳади «ҳубоби» бодҳои офтобӣ (~120 AU): дар он ҷо фазои байнитораӣ оғоз мешавад.|Quyosh shamoli «pufagi» chegarasi (~120 AU): yulduzlararo fazo shu yerdan boshlanadi.|Граница «пузыря» солнечного ветра (~120 а.е.): за ней начинается межзвёздное пространство.',pos:[0,0,17950000],dist:30000000,f:{}},
 {id:'oort',type:'region',n:'Абри Оорт|Oort buluti|Облако Оорта',d:'Қабати азими яхҳо дар канори системаи офтобӣ (2 000–100 000 AU) — манбаи кометаҳои дарозмуддат. (Дар бозӣ хеле фишурда шудааст.)|Quyosh tizimi chekkasidagi muz jismlarining ulkan qobig\'i (2 000–100 000 AU) — uzoq davrli kometalar manbai. (O\'yinda juda siqilgan.)|Огромная оболочка ледяных тел на краю Солнечной системы (2 000–100 000 а.е.) — источник долгопериодических комет. (В игре сильно сжато.)',pos:[0,3.0e9,0],dist:1.3e10,f:{}}
];
