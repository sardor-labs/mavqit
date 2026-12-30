import { SURAHS } from './surahs';

export type MakhrajGroup = 'Bo‘shliq' | 'Xalqum' | 'Til' | 'Lablar';

export interface ArabicLetter {
  id: string;
  order: number;
  name: string;
  arabic: string;
  isolated: string;
  initial: string;
  medial: string;
  final: string;
  nonConnector: boolean;
  isHeavy: boolean;
  isQalqala: boolean;
  makhrajGroup: MakhrajGroup;
  makhrajUz: string;
  harakat: {
    fatha: string;
    kasra: string;
    zamma: string;
    sukun: string;
    reading: string;
  };
  example: {
    arabic: string;
    reading: string;
    meaning: string;
  };
}

export interface MuallimAudioExample {
  label: string;
  arabic: string;
  reading: string;
  surah: number;
  ayah: number;
}

export interface MuallimDrill {
  arabic: string;
  reading: string;
  note?: string;
}

export interface MuallimLesson {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  summary: string;
  drills: MuallimDrill[];
  tip: string;
  audioExamples?: MuallimAudioExample[];
}

export interface TajvidRule {
  id: string;
  title: string;
  badge: string;
  color: string;
  letters: string[];
  summary: string;
  explanation: string;
  example: MuallimAudioExample;
}

