import { DuaCategory, DuaItem } from '../types';

export interface DuaCategoryOption {
  key: DuaCategory | 'all' | 'favorites';
  label: string;
}

export const DUA_CATEGORIES: DuaCategoryOption[] = [
  { key: 'all', label: 'Hammasi' },
  { key: 'favorites', label: 'Sevimlilar' },
  { key: 'tonggi', label: 'Tonggi' },
  { key: 'kechki', label: 'Kechki' },
  { key: 'namoz', label: 'Namozdan keyin' },
  { key: 'uyqu', label: 'Uxlashdan oldin' },
  { key: 'kundalik', label: 'Kundalik' },
];

export const DUAS: DuaItem[] = [
  // TONGGI (Morning)
  {
    id: 'tong-1',
    category: 'tonggi',
    title: 'Tonggi shukr duosi',
    arabic:
      'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    transliteration:
      "Alhamdu lillahillaziy ahyana ba'da ma amatana va ilayhin nushur.",
    meaning:
      "Bizni o'ldirgandan (uyqudan) so'ng qayta tiriltirgan Allohga hamd bo'lsin. Qaytish ham Uning huzurigadir.",
    repeatCount: 1,
    source: 'Sahih Buxoriy',
  },
  {
    id: 'tong-2',
    category: 'tonggi',
    title: 'Tong otgandagi duo',
    arabic:
      'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ',
    transliteration:
      "Allohumma bika asbahna, va bika amsayna, va bika nahya, va bika namutu, va ilaykan nushur.",
    meaning:
      "Allohim, Sening fazling bilan tong ottirdik, Sening fazling bilan kech kiritdik, Sening izning bilan yashaymiz va o'lamiz. Qaytish ham Senga.",
    repeatCount: 1,
    source: 'Imom Termiziy',
  },
  {
    id: 'tong-3',
    category: 'tonggi',
    title: 'Foydali ilm va rizq so‘rash',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    transliteration:
      "Allohumma inniy as'aluka 'ilman nafi'an, va rizqon toyyiban, va 'amalan mutaqobbalan.",
    meaning:
      "Allohim, Sendan foydali ilm, halol va pok rizq hamda maqbul bo'ladigan amal so'rayman.",
    repeatCount: 1,
    source: 'Ibn Moja',
  },
  {
    id: 'tong-4',
    category: 'tonggi',
    title: 'Sayyidul istig‘for',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    transliteration:
      "Allohumma anta robbiy la ilaha illa anta, xolaqtaniy va ana 'abduka, va ana 'ala 'ahdika va va'dika mastato'tu, a'uzu bika min sharri ma sona'tu, abu'u laka bini'matika 'alayya, va abu'u bizanbiy fag'fir liy fainnahu la yag'firuz zunuba illa anta.",
    meaning:
      "Allohim, Sen mening Parvardigorimsan, Sendan o'zga iloh yo'q. Meni Sen yaratding va men Sening bandangman. Qodir bo'lganimcha Sening ahd va va'dangdaman. Qilgan yomonliklarimdan Sendan panoh so'rayman. Ne'matlaringni e'tirof etaman va gunohlarimni ham tan olaman. Meni kechirgin, chunki gunohlarni Sendan o'zga hech kim kechira olmaydi.",
    repeatCount: 1,
    source: 'Sahih Buxoriy',
  },
  {
    id: 'tong-5',
    category: 'tonggi',
    title: 'Har qanday zarardan panoh',
    arabic:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    transliteration:
      "Bismillahillaziy la yazurru ma'asmihi shay'un fil arzi va la fis sama'i va huvas sami'ul 'aliym.",
    meaning:
      "Ismi bilan yerda ham, osmonda ham hech bir narsa zarar bera olmaydigan Allohning nomi bilan. U Eshituvchi va Biluvchidir.",
    repeatCount: 3,
    source: 'Abu Dovud, Termiziy',
  },

  // KECHKI (Evening)
  {
    id: 'kech-1',
    category: 'kechki',
    title: 'Kech kirgandagi duo',
    arabic:
      'اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ',
    transliteration:
      "Allohumma bika amsayna, va bika asbahna, va bika nahya, va bika namutu, va ilaykal masiyr.",
    meaning:
      "Allohim, Sening fazling bilan kech kiritdik, Sening fazling bilan tong ottirdik, Sening izning bilan yashaymiz va o'lamiz. Qaytish ham Senga.",
    repeatCount: 1,
    source: 'Imom Termiziy',
  },
  {
    id: 'kech-2',
    category: 'kechki',
    title: 'Rozilik duosi',
    arabic:
      'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    transliteration:
      "Roziytu billahi robban, va bil islami diynan, va bimuhammadin sollallohu 'alayhi vasallama nabiyyan.",
    meaning:
      "Allohni Parvardigor, Islomni din, Muhammad sollallohu alayhi vasallamni Payg'ambar deb rozi bo'ldim.",
    repeatCount: 3,
    source: 'Abu Dovud',
  },
  {
    id: 'kech-3',
    category: 'kechki',
    title: 'Hasbiyalloh zikri',
    arabic:
      'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    transliteration:
      "Hasbiyallohu la ilaha illa huva, 'alayhi tavakkaltu va huva robbul 'arshil 'aziym.",
    meaning:
      "Menga Alloh kifoyadir. Undan o'zga iloh yo'q. Unga tavakkul qildim. U ulug' Arshning Parvardigoridir.",
    repeatCount: 7,
    source: 'Abu Dovud',
  },
  {
    id: 'kech-4',
    category: 'kechki',
    title: 'Yomonliklardan panoh so‘rash',
    arabic:
      'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    transliteration:
      "A'uzu bikalimatillahit tammati min sharri ma xolaq.",
    meaning:
      "Allohning mukammal kalimalari bilan U yaratgan barcha narsalarning yomonligidan panoh so'rayman.",
    repeatCount: 3,
    source: 'Sahih Muslim',
  },

  // NAMOZDAN KEYIN (After Prayer)
  {
    id: 'namoz-1',
    category: 'namoz',
    title: 'Salomdan keyingi istig‘for va duo',
    arabic:
      'أَسْتَغْفِرُ اللَّهَ (ثَلَاثًا) اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    transliteration:
      "Astag'firulloh (3 marta). Allohumma antas salamu va minkas salam, tabarokta ya zal jalali val ikrom.",
    meaning:
      "Allohdan mag'firat so'rayman (3 marta). Allohim, Sen Salomsan (barcha nuqsonlardan pok), tinchlik va salomatlik Sendandir. Ey ulug'lik va ikrom sohibi, Sen barakotli va buyuksan.",
    repeatCount: 1,
    source: 'Sahih Muslim',
  },
  {
    id: 'namoz-2',
    category: 'namoz',
    title: 'Oyatul Kursiy',
    arabic:
      'اللَّهُ لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    transliteration:
      "Allohu la ilaha illa huval hayyul qoyyum. La ta'xuzuhu sinatun va la navm. Lahu ma fis samavati va ma fil arz. Man zallaziy yashfa'u 'indahu illa bi-iznih. Ya'lamu ma bayna aydiyhim va ma xolfahum va la yuhiytuna bishay'in min 'ilmihi illa bima sha'. Vasi'a kursiyyuhus samavati val arz. Va la ya'uduhu hifzuhuma va huval 'aliyyul 'aziym.",
    meaning:
      "Alloh — Undan o'zga iloh yo'q. U tirik va doimiy qoim turuvchidir. Uni mudroq ham, uyqu ham olmaydi. Osmonlar va yerdagi barcha narsa Unikidir. Uning huzurida iznisiz kim shafoat qila olardi? U ularning oldidagi va ortidagi narsalarni biladi. Ular esa Uning ilmidan faqat U xohlaganini bilishadi. Kursisi osmonlar va yerni qamrab olgan. Ularni saqlash Unga og'ir kelmaydi. U Oliy va Buyukdir.",
    repeatCount: 1,
    source: 'Baqara surasi, 255-oyat',
  },
  {
    id: 'namoz-3',
    category: 'namoz',
    title: 'Tasbeh, hamd va takbir',
    arabic: 'سُبْحَانَ اللَّهِ، الْحَمْدُ لِلَّهِ، اللَّهُ أَكْبَرُ',
    transliteration: 'Subhanalloh (33), Alhamdulillah (33), Allohu Akbar (33).',
    meaning:
      "Alloh pokdir (33 marta), hamd Allohga xosdir (33 marta), Alloh eng buyukdir (33 marta).",
    repeatCount: 33,
    source: 'Sahih Muslim',
  },
  {
    id: 'namoz-4',
    category: 'namoz',
    title: 'Zikr va shukr uchun yordam duosi',
    arabic:
      'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    transliteration:
      "Allohumma a'inniy 'ala zikrika va shukrika va husni 'ibadatik.",
    meaning:
      "Allohim, Seni zikr qilishimda, Senga shukr etishimda va go'zal ibodat qilishimda menga madad bergin.",
    repeatCount: 1,
    source: 'Abu Dovud',
  },
  {
    id: 'namoz-5',
    category: 'namoz',
    title: 'Ikki dunyo saodati duosi',
    arabic:
      'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    transliteration:
      "Robbana atina fid dunya hasanatan va fil axiroti hasanatan va qina 'azaban nar.",
    meaning:
      "Parvardigorimiz, bizga bu dunyoda ham yaxshilik ber, oxiratda ham yaxshilik ber va bizni do'zax azobidan saqla.",
    repeatCount: 1,
    source: 'Baqara surasi, 201-oyat',
  },

  // UXLASHDAN OLDIN (Before Sleep)
  {
    id: 'uyqu-1',
    category: 'uyqu',
    title: 'Uxlashdan oldingi duo',
    arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    transliteration: 'Bismikallohumma amutu va ahya.',
    meaning: "Allohim, Sening isming bilan o'laman (uxlayman) va tirilaman (uyg'onaman).",
    repeatCount: 1,
    source: 'Sahih Buxoriy',
  },
  {
    id: 'uyqu-2',
    category: 'uyqu',
    title: 'Qalb xotirjamligi duosi',
    arabic:
      'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ',
    transliteration:
      "Bismika robbiy vazo'tu janbiy va bika arfa'uhu, fa-in amsakta nafsiy farhamha, va in arsaltaha fahfazha bima tahfazu bihi 'ibadakas solihiyn.",
    meaning:
      "Parvardigorim, Sening isming bilan yonboshimni qo'ydim va Sening isming bilan uni ko'taraman. Agar jonimni olsang, unga rahm qil. Agar qaytarsang, solih bandalaringni saqlagan kabi uni ham saqla.",
    repeatCount: 1,
    source: 'Sahih Buxoriy va Muslim',
  },
  {
    id: 'uyqu-3',
    category: 'uyqu',
    title: 'Uyqudan oldingi zikr',
    arabic: 'سُبْحَانَ اللَّهِ (33)، الْحَمْدُ لِلَّهِ (33)، اللَّهُ أَكْبَرُ (34)',
    transliteration: 'Subhanalloh (33), Alhamdulillah (33), Allohu Akbar (34).',
    meaning:
      "Fotima onamizga Payg'ambarimiz tavsiya qilgan uyqudan oldingi muborak zikr.",
    repeatCount: 33,
    source: 'Sahih Buxoriy',
  },

  // KUNDALIK (Daily)
  {
    id: 'kun-1',
    category: 'kundalik',
    title: 'Uydan chiqish duosi',
    arabic:
      'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    transliteration:
      "Bismillahi tavakkaltu 'alallohi, va la havla va la quvvata illa billah.",
    meaning:
      "Allohning nomi bilan, Allohga tavakkul qildim. Kuch va quvvat faqat Alloh bilandir.",
    repeatCount: 1,
    source: 'Abu Dovud, Termiziy',
  },
  {
    id: 'kun-2',
    category: 'kundalik',
    title: 'Safar duosi',
    arabic:
      'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ، وَإِنَّا إِلَى رَبِّنَا لَمُنقَلِبُونَ',
    transliteration:
      "Subhanallaziy saxxoro lana haza va ma kunna lahu muqriniyn. Va inna ila robbina lamunqolibun.",
    meaning:
      "Bizga buni bo'ysundirib qo'ygan Zot pokdir, biz bunga qodir emas edik. Albatta, biz Parvardigorimizga qaytguvchilarmiz.",
    repeatCount: 1,
    source: 'Zuxruf surasi, 13-14-oyatlar',
  },
  {
    id: 'kun-3',
    category: 'kundalik',
    title: 'Ota-ona haqiga duo',
    arabic: 'رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    transliteration: "Robbirhamhuma kama robbayaniy sog'iyro.",
    meaning:
      "Parvardigorim, ular meni kichikligimda tarbiyalaganlaridek, Sen ham ularga rahm qilgin.",
    repeatCount: 1,
    source: 'Isro surasi, 24-oyat',
  },
  {
    id: 'kun-4',
    category: 'kundalik',
    title: 'Ilm ziyodaligi duosi',
    arabic: 'رَبِّ زِدْنِي عِلْمًا',
    transliteration: "Robbi zidniy 'ilma.",
    meaning: 'Parvardigorim, ilmimni ziyoda qilgin.',
    repeatCount: 1,
    source: 'Toha surasi, 114-oyat',
  },
  {
    id: 'kun-5',
    category: 'kundalik',
    title: 'Masjidga kirish duosi',
    arabic: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
    transliteration: "Allohummaftah liy abvaba rohmatik.",
    meaning: 'Allohim, menga rahmating eshiklarini ochgin.',
    repeatCount: 1,
    source: 'Sahih Muslim',
  },
];
