import { TasbihPreset } from '../types';

export const TASBIH_PRESETS: TasbihPreset[] = [
  {
    id: 'subhanallah',
    title: 'Subhanalloh',
    arabic: 'سُبْحَانَ اللَّهِ',
    meaning: 'Alloh barcha nuqsonlardan pokdir',
    defaultTarget: 33,
  },
  {
    id: 'alhamdulillah',
    title: 'Alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    meaning: 'Barcha hamd Allohga xosdir',
    defaultTarget: 33,
  },
  {
    id: 'allahuakbar',
    title: 'Allohu Akbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    meaning: 'Alloh eng buyukdir',
    defaultTarget: 33,
  },
  {
    id: 'astaghfirullah',
    title: "Astag'firulloh",
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    meaning: "Allohdan mag'firat so'rayman",
    defaultTarget: 100,
  },
  {
    id: 'tahlil',
    title: 'La ilaha illalloh',
    arabic: 'لَا إِلَهَ إِلَّا اللَّهُ',
    meaning: "Allohdan o'zga iloh yo'q",
    defaultTarget: 100,
  },
  {
    id: 'salawat',
    title: 'Salovot',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
    meaning: "Allohim, Muhammadga salovot yog'dir",
    defaultTarget: 100,
  },
];
