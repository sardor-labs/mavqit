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

export type MuallimQuizMode = 'all' | 'letters' | 'lessons' | 'tajvid';

export interface MuallimQuizQuestion {
  id: string;
  category: 'letters' | 'lessons' | 'tajvid';
  prompt: string;
  arabic?: string;
  letterAudioId?: string;
  letterKey?: string;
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
      { arabic: 'تَ', reading: 'ta', note: 'Fatha' },
      { arabic: 'تِ', reading: 'ti', note: 'Kasra' },
      { arabic: 'تُ', reading: 'tu', note: 'Zamma' },
      { arabic: 'قَ', reading: 'qo', note: 'Yo‘g‘on' },
      { arabic: 'قِ', reading: 'qi', note: 'Kasra' },
      { arabic: 'قُ', reading: 'qu', note: 'Zamma' },
      { arabic: 'صَ', reading: 'so', note: 'Yo‘g‘on' },
      { arabic: 'طُ', reading: 'tu', note: 'Yo‘g‘on' },
      { arabic: 'خَ', reading: 'xo', note: 'Yo‘g‘on' },
      { arabic: 'كَتَبَ', reading: 'kataba', note: 'Yozdi' },
      { arabic: 'عَلِمَ', reading: '‘alima', note: 'Bildi' },
      { arabic: 'خُلِقَ', reading: 'xuliqo', note: 'Yaratildi' },
      { arabic: 'ذَهَبَ', reading: 'zahaba', note: 'Ketdi' },
      { arabic: 'جَعَلَ', reading: 'ja‘ala', note: 'Qildi' },
      { arabic: 'غَفَرَ', reading: 'g‘ofaro', note: 'Kechirdi' },
    ],
    tip: 'Harakatlarni cho‘zmasdan, bir zarba (1 harakat) uzunligida aniq va qisqa talaffuz qiling. Yo‘g‘on harflarda (خ ص ض غ ط ق ظ) fatha «o» ga yaqin o‘qiladi.',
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
      { arabic: 'أَرَادَ', reading: 'arooda' },
      { arabic: 'دُورٌ', reading: 'duurun' },
      { arabic: 'وُجِدَ', reading: 'vujida' },
      { arabic: 'نَظَرَ', reading: 'nazoro' },
      { arabic: 'عَبَدَ', reading: '‘abada' },
      { arabic: 'قَدَرَ', reading: 'qodaro' },
      { arabic: 'رَزَقَ', reading: 'rozaqo' },
      { arabic: 'ذَكَرَ', reading: 'zakaro' },
      { arabic: 'سَجَدَ', reading: 'sajada' },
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
      { arabic: 'أَقْ', reading: 'aq', note: 'Qalqala' },
      { arabic: 'أَطْ', reading: 'at', note: 'Qalqala' },
      { arabic: 'مِنْ', reading: 'min' },
      { arabic: 'عَنْ', reading: '‘an' },
      { arabic: 'قُلْ', reading: 'qul' },
      { arabic: 'بَلْ', reading: 'bal' },
      { arabic: 'كَمْ', reading: 'kam' },
      { arabic: 'لَمْ', reading: 'lam' },
      { arabic: 'بِسْمِ', reading: 'bismi' },
      { arabic: 'الْحَمْدُ', reading: 'al-hamdu' },
      { arabic: 'يَعْلَمُ', reading: 'ya‘lamu' },
      { arabic: 'يَخْرُجُ', reading: 'yaxruju' },
      { arabic: 'تَطْهِيْرًا', reading: 'tathiiro' },
      { arabic: 'مَسْجِدٌ', reading: 'masjidun' },
      { arabic: 'أَنْعَمْتَ', reading: 'an‘amta' },
    ],
    tip: 'Sukunli harfni o‘qiyotganda unga qo‘shimcha «i» yoki «a» qo‘shib yubormang — faqat 5 qalqala harfi (ق ط ب ج د) yengil tebranadi.',
    audioExamples: [
      {
        label: 'Ixlos surasi, 3-oyat (sukunli misol)',
        arabic: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
        reading: 'Lam yalid va lam yuulad',
        surah: 112,
        ayah: 3,
      },
    ],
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
      { arabic: 'كَانَ', reading: 'kaana', note: 'Alif mad' },
      { arabic: 'مَالِكِ', reading: 'maaliki', note: 'Tik fatha' },
      { arabic: 'كِتَابٌ', reading: 'kitaabun', note: 'Alif mad' },
      { arabic: 'سَلَامٌ', reading: 'salaamun', note: 'Alif mad' },
      { arabic: 'قِيلَ', reading: 'qiila', note: 'Ya mad' },
      { arabic: 'فِيهَا', reading: 'fiihaa', note: 'Ya + Alif' },
      { arabic: 'كَرِيمٌ', reading: 'kariimun', note: 'Ya mad' },
      { arabic: 'رَحِيمٌ', reading: 'rohiimun', note: 'Ya mad' },
      { arabic: 'عَلِيمٌ', reading: '‘aliimun', note: 'Ya mad' },
      { arabic: 'يَقُولُ', reading: 'yaquulu', note: 'Vov mad' },
      { arabic: 'نُورٌ', reading: 'nuurun', note: 'Vov mad' },
      { arabic: 'سُورَةٌ', reading: 'suurotun', note: 'Vov mad' },
      { arabic: 'غَفُورٌ', reading: 'g‘ofuurun', note: 'Vov mad' },
      { arabic: 'قُلُوبٌ', reading: 'quluubun', note: 'Vov mad' },
      { arabic: 'نُوحِيهَا', reading: 'nuuhiihaa', note: 'Uchala mad' },
    ],
    tip: 'Tabiiy madni na juda qisqa, na juda uzun — barmoqni bir marta ochish/yopishdek 2 zarba cho‘zing.',
    audioExamples: [
      {
        label: 'Fotiha surasi, 4-oyat (mad misoli)',
        arabic: 'مَٰلِكِ يَوْمِ ٱلدِّينِ',
        reading: 'Maaliki yavmid-diyn',
        surah: 1,
        ayah: 4,
      },
    ],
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
      { arabic: 'تًا', reading: 'tan', note: 'Fathatayn' },
      { arabic: 'دٍ', reading: 'din', note: 'Kasratayn' },
      { arabic: 'مٌ', reading: 'mun', note: 'Zammatayn' },
      { arabic: 'أَحَدٌ', reading: 'ahadun' },
      { arabic: 'كِتَابًا', reading: 'kitaaban' },
      { arabic: 'لَهَبٍ', reading: 'lahabin' },
      { arabic: 'حَقٌّ', reading: 'haqqun' },
      { arabic: 'سَلَامٌ', reading: 'salaamun' },
      { arabic: 'يَوْمٍ', reading: 'yavmin' },
      { arabic: 'عَظِيمٌ', reading: '‘aziimun' },
      { arabic: 'رَحْمَةً', reading: 'rohmatan' },
      { arabic: 'حَسَنًا', reading: 'hasanan' },
      { arabic: 'عِلْمٍ', reading: '‘ilmin' },
    ],
    tip: 'Fathatayn (ـً) ustida to‘xtaganda «n» o‘rniga 2 harakat «a» (mad ivaz) cho‘zib to‘xtaladi. Masalan: حَسَنًا → hasanaa.',
    audioExamples: [
      {
        label: 'Ixlos surasi, 4-oyat (tanvin misoli)',
        arabic: 'وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ',
        reading: 'Va lam yakul-lahu kufuvan ahad',
        surah: 112,
        ayah: 4,
      },
    ],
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
      { arabic: 'الْجَنَّةِ', reading: 'al-jannati', note: 'G‘unna' },
      { arabic: 'مُحَمَّدٌ', reading: 'muhammadun' },
      { arabic: 'صَلَّى', reading: 'sollaa' },
      { arabic: 'سَلَّمَ', reading: 'sallama' },
      { arabic: 'يُحِبُّ', reading: 'yuhibbu' },
      { arabic: 'حَقُّ', reading: 'haqqu' },
      { arabic: 'أُمَّةً', reading: 'ummatan', note: 'G‘unna' },
    ],
    tip: 'Tashdidli نّ va مّ kelganda burundan 2 harakat g‘unna bilan ushlab turing.',
    audioExamples: [
      {
        label: 'Kavsar surasi, 1-oyat (g‘unna + tashdid)',
        arabic: 'إِنَّآ أَعْطَيْنَٰكَ ٱلْكَوْثَرَ',
        reading: 'Innaa a‘toynaakal kavsar',
        surah: 108,
        ayah: 1,
      },
    ],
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
      { arabic: 'الْكِتَابُ', reading: 'al-kitaabu', note: 'Qamariy' },
      { arabic: 'الْفَلَقِ', reading: 'al-falaqi', note: 'Qamariy' },
      { arabic: 'الْعَالَمِينَ', reading: 'al-‘aalamiina', note: 'Qamariy' },
      { arabic: 'الْمُلْكُ', reading: 'al-mulku', note: 'Qamariy' },
      { arabic: 'الْهُدَى', reading: 'al-hudaa', note: 'Qamariy' },
      { arabic: 'الشَّمْسُ', reading: 'ash-shamsu', note: 'Shamsiy' },
      { arabic: 'الرَّحْمَٰنِ', reading: 'ar-rohmaani', note: 'Shamsiy' },
      { arabic: 'النَّاسُ', reading: 'an-naasu', note: 'Shamsiy' },
      { arabic: 'الصَّلَاةُ', reading: 'as-solaatu', note: 'Shamsiy' },
      { arabic: 'الدِّينِ', reading: 'ad-diini', note: 'Shamsiy' },
      { arabic: 'السَّمَاءُ', reading: 'as-samaa’u', note: 'Shamsiy' },
      { arabic: 'الطَّارِقُ', reading: 'at-tooriqu', note: 'Shamsiy' },
      { arabic: 'اللَّيْلُ', reading: 'al-laylu', note: 'Shamsiy' },
    ],
    tip: 'Oson belgi: Qur’onda «Lam» ustida sukun bo‘lsa — Qamariy; keyingi harf ustida tashdid bo‘lsa — Shamsiy.',
    audioExamples: [
      {
        label: 'Shams surasi, 1-oyat (Shamsiy)',
        arabic: 'وَٱلشَّمْسِ وَضُحَىٰهَا',
        reading: 'Vash-shamsi va zuhaahaa',
        surah: 91,
        ayah: 1,
      },
    ],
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
      { arabic: 'رَسُولُ اللَّهِ', reading: 'rosuulullohi', note: 'Yo‘g‘on' },
      { arabic: 'إِنَّ اللَّهَ', reading: 'innalloha', note: 'Yo‘g‘on' },
      { arabic: 'بِسْمِ اللَّهِ', reading: 'bismillahi', note: 'Ingichka' },
      { arabic: 'لِلَّهِ', reading: 'lillahi', note: 'Ingichka' },
      { arabic: 'بِإِذْنِ اللَّهِ', reading: 'bi-iznillahi', note: 'Ingichka' },
      { arabic: 'دِينِ اللَّهِ', reading: 'diinillahi', note: 'Ingichka' },
      { arabic: 'رَبِّ', reading: 'robbi', note: 'Ro yo‘g‘on' },
      { arabic: 'رُزِقُوا', reading: 'ruziquu', note: 'Ro yo‘g‘on' },
      { arabic: 'بِرَبِّ', reading: 'birobbi', note: 'Ro yo‘g‘on' },
      { arabic: 'أَرْضٌ', reading: 'arzun', note: 'Ro yo‘g‘on' },
      { arabic: 'رِزْقًا', reading: 'rizqon', note: 'Ro ingichka' },
      { arabic: 'الْقَارِعَةُ', reading: 'al-qoori‘atu', note: 'Ro ingichka' },
      { arabic: 'مَرْيَمُ', reading: 'maryamu', note: 'Ro yo‘g‘on' },
      { arabic: 'فِرْعَوْنَ', reading: 'fir‘avna', note: 'Ro ingichka' },
    ],
    tip: '«Alloh» lafzidagi Lam tovushini ikki holatda ham ravon va chiroyli 2 harakat mad bilan talaffuz qiling.',
    audioExamples: [
      {
        label: 'Fotiha surasi, 1-oyat (bismillahi — ingichka)',
        arabic: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
        reading: 'Bismillahir rohmanir rohiym',
        surah: 1,
        ayah: 1,
      },
    ],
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
      { arabic: 'ط', reading: 'Vaqfi mutlaq', note: 'To‘xtash yaxshi' },
      { arabic: 'ز', reading: 'Mujavvaz', note: 'Ulab o‘qish' },
      { arabic: 'س', reading: 'Sakta', note: 'Nafas olmasdan' },
      { arabic: 'أَحَدٌ ۝', reading: 'ahad', note: 'Sukun bilan' },
      { arabic: 'رَحِيمًا ۝', reading: 'rohiimaa', note: 'Mad ivaz (2h)' },
      { arabic: 'صَلَاةً ۝', reading: 'solaah', note: 'Ta marbuta → h' },
    ],
    tip: 'Oyat oxirida to‘xtaganda oxirgi harf harakati tashlab, sukun bilan to‘xtaladi; ة (ta marbuta) «h», fathatayn (ـً) esa 2 harakat «a» ga aylanadi.',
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
      { arabic: 'رَبِّ الْعَالَمِينَ', reading: 'Robbil ‘aalamiyn' },
      { arabic: 'مَالِكِ يَوْمِ الدِّينِ', reading: 'Maaliki yavmid-diyn' },
      { arabic: 'إِيَّاكَ نَعْبُدُ', reading: 'Iyyaaka na‘budu' },
      { arabic: 'قُلْ هُوَ اللَّهُ', reading: 'Qul huvallohu' },
      { arabic: 'اللَّهُ الصَّمَدُ', reading: 'Allohus-somad' },
      { arabic: 'رَبِّ الْفَلَقِ', reading: 'Robbil falaq' },
      { arabic: 'مِنْ شَرِّ مَا خَلَقَ', reading: 'Min sharri maa xolaq' },
      { arabic: 'رَبِّ النَّاسِ', reading: 'Robbin-naas' },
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
        label: 'Fotiha surasi, 5-oyat',
        arabic: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
        reading: 'Iyyaaka na‘budu va iyyaaka nasta‘iyn',
        surah: 1,
        ayah: 5,
      },
      {
        label: 'Ixlos surasi, 1-oyat',
        arabic: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ',
        reading: 'Qul huvallohu ahad',
        surah: 112,
        ayah: 1,
      },
      {
        label: 'Ixlos surasi, 2-oyat',
        arabic: 'ٱللَّهُ ٱلصَّمَدُ',
        reading: 'Allohus-somad',
        surah: 112,
        ayah: 2,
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

const RULE_QUIZ_POOL: MuallimQuizQuestion[] = [
  // Lessons questions
  {
    id: 'ls-1',
    category: 'lessons',
    prompt: 'Fatha (ـَ) belgisi oddiy harflarda qanday unli beradi?',
    arabic: 'بَ · تَ · مَ',
    options: ['Qisqa «a»', 'Qisqa «i»', 'Qisqa «u»', 'Cho‘ziq «aa»'],
    correctIndex: 0,
    explanation: 'Fatha (ـَ) ustidagi qisqa chiziq bo‘lib, oddiy harflarda «a», yo‘g‘on harflarda «o» tovushini beradi.',
  },
  {
    id: 'ls-2',
    category: 'lessons',
    prompt: 'Bu so‘z qanday o‘qiladi?',
    arabic: 'كَتَبَ',
    options: ['kataba', 'kutiba', 'kitaaba', 'katiba'],
    correctIndex: 0,
    explanation: 'Uchala harfda ham fatha bor: ka-ta-ba (yozdi).',
  },
  {
    id: 'ls-3',
    category: 'lessons',
    prompt: 'Bu so‘z qanday o‘qiladi?',
    arabic: 'خُلِقَ',
    options: ['xuliqo', 'xolaqo', 'xaliqu', 'xuliqa'],
    correctIndex: 0,
    explanation: 'خُ (xu) + لِ (li) + قَ (yo‘g‘on qo) → xuliqo (yaratildi).',
  },
  {
    id: 'ls-4',
    category: 'lessons',
    prompt: 'Qaysi harf chap tomondan ULANMAYDI?',
    options: ['د (Dol)', 'ب (Ba)', 'س (Sin)', 'م (Mim)'],
    correctIndex: 0,
    explanation: '6 ta ulanmaydigan harf: ا · د · ذ · ر · ز · و.',
  },
  {
    id: 'ls-5',
    category: 'lessons',
    prompt: 'Chap tomondan ulanmaydigan harflar nechta?',
    arabic: 'ا د ذ ر ز و',
    options: ['6 ta', '5 ta', '7 ta', '8 ta'],
    correctIndex: 0,
    explanation: 'Ular 6 ta: Alif, Dol, Zol, Ro, Za, Vov («Ad-duruz»).',
  },
  {
    id: 'ls-6',
    category: 'lessons',
    prompt: 'Bu so‘zda qaysi harflar o‘zidan keyingisiga ulanmaydi?',
    arabic: 'دَرَسَ',
    options: ['د va ر', 'Faqat س', 'Faqat د', 'Barchasi ulanadi'],
    correctIndex: 0,
    explanation: 'د (Dol) va ر (Ro) ikkalasi ham chap tomondan ulanmaydi.',
  },
  {
    id: 'ls-7',
    category: 'lessons',
    prompt: 'Bu so‘z qanday o‘qiladi?',
    arabic: 'قُلْ',
    options: ['qul', 'kal', 'qal', 'kul'],
    correctIndex: 0,
    explanation: '«قُ» yo‘g‘on «qu», «لْ» sukunli «l» → qul (aytgil).',
  },
  {
    id: 'ls-8',
    category: 'lessons',
    prompt: 'Sukun (ـْ) belgisi nimani bildiradi?',
    arabic: 'أَمْ · مِنْ',
    options: ['Harf unlisiz, bog‘lab o‘qiladi', 'Harf ikki marta o‘qiladi', 'Harf 2 zarba cho‘ziladi', 'Oxiriga «n» qo‘shiladi'],
    correctIndex: 0,
    explanation: 'Sukun harfda unli yo‘qligini bildiradi — oldingi harakatli harfga qo‘shib o‘qiladi.',
  },
  {
    id: 'ls-9',
    category: 'lessons',
    prompt: 'Tabiiy mad (ـَا / ـِي / ـُو) necha harakat cho‘ziladi?',
    arabic: 'قَالَ · قِيلَ · يَقُولُ',
    options: ['2 harakat', '1 harakat', '4 harakat', '6 harakat'],
    correctIndex: 0,
    explanation: 'Tabiiy mad barmoqni bir marta ochish/yopishdek 2 harakat cho‘ziladi.',
  },
  {
    id: 'ls-10',
    category: 'lessons',
    prompt: '«كَرِيمٌ» so‘zida qaysi mad harfi bor?',
    arabic: 'كَرِيمٌ',
    options: ['Ya (ـِي)', 'Alif (ـَا)', 'Vov (ـُو)', 'Mad yo‘q'],
    correctIndex: 0,
    explanation: 'Kasradan (رِ) keyin sukunli Ya (ي) kelgani uchun «rii» 2 harakat cho‘ziladi.',
  },
  {
    id: 'ls-11',
    category: 'lessons',
    prompt: 'Tanvin (ـً ـٍ ـٌ) so‘z oxiriga qaysi tovushni qo‘shadi?',
    arabic: 'أَحَدٌ · كِتَابًا',
    options: ['«n» tovushini', '«m» tovushini', '«h» tovushini', '«l» tovushini'],
    correctIndex: 0,
    explanation: 'Tanvin oxiriga sukunli «n» qo‘shadi: an, in, un.',
  },
  {
    id: 'ls-12',
    category: 'lessons',
    prompt: 'Fathatayn (ـً) ustida to‘xtaganda qanday o‘qiladi?',
    arabic: 'رَحِيمًا ۝',
    options: ['2 harakat «a» (mad ivaz)', '«n» bilan to‘xtaladi', 'Sukun bilan «m»', 'Ikkilantirib'],
    correctIndex: 0,
    explanation: 'Fathataynda to‘xtaganda «n» tashlab, 2 harakat «a» cho‘ziladi: rohiimaa.',
  },
  {
    id: 'ls-13',
    category: 'lessons',
    prompt: 'Bu belgi nimani anglatadi?',
    arabic: 'ـّ',
    options: ['Tashdid (ikkilantirish)', 'Sukun (to‘xtash)', 'Tanvin (n qo‘shish)', 'Kasra (i)'],
    correctIndex: 0,
    explanation: 'Tashdid harfni ikki marta (biri sukunli, biri harakatli) bosib o‘qishni bildiradi.',
  },
  {
    id: 'ls-14',
    category: 'lessons',
    prompt: '«الشَّمْسُ» so‘zida Lam qanday o‘qiladi?',
    arabic: 'الشَّمْسُ',
    options: ['O‘qilmaydi (Shamsiy)', 'Aniq o‘qiladi (Qamariy)', 'G‘unna bilan', 'Qalqala bilan'],
    correctIndex: 0,
    explanation: 'Shamsiy harflarda (ش) «ال» dagi Lam o‘qilmaydi, keyingi harf tashdid bilan o‘qiladi.',
  },
  {
    id: 'ls-15',
    category: 'lessons',
    prompt: '«الْقَمَرُ» so‘zida Lam qanday o‘qiladi?',
    arabic: 'الْقَمَرُ',
    options: ['Aniq o‘qiladi (Qamariy)', 'O‘qilmaydi (Shamsiy)', 'Cho‘zib o‘qiladi', 'Qalqala bilan'],
    correctIndex: 0,
    explanation: 'Lam ustida sukun bo‘lgani uchun «al-qomaru» deb aniq o‘qiladi (Qamariy).',
  },
  {
    id: 'ls-16',
    category: 'lessons',
    prompt: '«بِسْمِ اللَّهِ» da «Alloh» lafzi qanday o‘qiladi?',
    arabic: 'بِسْمِ اللَّهِ',
    options: ['Ingichka (kasradan keyin)', 'Yo‘g‘on', 'Qalqala bilan', 'Mad siz'],
    correctIndex: 0,
    explanation: '«الله» lafzidan oldin kasra (بِسْمِ) kelsa, Lam ingichka o‘qiladi.',
  },
  {
    id: 'ls-17',
    category: 'lessons',
    prompt: '«عَبْدُ اللَّهِ» da «Alloh» lafzi qanday o‘qiladi?',
    arabic: 'عَبْدُ اللَّهِ',
    options: ['Yo‘g‘on (zammadan keyin)', 'Ingichka', 'G‘unna bilan', 'Sukun bilan'],
    correctIndex: 0,
    explanation: '«الله» lafzidan oldin fatha yoki zamma (عَبْدُ) kelsa, Lam yo‘g‘on o‘qiladi.',
  },
  {
    id: 'ls-18',
    category: 'lessons',
    prompt: 'Vaqf belgilarida «مـ» nimani bildiradi?',
    arabic: 'مـ',
    options: ['To‘xtash shart (Vaqfi lozim)', 'To‘xtamaslik kerak', 'Ikki xil ham mumkin', 'Ulab o‘qish afzal'],
    correctIndex: 0,
    explanation: '«مـ» belgisi — ma’no buzilmasligi uchun to‘xtash shart (Vaqfi lozim).',
  },
  {
    id: 'ls-19',
    category: 'lessons',
    prompt: 'Vaqf belgilarida «لا» nimani bildiradi?',
    arabic: 'لا',
    options: ['To‘xtamaslik (davom etish)', 'To‘xtash shart', 'Nafas olmasdan to‘xtash', 'Birisida to‘xtash'],
    correctIndex: 0,
    explanation: '«لا» belgisi kelganda ma’no tugamagan — to‘xtamasdan davom ettiriladi.',
  },
  {
    id: 'ls-20',
    category: 'lessons',
    prompt: 'Vaqf belgilarida «ج» nimani anglatadi?',
    arabic: 'ج',
    options: ['Joiz (to‘xtash ham, davom ham mumkin)', 'To‘xtash shart', 'To‘xtash mumkin emas', 'Sakta'],
    correctIndex: 0,
    explanation: '«ج» (Joiz) — to‘xtash ham, ulab o‘qish ham birdek joiz.',
  },
  {
    id: 'ls-21',
    category: 'lessons',
    prompt: '«قلى» va «صلى» dan qaysi birida TO‘XTASH afzal?',
    arabic: 'قلى · صلى',
    options: ['قلى (Vaqf avlo)', 'صلى (Vasl avlo)', 'Ikkisida ham shart', 'Ikkisida ham mumkin emas'],
    correctIndex: 0,
    explanation: '«قلى» — to‘xtash afzal (Vaqf avlo); «صلى» — ulab o‘qish afzal (Vasl avlo).',
  },
  {
    id: 'ls-22',
    category: 'lessons',
    prompt: 'Ro (ر) harfi kasra bilan kelsa qanday o‘qiladi?',
    arabic: 'رِزْقًا',
    options: ['Ingichka (Tarqiq)', 'Yo‘g‘on (Tafxim)', 'Qalqala bilan', 'G‘unna bilan'],
    correctIndex: 0,
    explanation: 'Ro harfi fatha/zammada yo‘g‘on, kasrada (رِ) esa ingichka o‘qiladi.',
  },

  // Tajvid questions
  {
    id: 'tj-1',
    category: 'tajvid',
    prompt: 'Qalqala harflari nechta?',
    arabic: 'ق ط ب ج د',
    options: ['5 ta', '6 ta', '7 ta', '4 ta'],
    correctIndex: 0,
    explanation: 'Qalqala — 5 ta harf: ق ط ب ج د («Qutbu jaddin»).',
  },
  {
    id: 'tj-2',
    category: 'tajvid',
    prompt: 'Qalqala qoidasi qachon ishlaydi?',
    arabic: 'أَحَدْ · يَلِدْ',
    options: ['Harf sukunli yoki vaqfda bo‘lsa', 'Faqat fathada', 'Faqat tashdidda', 'Faqat boshida'],
    correctIndex: 0,
    explanation: 'Qalqala harflari sukunli kelganda (yoki oxirida to‘xtaganda) yengil tebratib o‘qiladi.',
  },
  {
    id: 'tj-3',
    category: 'tajvid',
    prompt: 'Sukunli نْ dan keyin «ع» kelsa, bu qaysi qoida?',
    arabic: 'مِنْ عِلْمٍ',
    options: ['Izhor', 'Iqlob', 'Idg‘om', 'Ixfo'],
    correctIndex: 0,
    explanation: '«ع» xalqum harfi bo‘lgani uchun «n» aniq, g‘unnasiz (Izhor) o‘qiladi.',
  },
  {
    id: 'tj-4',
    category: 'tajvid',
    prompt: 'Izhor harflari qayerdan chiqadi?',
    arabic: 'ء ه ع ح غ خ',
    options: ['Xalqumdan (6 harf)', 'Lablardan (4 harf)', 'Til uchidan (5 harf)', 'Burundan (2 harf)'],
    correctIndex: 0,
    explanation: 'Izhorning 6 harfi (ء ه ع ح غ خ) — barchasi xalqum harflari.',
  },
  {
    id: 'tj-5',
    category: 'tajvid',
    prompt: 'Iqlob qoidasi qaysi harfga tegishli?',
    arabic: 'نْ + ...',
    options: ['ب (Ba)', 'ر (Ro)', 'ل (Lam)', 'م (Mim)'],
    correctIndex: 0,
    explanation: 'Sukunli نْ yoki tanvindan keyin faqat «ب» kelsa «m» ga aylanib Iqlob bo‘ladi.',
  },
  {
    id: 'tj-6',
    category: 'tajvid',
    prompt: '«مِنْ بَعْدِ» qanday o‘qiladi?',
    arabic: 'مِنۢ بَعْدِ',
    options: ['mim-ba‘di (Iqlob)', 'min-ba‘di (Izhor)', 'mi-ba‘di (Idg‘om)', 'miv-ba‘di'],
    correctIndex: 0,
    explanation: 'نْ dan keyin ب kelgani uchun «n» yumshoq «m» ga aylanadi va 2 harakat g‘unna qilinadi.',
  },
  {
    id: 'tj-7',
    category: 'tajvid',
    prompt: 'Idg‘om (Yarmalun) harflari nechta?',
    arabic: 'ي ر م ل و ن',
    options: ['6 ta', '5 ta', '15 ta', '7 ta'],
    correctIndex: 0,
    explanation: 'Idg‘om — 6 harf (ي ر م ل و ن): ي م و ن g‘unnali, ر ل g‘unnasiz.',
  },
  {
    id: 'tj-8',
    category: 'tajvid',
    prompt: 'Qaysi 2 Idg‘om harfi g‘unnasiz qo‘shib o‘qiladi?',
    arabic: 'ي ر م ل و ن',
    options: ['ر va ل', 'ي va و', 'م va ن', 'ن va ل'],
    correctIndex: 0,
    explanation: 'Sukunli نْ dan keyin ر yoki ل kelsa, to‘liq va g‘unnasiz qo‘shib o‘qiladi.',
  },
  {
    id: 'tj-9',
    category: 'tajvid',
    prompt: 'Ixfo harflari nechta?',
    options: ['15 ta', '6 ta', '5 ta', '7 ta'],
    correctIndex: 0,
    explanation: 'Izhor (6), Idg‘om (6) va Iqlob (1) dan qolgan 15 harf — Ixfo harflari.',
  },
  {
    id: 'tj-10',
    category: 'tajvid',
    prompt: '«عَنْ صَلَاتِهِمْ» da qaysi qoida bor?',
    arabic: 'عَن صَلَاتِهِمْ',
    options: ['Ixfo (yashirib o‘qish)', 'Izhor', 'Iqlob', 'Qalqala'],
    correctIndex: 0,
    explanation: 'نْ dan keyin ص (Ixfo harfi) kelgani uchun burundan yashirib 2 harakat g‘unna bilan o‘qiladi.',
  },
  {
    id: 'tj-11',
    category: 'tajvid',
    prompt: 'Qaysi harf doim YO‘G‘ON (Tafxim) o‘qiladi?',
    options: ['ص (Sod)', 'س (Sin)', 'ت (Ta)', 'ذ (Zol)'],
    correctIndex: 0,
    explanation: '7 ta yo‘g‘on harf: خ ص ض غ ط ق ظ («Xusso zog‘tin qiz»).',
  },
  {
    id: 'tj-12',
    category: 'tajvid',
    prompt: 'G‘unna (burun tovushi) qaysi harflarda 2 harakat ushlab turiladi?',
    arabic: 'إِنَّ · ثُمَّ',
    options: ['Tashdidli نّ va مّ', 'Har qanday ر va ل', 'Faqat ق va ط', 'Faqat ا va و'],
    correctIndex: 0,
    explanation: 'Tashdidli نّ va مّ kelganda xayshumdan (burun bo‘shlig‘idan) 2 harakat g‘unna qilinadi.',
  },
  {
    id: 'tj-13',
    category: 'tajvid',
    prompt: '«وَلَا الضَّآلِّينَ» da mad necha harakat cho‘ziladi?',
    arabic: 'وَلَا ٱلضَّآلِّينَ',
    options: ['6 harakat (Mad lozim)', '2 harakat', '1 harakat', 'Cho‘zilmaydi'],
    correctIndex: 0,
    explanation: 'Mad harfidan keyin tashdid (لّ) kelgani uchun Mad lozim 6 harakat cho‘ziladi.',
  },
  {
    id: 'tj-14',
    category: 'tajvid',
    prompt: '28 arab harfi nechta asosiy maxraj hududidan chiqadi?',
    options: ['5 ta hudud', '3 ta hudud', '7 ta hudud', '10 ta hudud'],
    correctIndex: 0,
    explanation: '5 asosiy hudud: Bo‘shliq (Al-Javf), Xalqum, Til, Lablar va Burun (Al-Xayshum).',
  },
];

function shuffleArray<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pickDistractors<T>(
  pool: T[],
  exclude: T,
  count: number,
  keyFn: (item: T) => string
): T[] {
  const used = new Set<string>([keyFn(exclude)]);
  const candidates = shuffleArray(pool);
  const out: T[] = [];
  for (const c of candidates) {
    const k = keyFn(c);
    if (used.has(k)) continue;
    used.add(k);
    out.push(c);
    if (out.length >= count) break;
  }
  return out;
}

function buildDynamicLetterQuestions(): MuallimQuizQuestion[] {
  const generated: MuallimQuizQuestion[] = [];
  const formLabels: Array<{ key: 'initial' | 'medial' | 'final'; name: string }> = [
    { key: 'initial', name: 'boshida' },
    { key: 'medial', name: 'o‘rtasida' },
    { key: 'final', name: 'oxirida' },
  ];
  const harakatTypes: Array<{
    key: 'fatha' | 'kasra' | 'zamma';
    idx: number;
    label: string;
  }> = [
    { key: 'fatha', idx: 0, label: 'Fatha' },
    { key: 'kasra', idx: 1, label: 'Kasra' },
    { key: 'zamma', idx: 2, label: 'Zamma' },
  ];
  const makhrajChoices: MakhrajGroup[] = ['Bo‘shliq', 'Xalqum', 'Til', 'Lablar'];

  for (const letter of ARABIC_LETTERS) {
    const distractors = pickDistractors(ARABIC_LETTERS, letter, 3, (l) => l.name);

    // 1. Isolated glyph -> name
    generated.push({
      id: `dl-iso-${letter.id}`,
      category: 'letters',
      letterKey: letter.id,
      prompt: 'Bu qaysi arab harfi?',
      arabic: letter.arabic,
      options: [letter.name, ...distractors.map((d) => d.name)],
      correctIndex: 0,
      explanation: `«${letter.arabic}» — ${letter.name} (${letter.makhrajGroup} maxraji).`,
    });

    // 2. Audio listening -> name
    generated.push({
      id: `dl-aud-${letter.id}`,
      category: 'letters',
      letterKey: letter.id,
      letterAudioId: letter.id,
      prompt: 'Ovozni tinglang: bu qaysi harf?',
      options: [letter.name, ...distractors.map((d) => d.name)],
      correctIndex: 0,
      explanation: `To‘g‘ri javob: ${letter.name} (${letter.arabic}).`,
    });

    // 3. Random positional form -> name
    const fMeta = formLabels[Math.floor(Math.random() * formLabels.length)];
    generated.push({
      id: `dl-frm-${letter.id}`,
      category: 'letters',
      letterKey: letter.id,
      prompt: `So‘z ${fMeta.name} yozilgan bu qaysi harf?`,
      arabic: letter[fMeta.key],
      options: [letter.name, ...distractors.map((d) => d.name)],
      correctIndex: 0,
      explanation: `«${letter[fMeta.key]}» — ${letter.name} (${letter.arabic}) harfining ${fMeta.name} yozilish shakli.`,
    });

    // 4. Letter name -> Arabic glyph
    generated.push({
      id: `dl-gly-${letter.id}`,
      category: 'letters',
      letterKey: letter.id,
      prompt: `«${letter.name}» harfi qaysi?`,
      options: [letter.arabic, ...distractors.map((d) => d.arabic)],
      correctIndex: 0,
      explanation: `${letter.name} harfi — «${letter.arabic}». Misol: ${letter.example.arabic} (${letter.example.reading}).`,
    });

    // 5. Harakat reading (skip Alif because it takes hamza)
    if (letter.id !== 'alif') {
      const parts = letter.harakat.reading.split('·').map((s) => s.trim());
      if (parts.length >= 3) {
        const hMeta = harakatTypes[Math.floor(Math.random() * harakatTypes.length)];
        const correctRead = parts[hMeta.idx];
        const otherReads = parts.filter((_, i) => i !== hMeta.idx);
        const extra = `${parts[0]}n`;
        const opts = Array.from(new Set([correctRead, ...otherReads, extra])).slice(0, 4);
        if (opts.length === 4) {
          generated.push({
            id: `dl-hrk-${letter.id}`,
            category: 'letters',
            letterKey: letter.id,
            prompt: `${hMeta.label} bilan bu harf qanday o‘qiladi?`,
            arabic: letter.harakat[hMeta.key],
            options: opts,
            correctIndex: 0,
            explanation: `«${letter.harakat[hMeta.key]}» (${letter.name} + ${hMeta.label}) → «${correctRead}».`,
          });
        }
      }
    }

    // 6. Makhraj group (subset: Xalqum, Lablar, Bo'shliq + sample Til)
    if (letter.makhrajGroup !== 'Til' || letter.order % 4 === 0) {
      generated.push({
        id: `dl-mkh-${letter.id}`,
        category: 'letters',
        letterKey: letter.id,
        prompt: `«${letter.name}» harfi qaysi maxraj hududidan chiqadi?`,
        arabic: letter.arabic,
        options: [
          letter.makhrajGroup,
          ...makhrajChoices.filter((m) => m !== letter.makhrajGroup),
        ],
        correctIndex: 0,
        explanation: `${letter.name} (${letter.arabic}): ${letter.makhrajUz}`,
      });
    }
  }

  return generated;
}

export function generateMuallimQuiz(
  count = 10,
  mode: MuallimQuizMode = 'all'
): MuallimQuizQuestion[] {
  const letterPool = buildDynamicLetterQuestions();
  const lessonPool = RULE_QUIZ_POOL.filter((q) => q.category === 'lessons');
  const tajvidPool = RULE_QUIZ_POOL.filter((q) => q.category === 'tajvid');

  let candidates: MuallimQuizQuestion[];
  if (mode === 'letters') {
    candidates = shuffleArray(letterPool);
  } else if (mode === 'lessons') {
    candidates = shuffleArray(lessonPool);
  } else if (mode === 'tajvid') {
    candidates = shuffleArray(tajvidPool);
  } else {
    // Balanced mix across letters (incl. audio!), lessons, and tajvid
    const audioLetters = shuffleArray(letterPool.filter((q) => Boolean(q.letterAudioId))).slice(0, 2);
    const otherLetters = shuffleArray(letterPool.filter((q) => !q.letterAudioId)).slice(0, 3);
    const pickedLessons = shuffleArray(lessonPool).slice(0, 3);
    const pickedTajvid = shuffleArray(tajvidPool).slice(0, 3);
    candidates = shuffleArray([
      ...audioLetters,
      ...otherLetters,
      ...pickedLessons,
      ...pickedTajvid,
    ]);
  }

  // Deduplicate by letterKey so the same letter doesn't repeat in one round
  const selected: MuallimQuizQuestion[] = [];
  const usedLetters = new Set<string>();
  for (const q of candidates) {
    if (q.letterKey) {
      if (usedLetters.has(q.letterKey)) continue;
      usedLetters.add(q.letterKey);
    }
    selected.push(q);
    if (selected.length >= count) break;
  }

  return selected.map((q) => {
    const correctText = q.options[q.correctIndex];
    const shuffled = shuffleArray(q.options);
    return {
      ...q,
      options: shuffled,
      correctIndex: shuffled.indexOf(correctText),
    };
  });
}
