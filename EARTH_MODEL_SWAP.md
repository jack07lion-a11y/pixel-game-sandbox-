# Ер моделини алмаштириш — қўлланма (Claude Code учун)

> Билолбек катта (30+ МБ) GLB файлни фақат Claude Code чатига ташлай олади. Сессия шу ҳужжатни ўқиб, Ерни алмаштиради. Аввал `HANDOFF_COSMOS.md`, кейин шу файл.

## Ҳозирги ҳолат (нима қандай ишлайди)
- Ер глобуси (космосдан кўриниш): `cosmos/earthglobe.js` → `applyEarthGlobe()`. Шар `SphereGeometry(1,128,64)` + 3 та расм: `cosmos/earth/gday.jpg` (кун), `gnight.jpg` (тун чироқлари), `gcloud.png` (булут, ранг = alpha). Булутлар `o.clouds`. Океан ялтироғи — `water.jpg` маскаси. Матнларни `offset.x=.25` билан суряпмиз (SphereGeometry u=0 → тўл −90°).
- Расмлар: equirectangular, **шимол тепада**, чап чет = тўл −180°. Шу тартибга келтириш шарт.
- Ер юзига яқин (рельеф, юриш, қўниш, дарё, ўсимлик) — алоҳида тизим: `surface.js` + `earthdata.js` (`color.jpg`, `dem.jpg`, `water.jpg`, `rivers.json`…). Глобусга боғлиқ эмас, ЎЗГАРТИРМА.
- Бирлик: 1 воҳид = 1000 км; Ер радиуси `o.R` (6,371). Глобус гео­метрияси бирлик шар (радиус 1), `spinG` уни масштаблайди; қутб = +Y, тўл 0° = +Z (`lon=atan2(x,z)`).
- Олдинги алмаштириш (AirStudios «Earth», CC-BY) шу билан қилинган: `cosmos/earth/CREDITS.txt`.

## Янги GLB билан ишлаш тартиби
1. **Текшир** (GLB'ни ўйинга ЎЗИНИ қўшма — 67 МБ жуда катта, iPhone'да FPS тушади, Artifact файли ≤32 МБ, офлайн кеш оғир):
   ```
   node -e "const b=require('fs').readFileSync(P);const l=b.readUInt32LE(12);const j=JSON.parse(b.slice(20,20+l));console.log(JSON.stringify({nodes:j.nodes,meshes:j.meshes,materials:j.materials,images:j.images,ext:j.extensionsUsed,bv:j.bufferViews.map(v=>v.byteLength)}))"
   ```
   Қара: нечта mesh, неча учбурчак, қайси расмлар (base color / emissive / normal / roughness / cloud), қандай кенгайтмалар (Draco/meshopt/KTX2 бўлса `npx @gltf-transform/cli` билан очиш керак).
2. **Ҳолат А — геометрия оддий шар** (UV-шар + расмлар): расмларни GLB'дан чиқар (bufferView → файл), шимол тепада бўлгунча фликла (Pillow: `transpose(FLIP_TOP_BOTTOM)`), `color.jpg` билан тўл силжишини топ (кросс-корреляция, `np.roll`) ва керак бўлса roll қил. Ўлчам ≤ 4096×2048 (JPEG q≈90, sRGB), булут — PNG/JPG. `gday/gnight/gcloud`ни алмаштир (ёки янги ном + `earthdata.js urls()` + `sw.js` + Artifact `EF` рўйхати). Қўшимча қатламлар (normal/specular/bump) бўлса — `earthglobe.js` материалига қўш.
3. **Ҳолат Б — геометрия ҳақиқий (рельефли, каттароқ mesh)**: уни ≤8 МБ гача кичрайт (`gltf-transform simplify`/`meshopt`/`resize`), бирлик шарга нормаллаштир (радиус 1, +Y = шимол, тўл 0° = +Z), `applyEarthGlobe` ичида `THREE.GLTFLoader` ЎРНИГА геометрия ва расмларни олдиндан тайёрлаб (GLB'ни dist'га қўшма, ёки кичрайтирилган нусхани `cosmos/models/`га қўй + Artifact'да `*.b64.txt`). Қатламлар: кун, тун чироқлари (фақат қоронғи томонда — `directDiffuse` калити, `earthglobe.js`даги `nk`), булут алоҳида шар (r×1.006), атмосфера — `d.atm` glow.
4. **Мослик текшируви** (шарт): `node tests/cosmos_globe.js <outDir>` — Австралия/Америка/Африка жойида, тун томонида чироқлар, булутлар. Контур (`o.ol`) реалистик Ерда йўқ.
5. **Ер юзига ўтиш**: `DIST=1 node tests/cosmos_dive.js` (300 км дан тушиш) — глобус 1300 км дан пастда яширинади (`F.capEarth`), рангларда сакраш бўлмаслиги керак. Рангларни `color.jpg` га яқин қил (ёки иккаласини ҳам янги расмдан ол — лекин `surface.js` `tCol` = `color.jpg`).
6. **Чекловлар**: 60 FPS (iPhone 12), бофта ≤4096, битта mesh ≤~150 минг учбурчак; ҳеч нарса «пайдо бўлиб қолмасин».
7. **Нашр**: `cd tools && node build.mjs` (аввал `npm ci`), `node --check`, Playwright, commit+push. Artifact (slug `90335e9b-636a-4db8-b30a-196bb2142b67`): `game.html` = `dist/index.html`; янги файллар `earth_<ном>` сифатида; `index.html` (shell) даги `GAME_BYTES`, `EARTH_BYTES` ва `EF` рўйхатини янгила (ҳажмлар байтда).
8. **Кредит**: лицензия/муаллифни `cosmos/earth/CREDITS.txt` га ёз (CC-BY бўлса мажбурий), `HANDOFF_COSMOS.md`ни янгила.

## Билолбек чатга ёзадиган тайёр промпт
> Ер сайёрасини янги моделга алмаштирамиз. Янги Ер модели файлини (GLB, ~67 МБ) мана шу чатга илова қилдим. Аввал `HANDOFF_COSMOS.md` ва `EARTH_MODEL_SWAP.md` ни ўқи ва ўша қўлланма бўйича иш қил: файл ичини текшир (шар ми ёки рельефли), расмларини тўғри йўналишга келтириб (шимол тепада, ўқ ўнгга тўл ошади) ўйиннинг Ер глобусига қўй, қатламларни (кун, тун чироқлари, булут, океан ялтироғи) сақла ва яхшила. Файлнинг ўзини GitHub'га қўшма, ўйинга оғир бўлса кичрайтир. Ер юзига тушиш (рельеф, юриш, қўниш) тизими ўзгармасин. Текшир (скриншот, FPS, xato), Artifact'га юкла ва мен кўриб айтаман. Лицензия/муаллиф бўлса кредитга ёз.
