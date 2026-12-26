export interface WisdomQuote {
  text: string;
  source: string;
  arabic?: string;
}

export const DAILY_WISDOM_QUOTES: WisdomQuote[] = [
  {
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    text: 'Ogoh bo‘lingizkim, Allohning zikri bilan qalblar orom olur.',
    source: "Ra'd surasi, 28-oyat",
  },
  {
    arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
    text: 'Bas, albatta, qiyinchilik bilan birga yengillik bordir.',
    source: 'Sharh surasi, 5-oyat',
  },
  {
    arabic: 'إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ',
    text: 'Albatta, namoz faxsh va munkar (yomon) ishlardan qaytarur.',
    source: 'Ankabut surasi, 45-oyat',
  },
  {
    text: "Allohga eng mahbub amal — oz bo'lsa ham davomli bo'lganidir.",
    source: 'Sahih Buxoriy',
  },
  {
    text: "Tabassum bilan birodaringizga qarashingiz ham sadaqadir.",
    source: 'Imom Termiziy',
  },
  {
    arabic: 'وَتَوَكَّلْ عَلَى اللَّهِ ۚ وَكَفَىٰ بِاللَّهِ وَكِيلًا',
    text: 'Allohga tavakkul qiling. Vakil bo‘lishga Allohning O‘zi kifoyadir.',
    source: 'Ahzob surasi, 3-oyat',
  },
  {
    text: "Sizlarning eng yaxshingiz — Qur'onni o'rgangan va uni boshqalarga o'rgatganingizdir.",
    source: 'Sahih Buxoriy',
  },
  {
    arabic: 'رَبِّ زِدْنِي عِلْمًا',
    text: 'Parvardigorim, ilmimni ziyoda qilgin.',
    source: 'Toha surasi, 114-oyat',
  },
  {
    text: "Bandaning Qiyomat kuni eng avval hisob qilinadigan amali — namozidir.",
    source: 'Imom Termiziy',
  },
  {
    text: "O'zing uchun yaxshi ko'rgan narsani birodaring uchun ham yaxshi ko'rmaguningcha komil mo'min bo'la olmaysan.",
    source: 'Sahih Buxoriy va Muslim',
  },
  {
    arabic: 'وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ',
    text: 'Sabr va namoz bilan yordam so‘rangiz.',
    source: 'Baqara surasi, 45-oyat',
  },
  {
    text: "Duo — ibodatning mag'zidir.",
    source: 'Imom Termiziy',
  },
  {
    text: "Qalbingizni hasad, gina va yomon gumondan poklang — shunda xotirjamlik topasiz.",
    source: 'Hikmatlardan',
  },
  {
    arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    text: 'Bas, Meni eslangiz, Men ham sizlarni eslarman. Menga shukr qilingiz, kofir bo‘lmangiz.',
    source: 'Baqara surasi, 152-oyat',
  },
  {
    text: "Har bir kun — yangi imkoniyat, yangi duo va yaxshilik qilish uchun berilgan ne'matdir.",
    source: 'Hikmatlardan',
  },
];

export function getDailyWisdom(date: Date = new Date()): WisdomQuote {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / 86400000);
  return DAILY_WISDOM_QUOTES[dayOfYear % DAILY_WISDOM_QUOTES.length];
}
