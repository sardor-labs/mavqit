const CYR_VOWELS = new Set(['а', 'о', 'у', 'и', 'э', 'ў', 'ё', 'ю', 'я', 'е', 'А', 'О', 'У', 'И', 'Э', 'Ў', 'Ё', 'Ю', 'Я', 'Е']);

const BASE_MAP: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'x',
  ч: 'ch',
  ш: 'sh',
  щ: 'sh',
  ъ: '‘',
  ы: 'i',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ў: 'o‘',
  қ: 'q',
  ғ: 'g‘',
  ҳ: 'h',
};

const MULTI_UPPER = new Set(['Yo', 'Ch', 'Sh', 'Yu', 'Ya', 'Ye', 'Ts']);

function isLetter(ch: string | undefined): boolean {
  return Boolean(ch && /[а-яёўқғҳА-ЯЁЎҚҒҲa-zA-Z]/.test(ch));
}

function isUpper(ch: string | undefined): boolean {
  return Boolean(ch && ch !== ch.toLowerCase() && ch === ch.toUpperCase());
}

/**
 * Converts Uzbek Cyrillic text (e.g. Shayx Muhammad Sodiq tarjimasi) into clean Uzbek Latin script.
 */
export function cyrillicToLatinUz(text: string): string {
  if (!text) return '';
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const lower = ch.toLowerCase();
    const prev = i > 0 ? text[i - 1] : undefined;
    const next = i < text.length - 1 ? text[i + 1] : undefined;
    const upper = isUpper(ch);
    const allCapsContext = upper && (isUpper(next) || isUpper(prev));

    let mapped: string | undefined;

    if (lower === 'е') {
      const startOrAfterVowel =
        !isLetter(prev) || (prev !== undefined && CYR_VOWELS.has(prev)) || prev === 'ъ' || prev === 'Ъ';
      mapped = startOrAfterVowel ? 'ye' : 'e';
    } else if (lower === 'ц') {
      const afterVowelOrStart =
        !isLetter(prev) || (prev !== undefined && CYR_VOWELS.has(prev));
      mapped = afterVowelOrStart ? 's' : 'ts';
    } else if (lower in BASE_MAP) {
      mapped = BASE_MAP[lower];
    }

    if (mapped === undefined) {
      out += ch;
      continue;
    }

    if (!upper || mapped.length === 0) {
      out += mapped;
    } else if (allCapsContext) {
      out += mapped.toUpperCase();
    } else {
      const cap = mapped[0].toUpperCase() + mapped.slice(1);
      out += MULTI_UPPER.has(cap) || mapped.length === 1 ? cap : mapped[0].toUpperCase() + mapped.slice(1);
    }
  }
  return out;
}