export interface MuallimQuizQuestion {
  id: string;
  prompt: string;
  arabic?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

/**
 * Returns the 1-based global Qur'an ayah index (1..6236) used by cdn.islamic.network.
 */
export function getGlobalAyahNumber(surahNumber: number, ayahInSurah: number): number {
  let offset = 0;
  for (const s of SURAHS) {
    if (s.number >= surahNumber) break;
    offset += s.ayahCount;
  }
  return offset + ayahInSurah;
}

export function getAyahAudioUrl(surahNumber: number, ayahInSurah: number): string {
  const globalNum = getGlobalAyahNumber(surahNumber, ayahInSurah);
  return `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globalNum}.mp3`;
}

export const ARABIC_LETTERS: ArabicLetter[] = [
  {
    id: 'alif',
    order: 1,
    name: 'Alif',
    arabic: 'ا',
    isolated: 'ا',
    initial: 'ا',
    medial: 'ـا',
    final: 'ـا',
    nonConnector: true,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Bo‘shliq',
    makhrajUz: 'Og‘iz bo‘shlig‘idan cho‘zib talaffuz qilinadi. Harakat olsa hamza tovushini beradi.',
    harakat: { fatha: 'أَ', kasra: 'إِ', zamma: 'أُ', sukun: 'ـا', reading: 'a · i · u' },
    example: { arabic: 'أَحَدٌ', reading: 'Ahadun', meaning: 'Yagona' },
  },
  {
    id: 'ba',
    order: 2,
    name: 'Ba',
    arabic: 'ب',
    isolated: 'ب',
    initial: 'بـ',
    medial: 'ـبـ',
    final: 'ـب',
    nonConnector: false,
    isHeavy: false,
    isQalqala: true,
    makhrajGroup: 'Lablar',
    makhrajUz: 'Ikki labning nam qismini yumshoq juftlab ochish bilan chiqadi. Sukunda qalqala (tebranish) bo‘ladi.',
    harakat: { fatha: 'بَ', kasra: 'بِ', zamma: 'بُ', sukun: 'أَبْ', reading: 'ba · bi · bu · ab' },
    example: { arabic: 'بَسْمَلَة', reading: 'Basmala', meaning: 'Bismilloh' },
  },
  {
    id: 'ta',
    order: 3,
    name: 'Ta',
    arabic: 'ت',
    isolated: 'ت',
    initial: 'تـ',
    medial: 'ـتـ',
    final: 'ـت',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: 'Til uchi yuqori oldingi tishlarning milkiga tegishidan yumshoq va ingichka chiqadi.',
    harakat: { fatha: 'تَ', kasra: 'تِ', zamma: 'تُ', sukun: 'أَتْ', reading: 'ta · ti · tu · at' },
    example: { arabic: 'تَوْبَةٌ', reading: 'Tavbatun', meaning: 'Tavba' },
  },
  {
    id: 'sa',
    order: 4,
    name: 'Sa',
    arabic: 'ث',
    isolated: 'ث',
    initial: 'ثـ',
    medial: 'ـثـ',
    final: 'ـث',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: 'Til uchini yuqori oldingi tishlar qirrasiga yumshoq tekkizib, havo chiqarib o‘qiladi (peltek «s»).',
    harakat: { fatha: 'ثَ', kasra: 'ثِ', zamma: 'ثُ', sukun: 'أَثْ', reading: 'sa · si · su · as' },
    example: { arabic: 'ثَمَرٌ', reading: 'Samarun', meaning: 'Meva' },
  },
  {
    id: 'jim',
    order: 5,
    name: 'Jim',
    arabic: 'ج',
    isolated: 'ج',
    initial: 'جـ',
    medial: 'ـجـ',
    final: 'ـج',
    nonConnector: false,
    isHeavy: false,
    isQalqala: true,
    makhrajGroup: 'Til',
    makhrajUz: 'Til o‘rtasi yuqori tanglayning o‘rtasiga tegib qat’iy va ravon chiqadi. Sukunda qalqala bo‘ladi.',
    harakat: { fatha: 'جَ', kasra: 'جِ', zamma: 'جُ', sukun: 'أَجْ', reading: 'ja · ji · ju · aj' },
    example: { arabic: 'جَنَّةٌ', reading: 'Jannatun', meaning: 'Jannat' },
  },
  {
    id: 'ha-soft',
    order: 6,
    name: 'Ha (mayin)',
    arabic: 'ح',
    isolated: 'ح',
    initial: 'حـ',
    medial: 'ـحـ',
    final: 'ـح',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Xalqum',
    makhrajUz: 'Xalqumning o‘rtasidan mayin havo oqimi bilan, xirillatmasdan toza chiqadi.',
    harakat: { fatha: 'حَ', kasra: 'حِ', zamma: 'حُ', sukun: 'أَحْ', reading: 'ha · hi · hu · ah' },
    example: { arabic: 'حَمْدٌ', reading: 'Hamdun', meaning: 'Hamd-sano' },
  },
  {
    id: 'kha',
    order: 7,
    name: 'Xo',
    arabic: 'خ',
    isolated: 'خ',
    initial: 'خـ',
    medial: 'ـخـ',
    final: 'ـخ',
    nonConnector: false,
    isHeavy: true,
    isQalqala: false,
    makhrajGroup: 'Xalqum',
    makhrajUz: 'Xalqumning yuqori qismidan (og‘izga yaqin) yo‘g‘on va yengil xirillash bilan chiqadi.',
    harakat: { fatha: 'خَ', kasra: 'خِ', zamma: 'خُ', sukun: 'أَخْ', reading: 'xo · xi · xu · ax' },
    example: { arabic: 'خَيْرٌ', reading: 'Xoyrun', meaning: 'Yaxshilik' },
  },
  {
    id: 'dal',
    order: 8,
    name: 'Dol',
    arabic: 'د',
    isolated: 'د',
    initial: 'د',
    medial: 'ـد',
    final: 'ـد',
    nonConnector: true,
    isHeavy: false,
    isQalqala: true,
    makhrajGroup: 'Til',
    makhrajUz: 'Til uchi yuqori oldingi tishlar milkiga tegadi. Sukunda qalqala bo‘ladi; chapdan ulanmaydi.',
    harakat: { fatha: 'دَ', kasra: 'دِ', zamma: 'دُ', sukun: 'أَدْ', reading: 'da · di · du · ad' },
    example: { arabic: 'دِينٌ', reading: 'Diynun', meaning: 'Din' },
  },
  {
    id: 'zal',
    order: 9,
    name: 'Zol',
    arabic: 'ذ',
    isolated: 'ذ',
    initial: 'ذ',
    medial: 'ـذ',
    final: 'ـذ',
    nonConnector: true,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: 'Til uchini yuqori oldingi tishlar uchiga yumshoq tekkizib chiqadi (peltek «z»). Chapdan ulanmaydi.',
    harakat: { fatha: 'ذَ', kasra: 'ذِ', zamma: 'ذُ', sukun: 'أَذْ', reading: 'za · zi · zu · az' },
    example: { arabic: 'ذِكْرٌ', reading: 'Zikrun', meaning: 'Zikr' },
  },
  {
    id: 'ra',
    order: 10,
    name: 'Ro',
    arabic: 'ر',
    isolated: 'ر',
    initial: 'ر',
    medial: 'ـر',
    final: 'ـر',
    nonConnector: true,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: 'Til uchi yuqori milkka yengil tegadi. Fatha/zammada yo‘g‘on, kasrada ingichka o‘qiladi.',
    harakat: { fatha: 'رَ', kasra: 'رِ', zamma: 'رُ', sukun: 'أَرْ', reading: 'ro · ri · ru · ar' },
    example: { arabic: 'رَحْمَةٌ', reading: 'Rohmatun', meaning: 'Rahmat' },
  },
  {
    id: 'zay',
    order: 11,
    name: 'Za',
    arabic: 'ز',
    isolated: 'ز',
    initial: 'ز',
    medial: 'ـز',
    final: 'ـز',
    nonConnector: true,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: 'Til uchi pastki tishlar ichiga yaqinlashib, jarangli hushtakli «z» chiqadi. Chapdan ulanmaydi.',
    harakat: { fatha: 'زَ', kasra: 'زِ', zamma: 'زُ', sukun: 'أَزْ', reading: 'za · zi · zu · az' },
    example: { arabic: 'زَكَاةٌ', reading: 'Zakatun', meaning: 'Zakot' },
  },
  {
    id: 'sin',
    order: 12,
    name: 'Sin',
    arabic: 'س',
    isolated: 'س',
    initial: 'سـ',
    medial: 'ـسـ',
    final: 'ـس',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: 'Til uchi pastki tishlar ichki yuzasiga yaqin kelib, ingichka va tiniq «s» chiqadi.',
    harakat: { fatha: 'سَ', kasra: 'سِ', zamma: 'سُ', sukun: 'أَسْ', reading: 'sa · si · su · as' },
    example: { arabic: 'سَلَامٌ', reading: 'Salamun', meaning: 'Salom / Tinchlik' },
  },
  {
    id: 'shin',
    order: 13,
    name: 'Shin',
    arabic: 'ش',
    isolated: 'ش',
    initial: 'شـ',
    medial: 'ـشـ',
    final: 'ـش',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: 'Til o‘rtasi yuqori tanglayga yaqinlashib, havo og‘iz ichiga yoyilib (tafasshiy) chiqadi.',
    harakat: { fatha: 'شَ', kasra: 'شِ', zamma: 'شُ', sukun: 'أَشْ', reading: 'sha · shi · shu · ash' },
    example: { arabic: 'شَمْسٌ', reading: 'Shamsun', meaning: 'Quyosh' },
  },
  {
    id: 'sad',
    order: 14,
    name: 'Sod',
    arabic: 'ص',
    isolated: 'ص',
    initial: 'صـ',
    medial: 'ـصـ',
    final: 'ـص',
    nonConnector: false,
    isHeavy: true,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: '«Sin» chiqadigan joydan, lekin til orqasini yuqoriga ko‘tarib yo‘g‘on talaffuz qilinadi.',
    harakat: { fatha: 'صَ', kasra: 'صِ', zamma: 'صُ', sukun: 'أَصْ', reading: 'so · si · su · as' },
    example: { arabic: 'صَلَاةٌ', reading: 'Solatun', meaning: 'Namoz' },
  },
  {
    id: 'dad',
    order: 15,
    name: 'Zod',
    arabic: 'ض',
    isolated: 'ض',
    initial: 'ضـ',
    medial: 'ـضـ',
    final: 'ـض',
    nonConnector: false,
    isHeavy: true,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: 'Tilning chap yoki o‘ng yon qirrasi yuqori oziq tishlarga bosilib, yo‘g‘on va cho‘zilgan holda chiqadi.',
    harakat: { fatha: 'ضَ', kasra: 'ضِ', zamma: 'ضُ', sukun: 'أَضْ', reading: 'zo · zi · zu · az' },
    example: { arabic: 'ضُحَى', reading: 'Zuho', meaning: 'Choshgoh' },
  },
  {
    id: 'ta-heavy',
    order: 16,
    name: 'To',
    arabic: 'ط',
    isolated: 'ط',
    initial: 'طـ',
    medial: 'ـطـ',
    final: 'ـط',
    nonConnector: false,
    isHeavy: true,
    isQalqala: true,
    makhrajGroup: 'Til',
    makhrajUz: 'Til uchi yuqori tishlar milkiga tegib, til orqasi ko‘tarilgan holda eng yo‘g‘on «t» chiqadi. Qalqala harfi.',
    harakat: { fatha: 'طَ', kasra: 'طِ', zamma: 'طُ', sukun: 'أَطْ', reading: 'to · ti · tu · at' },
    example: { arabic: 'طَيِّبٌ', reading: 'Toyyibun', meaning: 'Pok / Yaxshi' },
  },
  {
    id: 'za-heavy',
    order: 17,
    name: 'Zo',
    arabic: 'ظ',
    isolated: 'ظ',
    initial: 'ظـ',
    medial: 'ـظـ',
    final: 'ـظ',
    nonConnector: false,
    isHeavy: true,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: 'Til uchi yuqori oldingi tishlar qirrasiga tegib, til orqasi ko‘tarilgan yo‘g‘on «z» chiqadi.',
    harakat: { fatha: 'ظَ', kasra: 'ظِ', zamma: 'ظُ', sukun: 'أَظْ', reading: 'zo · zi · zu · az' },
    example: { arabic: 'ظُلْمٌ', reading: 'Zulmun', meaning: 'Zulm' },
  },
  {
    id: 'ayn',
    order: 18,
    name: 'Ayn',
    arabic: 'ع',
    isolated: 'ع',
    initial: 'عـ',
    medial: 'ـعـ',
    final: 'ـع',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Xalqum',
    makhrajUz: 'Xalqum o‘rtasini yengil siqib, chuqur va tiniq arabcha tovush chiqariladi.',
    harakat: { fatha: 'عَ', kasra: 'عِ', zamma: 'عُ', sukun: 'أَعْ', reading: '‘a · ‘i · ‘u · a‘' },
    example: { arabic: 'عِلْمٌ', reading: '‘Ilmun', meaning: 'Ilm' },
  },
  {
    id: 'ghayn',
    order: 19,
    name: 'G‘oyn',
    arabic: 'غ',
    isolated: 'غ',
    initial: 'غـ',
    medial: 'ـغـ',
    final: 'ـغ',
    nonConnector: false,
    isHeavy: true,
    isQalqala: false,
    makhrajGroup: 'Xalqum',
    makhrajUz: 'Xalqumning yuqori qismidan yo‘g‘on va ravon «g‘» tovushi bilan chiqadi.',
    harakat: { fatha: 'غَ', kasra: 'غِ', zamma: 'غُ', sukun: 'أَغْ', reading: 'g‘o · g‘i · g‘u · ag‘' },
    example: { arabic: 'غَفُورٌ', reading: 'G‘ofurun', meaning: 'Kechiruvchi' },
  },
  {
    id: 'fa',
    order: 20,
    name: 'Fa',
    arabic: 'ف',
    isolated: 'ف',
    initial: 'فـ',
    medial: 'ـفـ',
    final: 'ـف',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Lablar',
    makhrajUz: 'Yuqori oldingi tishlar uchi pastki labning ichki qismiga yumshoq tegib chiqadi.',
    harakat: { fatha: 'فَ', kasra: 'فِ', zamma: 'فُ', sukun: 'أَفْ', reading: 'fa · fi · fu · af' },
    example: { arabic: 'فَجْرٌ', reading: 'Fajrun', meaning: 'Tong' },
  },
  {
    id: 'qaf',
    order: 21,
    name: 'Qof',
    arabic: 'ق',
    isolated: 'ق',
    initial: 'قـ',
    medial: 'ـقـ',
    final: 'ـق',
    nonConnector: false,
    isHeavy: true,
    isQalqala: true,
    makhrajGroup: 'Til',
    makhrajUz: 'Tilning eng orqa qismi yumshoq tanglayga tegib, yo‘g‘on «q» chiqadi. Qalqala harfi.',
    harakat: { fatha: 'قَ', kasra: 'قِ', zamma: 'قُ', sukun: 'أَقْ', reading: 'qo · qi · qu · aq' },
    example: { arabic: 'قَلْبٌ', reading: 'Qolbun', meaning: 'Qalb' },
  },
  {
    id: 'kaf',
    order: 22,
    name: 'Kaf',
    arabic: 'ك',
    isolated: 'ك',
    initial: 'كـ',
    medial: 'ـكـ',
    final: 'ـك',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: '«Qof» dan biroz oldinroqdan, qattiq tanglayga tegib ingichka «k» chiqadi.',
    harakat: { fatha: 'كَ', kasra: 'كِ', zamma: 'كُ', sukun: 'أَكْ', reading: 'ka · ki · ku · ak' },
    example: { arabic: 'كِتَابٌ', reading: 'Kitabun', meaning: 'Kitob' },
  },
  {
    id: 'lam',
    order: 23,
    name: 'Lam',
    arabic: 'ل',
    isolated: 'ل',
    initial: 'لـ',
    medial: 'ـلـ',
    final: 'ـل',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: 'Til uchining yonlari yuqori oldingi tishlar milkiga tegib ravon «l» chiqadi.',
    harakat: { fatha: 'لَ', kasra: 'لِ', zamma: 'لُ', sukun: 'أَلْ', reading: 'la · li · lu · al' },
    example: { arabic: 'لَيْلٌ', reading: 'Laylun', meaning: 'Kecha' },
  },
  {
    id: 'mim',
    order: 24,
    name: 'Mim',
    arabic: 'م',
    isolated: 'م',
    initial: 'مـ',
    medial: 'ـمـ',
    final: 'ـم',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Lablar',
    makhrajUz: 'Ikki lab yengil yopilib, burundan g‘unna (dimoq tovushi) bilan chiqadi.',
    harakat: { fatha: 'مَ', kasra: 'مِ', zamma: 'مُ', sukun: 'أَمْ', reading: 'ma · mi · mu · am' },
    example: { arabic: 'مَلِكٌ', reading: 'Malikun', meaning: 'Podshoh' },
  },
  {
    id: 'nun',
    order: 25,
    name: 'Nun',
    arabic: 'ن',
    isolated: 'ن',
    initial: 'نـ',
    medial: 'ـنـ',
    final: 'ـن',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: 'Til uchi yuqori tishlar milkiga tegadi, tovush burundan yumshoq g‘unna bilan chiqadi.',
    harakat: { fatha: 'نَ', kasra: 'نِ', zamma: 'نُ', sukun: 'أَنْ', reading: 'na · ni · nu · an' },
    example: { arabic: 'نُورٌ', reading: 'Nurun', meaning: 'Nur' },
  },
  {
    id: 'waw',
    order: 26,
    name: 'Vov',
    arabic: 'و',
    isolated: 'و',
    initial: 'و',
    medial: 'ـو',
    final: 'ـو',
    nonConnector: true,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Lablar',
    makhrajUz: 'Ikki labni oldinga yumaloq cho‘chchaytirib (tishlatmasdan) yumshoq chiqariladi. Chapdan ulanmaydi.',
    harakat: { fatha: 'وَ', kasra: 'وِ', zamma: 'وُ', sukun: 'أَوْ', reading: 'va · vi · vu · av' },
    example: { arabic: 'وَقْتٌ', reading: 'Vaqtun', meaning: 'Vaqt' },
  },
  {
    id: 'ha-deep',
    order: 27,
    name: 'Ha (yumshoq)',
    arabic: 'ه',
    isolated: 'ه',
    initial: 'هـ',
    medial: 'ـهـ',
    final: 'ـه',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Xalqum',
    makhrajUz: 'Xalqumning eng pastki qismidan (ko‘krakka yaqin) o‘zbekcha «h» ga o‘xshab yengil chiqadi.',
    harakat: { fatha: 'هَ', kasra: 'هِ', zamma: 'هُ', sukun: 'أَهْ', reading: 'ha · hi · hu · ah' },
    example: { arabic: 'هُدًى', reading: 'Hudan', meaning: 'Hidoyat' },
  },
  {
    id: 'ya',
    order: 28,
    name: 'Ya',
    arabic: 'ي',
    isolated: 'ي',
    initial: 'يـ',
    medial: 'ـيـ',
    final: 'ـي',
    nonConnector: false,
    isHeavy: false,
    isQalqala: false,
    makhrajGroup: 'Til',
    makhrajUz: 'Til o‘rtasi yuqori tanglayga yaqinlashib, tiniq va yumshoq «y» tovushi chiqadi.',
    harakat: { fatha: 'يَ', kasra: 'يِ', zamma: 'يُ', sukun: 'أَيْ', reading: 'ya · yi · yu · ay' },
    example: { arabic: 'يَوْمٌ', reading: 'Yavmun', meaning: 'Kun' },
  },
];

export const MUALLIM_LESSONS: MuallimLesson[] = [
  {
    id: 'lesson-1',
    number: 1,
    title: 'Harakatlar',
    subtitle: 'Fatha, Kasra va Zamma',
    summary:
      'Arab tilida qisqa unlilar harfning ustiga yoki ostiga qo‘yiladi: Fatha (ـَ) — «a» (yo‘g‘on harflarda «o»), Kasra (ـِ) — «i», Zamma (ـُ) — «u».',
    drills: [
      { arabic: 'بَ', reading: 'ba', note: 'Fatha' },
      { arabic: 'بِ', reading: 'bi', note: 'Kasra' },
      { arabic: 'بُ', reading: 'bu', note: 'Zamma' },
      { arabic: 'قَ', reading: 'qo', note: 'Yo‘g‘on' },
      { arabic: 'قِ', reading: 'qi', note: 'Kasra' },
      { arabic: 'قُ', reading: 'qu', note: 'Zamma' },
      { arabic: 'كَتَبَ', reading: 'kataba' },
      { arabic: 'عَلِمَ', reading: '‘alima' },
      { arabic: 'خُلِقَ', reading: 'xuliqo' },
    ],
    tip: 'Harakatlarni cho‘zmasdan, bir zarba (1 harakat) uzunligida aniq va qisqa talaffuz qiling.',
  },
  {
    id: 'lesson-2',
    number: 2,
    title: 'Harflarning ulanishi',
    subtitle: '6 ta ulanmaydigan harf',
    summary:
      'Arab harflari o‘ngdan chapga ulanib yoziladi. Lekin 6 ta harf o‘zidan keyingi (chapdagi) harfga HECH QACHON ulanmaydi: ا · د · ذ · ر · ز · و.',
    drills: [
      { arabic: 'ا', reading: 'Alif', note: 'Ulanmaydi' },
      { arabic: 'د', reading: 'Dol', note: 'Ulanmaydi' },
      { arabic: 'ذ', reading: 'Zol', note: 'Ulanmaydi' },
      { arabic: 'ر', reading: 'Ro', note: 'Ulanmaydi' },
      { arabic: 'ز', reading: 'Za', note: 'Ulanmaydi' },
      { arabic: 'و', reading: 'Vov', note: 'Ulanmaydi' },
      { arabic: 'دَرَسَ', reading: 'darosa' },
      { arabic: 'وَرَدَ', reading: 'varoda' },
      { arabic: 'زَرَعَ', reading: 'zaro‘a' },
    ],
    tip: 'Bu 6 harf o‘ng tomondan ulanaveradi, faqat chap tomondan uziladi. Yodlab oling: «Ad-duruz» (ا د ذ ر ز و).',
  },
  {
    id: 'lesson-3',
    number: 3,
    title: 'Sukun (Jazm)',
    subtitle: 'Bo‘g‘inlab o‘qish',
    summary:
      'Harf ustidagi kichik doira (ـْ) sukun deyiladi — bu harf unlisiz, o‘zidan oldingi harakatli harfga qo‘shilib bitta bo‘g‘in bo‘lib o‘qiladi.',
    drills: [
      { arabic: 'أَبْ', reading: 'ab', note: 'Qalqala' },
      { arabic: 'أَجْ', reading: 'aj', note: 'Qalqala' },
      { arabic: 'أَدْ', reading: 'ad', note: 'Qalqala' },
      { arabic: 'مِنْ', reading: 'min' },
      { arabic: 'عَنْ', reading: '‘an' },
      { arabic: 'قُلْ', reading: 'qul' },
      { arabic: 'بِسْمِ', reading: 'bismi' },
      { arabic: 'الْحَمْدُ', reading: 'al-hamdu' },
      { arabic: 'يَعْلَمُ', reading: 'ya‘lamu' },
    ],
    tip: 'Sukunli harfni o‘qiyotganda unga qo‘shimcha «i» yoki «a» qo‘shib yubormang — qalqala harflari (ق ط ب ج د) bundan mustasno.',
  },
  {
    id: 'lesson-4',
    number: 4,
    title: 'Mad harflari',
    subtitle: 'Cho‘zib o‘qish (2 harakat)',
    summary:
      'Fathadan keyin sukunli Alif (ـَا), kasradan keyin sukunli Ya (ـِي), zammadan keyin sukunli Vov (ـُو) kelsa, tovush 2 harakat (tabiiy mad) cho‘ziladi.',
    drills: [
      { arabic: 'قَالَ', reading: 'qoola', note: 'Alif mad' },
      { arabic: 'قِيلَ', reading: 'qiila', note: 'Ya mad' },
      { arabic: 'يَقُولُ', reading: 'yaquulu', note: 'Vov mad' },
      { arabic: 'مَالِكِ', reading: 'maaliki' },
      { arabic: 'كَرِيمٌ', reading: 'kariimun' },
      { arabic: 'نُورٌ', reading: 'nuurun' },
      { arabic: 'كِتَابٌ', reading: 'kitaabun' },
      { arabic: 'رَحِيمٌ', reading: 'rohiimun' },
      { arabic: 'سُورَةٌ', reading: 'suurotun' },
    ],
    tip: 'Tabiiy madni na juda qisqa, na juda uzun — barmoqni bir marta ochish/yopishdek 2 zarba cho‘zing.',
  },
  {
    id: 'lesson-5',
    number: 5,
    title: 'Tanvin',
    subtitle: 'Qo‘sh harakatlar (an · in · un)',
    summary:
      'Harfning oxiridagi ikki chiziqcha tanvin deyiladi va oxiriga «n» tovushini qo‘shadi: ـً (an), ـٍ (in), ـٌ (un).',
    drills: [
      { arabic: 'بًا', reading: 'ban', note: 'Fathatayn' },
      { arabic: 'بٍ', reading: 'bin', note: 'Kasratayn' },
      { arabic: 'بٌ', reading: 'bun', note: 'Zammatayn' },
      { arabic: 'أَحَدٌ', reading: 'ahadun' },
      { arabic: 'كِتَابًا', reading: 'kitaaban' },
      { arabic: 'لَهَبٍ', reading: 'lahabin' },
      { arabic: 'حَقٌّ', reading: 'haqqun' },
      { arabic: 'سَلَامٌ', reading: 'salaamun' },
      { arabic: 'يَوْمٍ', reading: 'yavmin' },
    ],
    tip: 'Fathatayn (ـً) ustida to‘xtaganda «n» o‘rniga 2 harakat «a» (mad ivaz) cho‘zib to‘xtaladi.',
  },
  {
    id: 'lesson-6',
    number: 6,
    title: 'Tashdid',
    subtitle: 'Ikkilantirib o‘qish (ـّ)',
    summary:
      'Tashdid belgisi (ـّ) harfning ikki marta kelganini bildiradi: birinchisi sukunli, ikkinchisi harakatli bo‘lib bosib o‘qiladi.',
    drills: [
      { arabic: 'رَبِّ', reading: 'robbi' },
      { arabic: 'إِنَّ', reading: 'inna', note: 'G‘unna' },
      { arabic: 'ثُمَّ', reading: 'summa', note: 'G‘unna' },
      { arabic: 'عَمَّ', reading: '‘amma', note: 'G‘unna' },
      { arabic: 'حَتَّى', reading: 'hattaa' },
      { arabic: 'إِيَّاكَ', reading: 'iyyaaka' },
      { arabic: 'تَبَّتْ', reading: 'tabbat' },
      { arabic: 'النَّاسُ', reading: 'an-naasu', note: 'G‘unna' },
      { arabic: 'الصَّمَدُ', reading: 'as-somadu' },
    ],
    tip: 'Tashdidli نّ va مّ kelganda burundan 2 harakat g‘unna bilan ushlab turing.',
  },
  {
    id: 'lesson-7',
    number: 7,
    title: 'Shamsiy va Qamariy Lam',
    subtitle: '«ال» artiklini o‘qish',
    summary:
      'Qamariy 14 harfda «ال» dagi Lam aniq o‘qiladi (الْقَمَرُ — al-qomaru). Shamsiy 14 harfda Lam o‘qilmaydi, keyingi harf tashdid bilan o‘qiladi (الشَّمْسُ — ash-shamsu).',
    drills: [
      { arabic: 'الْقَمَرُ', reading: 'al-qomaru', note: 'Qamariy' },
      { arabic: 'الْحَمْدُ', reading: 'al-hamdu', note: 'Qamariy' },
      { arabic: 'الْبَيْتُ', reading: 'al-baytu', note: 'Qamariy' },
      { arabic: 'الشَّمْسُ', reading: 'ash-shamsu', note: 'Shamsiy' },
      { arabic: 'الرَّحْمَٰنِ', reading: 'ar-rohmaani', note: 'Shamsiy' },
      { arabic: 'النَّاسُ', reading: 'an-naasu', note: 'Shamsiy' },
      { arabic: 'الْكِتَابُ', reading: 'al-kitaabu', note: 'Qamariy' },
      { arabic: 'الصَّلَاةُ', reading: 'as-solaatu', note: 'Shamsiy' },
      { arabic: 'الدِّينِ', reading: 'ad-diini', note: 'Shamsiy' },
    ],
    tip: 'Oson belgi: Qur’onda «Lam» ustida sukun bo‘lsa — Qamariy; keyingi harf ustida tashdid bo‘lsa — Shamsiy.',
  },
  {
    id: 'lesson-8',
    number: 8,
    title: '«Alloh» lafzi va Ro harfi',
    subtitle: 'Tafxim (yo‘g‘on) va Tarqiq (ingichka)',
    summary:
      '«الله» lafzidan oldin fatha yoki zamma kelsa — yo‘g‘on (Alloh); kasra kelsa — ingichka (billahi) o‘qiladi. Ro (ر) ham fatha/zammada yo‘g‘on, kasrada ingichka bo‘ladi.',
    drills: [
      { arabic: 'قُلْ هُوَ اللَّهُ', reading: 'qul huvallohu', note: 'Yo‘g‘on' },
      { arabic: 'عَبْدُ اللَّهِ', reading: '‘abdullohi', note: 'Yo‘g‘on' },
      { arabic: 'بِسْمِ اللَّهِ', reading: 'bismillahi', note: 'Ingichka' },
      { arabic: 'لِلَّهِ', reading: 'lillahi', note: 'Ingichka' },
      { arabic: 'رَبِّ', reading: 'robbi', note: 'Ro yo‘g‘on' },
      { arabic: 'رُزِقُوا', reading: 'ruziquu', note: 'Ro yo‘g‘on' },
      { arabic: 'رِزْقًا', reading: 'rizqon', note: 'Ro ingichka' },
      { arabic: 'بِرَبِّ', reading: 'birobbi', note: 'Ro yo‘g‘on' },
      { arabic: 'الْقَارِعَةُ', reading: 'al-qoori‘atu', note: 'Ro ingichka' },
    ],
    tip: '«Alloh» lafzidagi Lam tovushini ikki holatda ham ravon va chiroyli 2 harakat mad bilan talaffuz qiling.',
  },
  {
    id: 'lesson-9',
    number: 9,
    title: 'Vaqf (to‘xtash) belgilari',
    subtitle: 'Oyat o‘rtasida qayerda to‘xtaladi?',
    summary:
      'Qur’on o‘qiyotganda nafas yetmasa yoki ma’no tugasa, maxsus vaqf belgilariga qarab to‘xtaladi yoki davom ettiriladi.',
    drills: [
      { arabic: 'مـ', reading: 'Vaqfi lozim', note: 'To‘xtash shart' },
      { arabic: 'لا', reading: 'To‘xtamaslik', note: 'Davom eting' },
      { arabic: 'ج', reading: 'Joiz', note: 'Ikki xil ham' },
      { arabic: 'قلى', reading: 'Vaqf avlo', note: 'To‘xtash afzal' },
      { arabic: 'صلى', reading: 'Vasl avlo', note: 'Ulab o‘qish' },
      { arabic: '∴ ∴', reading: 'Mu’onaqa', note: 'Birisida to‘xtang' },
    ],
    tip: 'Oyat oxirida to‘xtaganda oxirgi harf harakati tashlab, sukun bilan to‘xtaladi (fathatayn bundan mustasno).',
  },
  {
    id: 'lesson-10',
    number: 10,
    title: 'Amaliy tilovat',
    subtitle: 'Fotiha, Ixlos, Falaq va Nos',
    summary:
      'O‘rgangan barcha qoidalaringizni qisqa suralarda qo‘llang. Quyidagi namunalarni bosib ustoz tilovatini tinglab qaytaring.',
    drills: [
      { arabic: 'الْحَمْدُ لِلَّهِ', reading: 'Al-hamdu lillahi' },
      { arabic: 'قُلْ هُوَ اللَّهُ', reading: 'Qul huvallohu' },
      { arabic: 'رَبِّ الْفَلَقِ', reading: 'Robbil falaq' },
    ],
    tip: 'Har bir oyatni avval sekin, harakat va maxrajlarga e’tibor berib, so‘ngra qorining tilovatiga qo‘shilib takrorlang.',
    audioExamples: [
      {
        label: 'Fotiha surasi, 1-oyat',
        arabic: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
        reading: 'Bismillahir rohmanir rohiym',
        surah: 1,
        ayah: 1,
      },
      {
        label: 'Ixlos surasi, 1-oyat',
        arabic: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ',
        reading: 'Qul huvallohu ahad',
        surah: 112,
        ayah: 1,
      },
      {
        label: 'Falaq surasi, 1-oyat',
        arabic: 'قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ',
        reading: 'Qul a‘uzu birobbil falaq',
        surah: 113,
        ayah: 1,
      },
      {
        label: 'Nos surasi, 1-oyat',
        arabic: 'قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ',
        reading: 'Qul a‘uzu birobbin-naas',
        surah: 114,
        ayah: 1,
      },
    ],
  },
];

export const TAJVID_RULES: TajvidRule[] = [
  {
    id: 'makhraj',
    title: 'Maxrajlar (5 o‘rin)',
    badge: 'Asos',
    color: '#34D399',
    letters: ['ا', 'ع', 'ل', 'م', 'ن'],
    summary: 'Harflarning to‘g‘ri chiqish o‘rinlari',
    explanation:
      '28 arab harfi 5 asosiy hududdan chiqadi: 1) Og‘iz-bo‘shliq (Al-Javf — mad harflari), 2) Xalqum (Al-Halq — ء ه ع ح غ خ), 3) Til (Al-Lison — 18 harf), 4) Lablar (Ash-Shafaton — ف ب م و), 5) Burun bo‘shlig‘i (Al-Xayshum — g‘unna).',
    example: {
      label: 'Fotiha, 2-oyat',
      arabic: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ',
      reading: 'Al-hamdu lillahi robbil ‘aalamiyn',
      surah: 1,
      ayah: 2,
    },
  },
  {
    id: 'izhor',
    title: 'Izhor',
    badge: 'Aniq o‘qish',
    color: '#60A5FA',
    letters: ['ء', 'ه', 'ع', 'ح', 'غ', 'خ'],
    summary: 'Sukunli nun va tanvin aniq, g‘unnasiz o‘qiladi',
    explanation:
      'Sukunli نْ yoki tanvindan keyin 6 xalqum harfidan biri (ء ه ع ح غ خ) kelsa, «n» tovushi tiniq va cho‘zmasdan (g‘unnasiz) o‘qiladi.',
    example: {
      label: 'Quraysh, 4-oyat',
      arabic: 'وَءَامَنَهُم مِّنْ خَوْفٍ',
      reading: 'Va aamanahum min xovf («min» aniq o‘qiladi)',
      surah: 106,
      ayah: 4,
    },
  },
  {
    id: 'idgom',
    title: 'Idg‘om',
    badge: 'Qo‘shib o‘qish',
    color: '#A78BFA',
    letters: ['ي', 'ر', 'م', 'ل', 'و', 'ن'],
    summary: '«Yarmalun» harflariga kirgizib o‘qish',
    explanation:
      'Sukunli نْ yoki tanvindan keyin ي م و ن kelsa — g‘unna bilan qo‘shib; ر va ل kelsa — g‘unnasiz to‘liq qo‘shib o‘qiladi.',
    example: {
      label: 'Baqara, 5-oyat',
      arabic: 'هُدًى مِّن رَّبِّهِمْ',
      reading: 'Hudam-mir-robbihim',
      surah: 2,
      ayah: 5,
    },
  },
  {
    id: 'iqlob',
    title: 'Iqlob',
    badge: '«M» ga aylanish',
    color: '#F472B6',
    letters: ['ب'],
    summary: '«B» harfidan oldin «n» yashirin «m» ga aylanadi',
    explanation:
      'Sukunli نْ yoki tanvindan keyin ب harfi kelsa, «n» tovushi yumshoq «m» ga aylanadi va 2 harakat g‘unna bilan o‘qiladi.',
    example: {
      label: 'Bayyina, 4-oyat',
      arabic: 'مِنۢ بَعْدِ مَا جَآءَتْهُمُ',
      reading: 'Mim-ba‘di maa jaa’athumu',
      surah: 98,
      ayah: 4,
    },
  },
  {
    id: 'ixfo',
    title: 'Ixfo',
    badge: 'Yashirib o‘qish',
    color: '#FBBF24',
    letters: ['ت', 'ث', 'ج', 'د', 'ذ', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ف', 'ق', 'ك'],
    summary: '15 harfda izhor va idg‘om oralig‘ida o‘qiladi',
    explanation:
      'Qolgan 15 harfdan biri sukunli نْ yoki tanvindan keyin kelsa, «n» til uchini tekkizmasdan, burundan 2 harakat g‘unna bilan yashirin o‘qiladi.',
    example: {
      label: 'Mo‘un, 5-oyat',
      arabic: 'عَن صَلَاتِهِمْ سَاهُونَ',
      reading: '‘An-solaatihim saahuun',
      surah: 107,
      ayah: 5,
    },
  },
  {
    id: 'qalqala',
    title: 'Qalqala',
    badge: 'Tebratib o‘qish',
    color: '#34D399',
    letters: ['ق', 'ط', 'ب', 'ج', 'د'],
    summary: '«Qutbu jaddin» — sukunli holda aks-sado',
    explanation:
      'ق ط ب ج د harflari sukunli (yoki vaqf holatida) kelganda, maxrajida yengil silkitib/tebratib o‘qiladi.',
    example: {
      label: 'Ixlos, 1-oyat',
      arabic: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ',
      reading: 'Qul huvallohu ahad(d)',
      surah: 112,
      ayah: 1,
    },
  },
  {
    id: 'gunna',
    title: 'G‘unna',
    badge: '2 harakat dimoq',
    color: '#38BDF8',
    letters: ['نّ', 'مّ'],
    summary: 'Tashdidli nun va mimda burun tovushi',
    explanation:
      'Har qanday tashdidli نّ yoki مّ harfida tovush burun bo‘shlig‘ida (xayshumda) 2 harakat ushlab turiladi.',
    example: {
      label: 'Kavsar, 1-oyat',
      arabic: 'إِنَّآ أَعْطَيْنَٰكَ ٱلْكَوْثَرَ',
      reading: 'Innaa a‘toynaakal kavsar',
      surah: 108,
      ayah: 1,
    },
  },
  {
    id: 'tafxim',
    title: 'Tafxim (yo‘g‘on) va Mad',
    badge: '7 yo‘g‘on harf',
    color: '#E5B94C',
    letters: ['خ', 'ص', 'ض', 'غ', 'ط', 'ق', 'ظ'],
    summary: '«Xusso zog‘tin qiz» — doim yo‘g‘on harflar',
    explanation:
      'Bu 7 harf har doim til orqasini ko‘tarib yo‘g‘on o‘qiladi. Agar harfdan keyin hamza (ء) kelsa mad 4–5 harakat, tashdid kelsa 6 harakat cho‘ziladi.',
    example: {
      label: 'Fotiha, 7-oyat',
      arabic: 'وَلَا ٱلضَّآلِّينَ',
      reading: 'Va laz-zoooolliyn (6 harakat mad)',
      surah: 1,
      ayah: 7,
    },
  },
];

const QUIZ_POOL: MuallimQuizQuestion[] = [
  {
    id: 'q1',
    prompt: 'Bu qaysi arab harfi?',
    arabic: 'ح',
    options: ['Ha (mayin)', 'Xo', 'Jim', 'Ayn'],
    correctIndex: 0,
    explanation: '«ح» nuqtasiz mayin Ha — xalqum o‘rtasidan mayin havo bilan chiqadi.',
  },
  {
    id: 'q2',
    prompt: 'Bu so‘z qanday o‘qiladi?',
    arabic: 'قُلْ',
    options: ['qul', 'kal', 'qal', 'kul'],
    correctIndex: 0,
    explanation: '«قُ» yo‘g‘on «qu», «لْ» sukunli «l» → qul (aytgil).',
  },
  {
    id: 'q3',
    prompt: 'Qaysi harf chap tomondan ULANMAYDI?',
    options: ['د (Dol)', 'ب (Ba)', 'س (Sin)', 'م (Mim)'],
    correctIndex: 0,
    explanation: '6 ta ulanmaydigan harf: ا · د · ذ · ر · ز · و.',
  },
  {
    id: 'q4',
    prompt: 'Qalqala harflari nechta?',
    arabic: 'ق ط ب ج د',
    options: ['5 ta', '6 ta', '7 ta', '4 ta'],
    correctIndex: 0,
    explanation: 'Qalqala — 5 ta harf: ق ط ب ج د («Qutbu jaddin»).',
  },
  {
    id: 'q5',
    prompt: 'Bu belgi nimani anglatadi?',
    arabic: 'ـّ',
    options: ['Tashdid (ikkilantirish)', 'Sukun (to‘xtash)', 'Tanvin (n qo‘shish)', 'Kasra (i)'],
    correctIndex: 0,
    explanation: 'Tashdid harfni ikki marta (biri sukunli, biri harakatli) bosib o‘qishni bildiradi.',
  },
  {
    id: 'q6',
    prompt: 'Sukunli نْ dan keyin «ع» kelsa, bu qaysi qoida?',
    arabic: 'مِنْ عِلْمٍ',
    options: ['Izhor', 'Iqlob', 'Idg‘om', 'Ixfo'],
    correctIndex: 0,
    explanation: '«ع» xalqum harfi bo‘lgani uchun «n» aniq (Izhor) o‘qiladi.',
  },
  {
    id: 'q7',
    prompt: 'Qaysi harf doim YO‘G‘ON (Tafxim) o‘qiladi?',
    options: ['ص (Sod)', 'س (Sin)', 'ت (Ta)', 'ذ (Zol)'],
    correctIndex: 0,
    explanation: '7 ta yo‘g‘on harf: خ ص ض غ ط ق ظ.',
  },
  {
    id: 'q8',
    prompt: '«الشَّمْسُ» so‘zida Lam qanday o‘qiladi?',
    arabic: 'الشَّمْسُ',
    options: ['O‘qilmaydi (Shamsiy)', 'Aniq o‘qiladi (Qamariy)', 'G‘unna bilan', 'Qalqala bilan'],
    correctIndex: 0,
    explanation: 'Shamsiy harflarda (ش) «ال» dagi Lam o‘qilmaydi, keyingi harf tashdid bilan o‘qiladi.',
  },
  {
    id: 'q9',
    prompt: 'Vaqf belgilarida «مـ» nimani bildiradi?',
    arabic: 'مـ',
    options: ['To‘xtash shart (Vaqfi lozim)', 'To‘xtamaslik kerak', 'Ikki xil ham mumkin', 'Ulab o‘qish afzal'],
    correctIndex: 0,
    explanation: '«مـ» belgisi — ma’no buzilmasligi uchun to‘xtash shart (Vaqfi lozim).',
  },
  {
    id: 'q10',
    prompt: 'Iqlob qoidasi qaysi harfga tegishli?',
    arabic: 'نْ + ...',
    options: ['ب (Ba)', 'ر (Ro)', 'ل (Lam)', 'م (Mim)'],
    correctIndex: 0,
    explanation: 'Sukunli نْ yoki tanvindan keyin faqat «ب» kelsa «m» ga aylanib Iqlob bo‘ladi.',
  },
  {
    id: 'q11',
    prompt: '«بِسْمِ اللَّهِ» da «Alloh» lafzi qanday o‘qiladi?',
    arabic: 'بِسْمِ اللَّهِ',
    options: ['Ingichka (kasradan keyin)', 'Yo‘g‘on', 'Qalqala bilan', 'Mad siz'],
    correctIndex: 0,
    explanation: '«الله» lafzidan oldin kasra (بِسْمِ) kelsa, Lam ingichka o‘qiladi.',
  },
  {
    id: 'q12',
    prompt: 'Bu qaysi arab harfi?',
    arabic: 'ض',
    options: ['Zod', 'Sod', 'To', 'Zo'],
    correctIndex: 0,
    explanation: '«ض» — bir nuqtali yo‘g‘on Zod harfi.',
  },
];

export function generateMuallimQuiz(count = 10): MuallimQuizQuestion[] {
  const pool = [...QUIZ_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length)).map((q) => {
    const correctText = q.options[q.correctIndex];
    const shuffled = [...q.options];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return {
      ...q,
      options: shuffled,
      correctIndex: shuffled.indexOf(correctText),
    };
  });
}
