# Mavqit

Islom.uz uslubidan ilhomlangan, **Butun Dunyo Islom Uyushmasi (Muslim World League)** ma'lumotlariga asoslangan zamonaviy mobil ilova (React Native / Expo, TypeScript).

## Asosiy imkoniyatlar
- **Namoz vaqtlari** — dunyoning istalgan shahri uchun (Aladhan API `method=3`, Hanafiy/Shafi'iy mazhab tanlovi) + oflayn astronomik zaxira (`adhan`).
- **Jonli taymer** — keyingi namozgacha qolgan vaqt (`HH:MM:SS`) va progress chizig'i.
- **GPS va global qidiruv** — avtomatik joylashuv aniqlash hamda O'zbekiston va dunyo shaharlari ro'yxati.
- **Oylik jadval va Hijriy taqvim** — oylar bo'yicha to'liq jadval va muhim islomiy sanalar.
- **Qibla kompasi** — magnetometr datchigi bilan jonli Ka'ba yo'nalishi, masofa va tebranish (haptic) signali.
- **Elektron Tasbeh** — zikrlar tanlovi, 33/99/100/∞ maqsadlar, doira progress va saqlanadigan kunlik hisob.
- **Duolar va Zikrlar** — 5 ta kategoriya, arabcha matn, o'qilishi, o'zbekcha ma'nosi, qidiruv, sevimlilar va takrorlash hisoblagichi.
- **Azon va bildirishnomalar** — Makka/Madina azon ovozlari (onlayn) + oflayn eslatma ovozi, 10/15 daqiqa oldin ogohlantirish.
- **Dizayn** — zumrad yashil + oltin zamonaviy islomiy uslub, **Yorug' / Qorong'u rejim**.

## GitHub Actions orqali tayyor Android `.apk` olish (Tavsiya etiladi)
Kod GitHub `main` branchiga yuklanganda `.github/workflows/build-apk.yml` avtomatik ravishda Android `.apk` yig'adi:
1. GitHub repoda **Actions** bo'limini oching.
2. **Build Android APK** workflow tugashini kuting (5–10 daqiqa).
3. Pastdagi **Artifacts** bo'limidan **`Mavqit-android-apk`** ni yuklab oling, ichidagi `Mavqit.apk` faylini telefoningizga o'rnating.

## Telefonda tezkor tekshirish (Expo Go)
1. Android telefoningizga Google Play'dan **Expo Go** ilovasini o'rnating.
2. Kompyuter va telefon bitta Wi-Fi tarmog'ida ekanligiga ishonch hosil qiling.
3. Terminalda ishga tushiring:
   ```powershell
   npx expo start
   ```
4. Ekranda chiqqan QR kodni **Expo Go** ilovasi orqali skanerlang.

## Muqobil: EAS Cloud Build bilan `.apk` yasash
```powershell
npx eas-cli login
npx eas-cli build --platform android --profile preview
```
