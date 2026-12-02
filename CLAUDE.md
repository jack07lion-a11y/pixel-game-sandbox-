# Pixel Game — loyiha qoidalari (Claude Code uchun)

- Foydalanuvchi: Билолбек. U bilan HAMISHA ўзбек кирилда гаплаш ва уни «Билолбек» деб чақир. O'yin ichidagi matnlar — lotin o'zbekcha.
- AVVAL `HANDOFF_COSMOS.md` ni o'qi (oxirgi holat, qoidalar, keyingi qadamlar — barcha sessiyalar xulosasi). Keyin `HANDOFF.md` ni: arxitektura, modullar, test va yo'l xaritasi o'sha yerda.
- O'yin — bitta fayl: `index.html` (GitHub Pages shu faylni ochadi). Manba modullari `src/`, patcherlar `src/patchers/`, Playwright testlari `tests/`.
- Har o'zgarishdan keyin: `<script>` ni ajratib `node --check`, Playwright bilan FPS (~60) va page error tekshiruvi.
- `main` ga push qilsang, Pages avtomatik yangilanadi: https://jack07lion-a11y.github.io/pixel-game-sandbox-/
- BIRINCHI VAZIFA: o'yinni Билолбек xohishi bilan tahrirlashni davom ettirish. Avval undan nima o'zgartirishni so'ra; o'zing reja tuzma.
- PWA/APK (Capacitor + GitHub Actions) keyinroq, faqat u so'raganda.

- Har katta o'zgarishdan keyin `HANDOFF_COSMOS.md` ni yangilab, push qil — shunda yangi sessiya shu yerdan davom etadi.
- Artifact (nashr qilish): HAMISHA `ARTIFACT_RECIPE.md` dagi tartib bilan (telefon-ekran, bitta ilova belgisi, MB bo'yicha yuklash progressi, logo+nom, iframe). Boshqa repozitoriylarda ham xuddi shunday. `bash tools/artifact/publish.sh`.
