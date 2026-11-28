const INDEPENDENT_VOWELS: Record<string, string> = {
  'అ': 'a',
  'ఆ': 'aa',
  'ఇ': 'i',
  'ఈ': 'ee',
  'ఉ': 'u',
  'ఊ': 'oo',
  'ఋ': 'ru',
  'ఎ': 'e',
  'ఏ': 'e',
  'ఐ': 'ai',
  'ఒ': 'o',
  'ఓ': 'o',
  'ఔ': 'au',
};

const CONSONANTS: Record<string, string> = {
  'క': 'k',
  'ఖ': 'kh',
  'గ': 'g',
  'ఘ': 'gh',
  'ఙ': 'ng',
  'చ': 'ch',
  'ఛ': 'chh',
  'జ': 'j',
  'ఝ': 'jh',
  'ఞ': 'ny',
  'ట': 't',
  'ఠ': 'th',
  'డ': 'd',
  'ఢ': 'dh',
  'ణ': 'n',
  'త': 't',
  'థ': 'th',
  'ద': 'd',
  'ధ': 'dh',
  'న': 'n',
  'ప': 'p',
  'ఫ': 'ph',
  'బ': 'b',
  'భ': 'bh',
  'మ': 'm',
  'య': 'y',
  'ర': 'r',
  'ఱ': 'r',
  'ల': 'l',
  'ళ': 'l',
  'వ': 'v',
  'శ': 'sh',
  'ష': 'sh',
  'స': 's',
  'హ': 'h',
};

const VOWEL_SIGNS: Record<string, string> = {
  'ా': 'aa',
  'ి': 'i',
  'ీ': 'ee',
  'ు': 'u',
  'ూ': 'oo',
  'ృ': 'ru',
  'ె': 'e',
  'ే': 'e',
  'ై': 'ai',
  'ొ': 'o',
  'ో': 'o',
  'ౌ': 'au',
};

const DEVANAGARI_VOWELS: Record<string, string> = {
  'అ': 'अ',
  'ఆ': 'आ',
  'ఇ': 'इ',
  'ఈ': 'ई',
  'ఉ': 'उ',
  'ఊ': 'ऊ',
  'ఋ': 'ऋ',
  'ఎ': 'ए',
  'ఏ': 'ए',
  'ఐ': 'ऐ',
  'ఒ': 'ओ',
  'ఓ': 'ओ',
  'ఔ': 'औ',
};

const DEVANAGARI_CONSONANTS: Record<string, string> = {
  'క': 'क',
  'ఖ': 'ख',
  'గ': 'ग',
  'ఘ': 'घ',
  'ఙ': 'ङ',
  'చ': 'च',
  'ఛ': 'छ',
  'జ': 'ज',
  'ఝ': 'झ',
  'ఞ': 'ञ',
  'ట': 'ट',
  'ఠ': 'ठ',
  'డ': 'ड',
  'ఢ': 'ढ',
  'ణ': 'ण',
  'త': 'त',
  'థ': 'थ',
  'ద': 'द',
  'ధ': 'ध',
  'న': 'न',
  'ప': 'प',
  'ఫ': 'फ',
  'బ': 'ब',
  'భ': 'भ',
  'మ': 'म',
  'య': 'य',
  'ర': 'र',
  'ఱ': 'र',
  'ల': 'ल',
  'ళ': 'ळ',
  'వ': 'व',
  'శ': 'श',
  'ష': 'ष',
  'స': 'स',
  'హ': 'ह',
};

const DEVANAGARI_MATRAS: Record<string, string> = {
  'ా': 'ा',
  'ి': 'ि',
  'ీ': 'ी',
  'ు': 'ु',
  'ూ': 'ू',
  'ృ': 'ृ',
  'ె': 'े',
  'ే': 'े',
  'ై': 'ै',
  'ొ': 'ो',
  'ో': 'ो',
  'ౌ': 'ौ',
};

const VIRAMA = '్';
const ANUSVARA = 'ం';
const VISARGA = 'ః';
const LABIAL_CONSONANTS = new Set(['ప', 'ఫ', 'బ', 'భ', 'మ']);

const NATURAL_WORD_OVERRIDES: Array<[RegExp, string]> = [
  [/ఫోన్/g, 'phone'],
  [/కాల్/g, 'call'],
  [/మెసేజెస్/g, 'messages'],
  [/మెసేజ్‌లు/g, 'messages'],
  [/మెసేజ్/g, 'message'],
  [/స్క్రీన్/g, 'screen'],
  [/బటన్/g, 'button'],
  [/నంబర్‌కు/g, 'number-ku'],
  [/నంబర్లు/g, 'numbers'],
  [/నంబర్/g, 'number'],
  [/క్లినిక్‌కు/g, 'clinic-ku'],
  [/మొబైల్/g, 'mobile'],
  [/డాక్టర్/g, 'doctor'],
  [/బ్రౌజర్‌లో/g, 'browser-lo'],
  [/బ్రౌజర్/g, 'browser'],
  [/సెట్టింగ్స్‌లో/g, 'settings-lo'],
  [/మైక్రోఫోన్/g, 'microphone'],
  [/మైక్‌కు/g, 'mic-ku'],
  [/మైక్/g, 'mic'],
  [/వాయిస్‌తో/g, 'voice-tho'],
  [/వాయిస్/g, 'voice'],
  [/టెక్స్ట్‌ను/g, 'text-nu'],
  [/టెక్స్ట్/g, 'text'],
  [/డయలర్/g, 'dialer'],
  [/కాంటాక్టుల/g, 'contacts'],
  [/కాంటాక్ట్‌కు/g, 'contact-ku'],
  [/కాంటాక్ట్/g, 'contact'],
  [/బుజ్జి/g, 'Bujji'],
  [/అమ్మ/g, 'Amma'],
  [/నాన్నా/g, 'Naanna'],
  [/నాన్న/g, 'Nanna'],
  [/లక్ష్మి/g, 'Lakshmi'],
  [/రవి/g, 'Ravi'],
  [/సురేష్/g, 'Suresh'],
  [/పద్మ/g, 'Padma'],
  [/సీత/g, 'Sita'],
  [/రమేష్/g, 'Ramesh'],
  [/గోపాల్/g, 'Gopal'],
  [/సరే/g, 'Sarey'],
  [/అవును/g, 'Avunu'],
  [/అవునా/g, 'Avuna'],
  [/వద్దు/g, 'Vaddu'],
  [/వద్దా/g, 'Vadda'],
  [/గారికి/g, 'gaariki'],
  [/గారి/g, 'gaari'],
  [/చేయాలా/g, 'cheyyaala'],
  [/చేస్తున్నాను/g, 'chestunnaanu'],
  [/చేయలేదు/g, 'cheyyaledu'],
  [/మొదటిది/g, 'Modatidi'],
  [/రెండోది/g, 'Rendodi'],
  [/లేదా/g, 'ledaa'],
  [/నొక్కండి/g, 'nokkandi'],
  [/వినిపించలేదు/g, 'vinipinchaledu'],
  [/స్పష్టంగా/g, 'spashtamgaa'],
  [/మళ్ళీ/g, 'mallee'],
  [/బీప్/g, 'beep'],
  [/వచ్చిన/g, 'vachina'],
  [/తర్వాత/g, 'tarvatha'],
  [/మాట్లాడండి/g, 'maatlaadandi'],
];

const DEVANAGARI_WORD_OVERRIDES: Array<[RegExp, string]> = [
  [/ఫోన్/g, 'फ़ोन'],
  [/అమ్మ/g, 'अम्मा'],
  [/అన్న/g, 'अन्ना'],
  [/నాన్న/g, 'नान्ना'],
  [/పద్మ/g, 'पद्मा'],
  [/బుజ్జి/g, 'बुज्जि'],
  [/లక్ష్మి/g, 'लक्ष्मि'],
  [/సురేష్/g, 'सुरेश'],
  [/రమేష్/g, 'रमेश'],
];

export function containsTeluguScript(text: string): boolean {
  return /[\u0C00-\u0C7F]/.test(text);
}

function isWordBoundaryChar(ch: string | undefined): boolean {
  return !ch || /[\s.,!?;:'"“”‘’()\-–—\u200c\u200d]/.test(ch);
}

/**
 * 1-to-1 phonetic conversion from Telugu script to Devanagari so Indian voices (hi-IN)
 * pronounce Telugu words with authentic Indian/Telugu phonology instead of an American accent.
 */
export function transliterateTeluguToDevanagari(text: string): string {
  if (!containsTeluguScript(text)) return text;

  let prepared = text.replace(/\u200c/g, '');
  for (const [pattern, replacement] of DEVANAGARI_WORD_OVERRIDES) {
    prepared = prepared.replace(pattern, replacement);
  }

  const chars = Array.from(prepared);
  let out = '';

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];

    if (DEVANAGARI_VOWELS[ch]) {
      out += DEVANAGARI_VOWELS[ch];
      continue;
    }

    if (DEVANAGARI_CONSONANTS[ch]) {
      out += DEVANAGARI_CONSONANTS[ch];
      continue;
    }

    if (DEVANAGARI_MATRAS[ch]) {
      out += DEVANAGARI_MATRAS[ch];
      continue;
    }

    if (ch === VIRAMA) {
      out += '्';
      continue;
    }

    if (ch === ANUSVARA) {
      const next = chars[i + 1];
      if (isWordBoundaryChar(next) || (next && LABIAL_CONSONANTS.has(next))) {
        out += 'म्';
      } else {
        out += 'ं';
      }
      continue;
    }

    if (ch === VISARGA) {
      out += 'ः';
      continue;
    }

    out += ch;
  }

  return out.replace(/\s+/g, ' ').trim();
}

export function transliterateTeluguToLatin(text: string): string {
  if (!containsTeluguScript(text)) return text;

  let preprocessed = text.replace(/\u200c/g, ' ');
  for (const [pattern, replacement] of NATURAL_WORD_OVERRIDES) {
    preprocessed = preprocessed.replace(pattern, replacement);
  }

  if (!containsTeluguScript(preprocessed)) {
    return preprocessed.replace(/\s+/g, ' ').trim();
  }

  const chars = Array.from(preprocessed);
  let out = '';

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];

    if (INDEPENDENT_VOWELS[ch]) {
      out += INDEPENDENT_VOWELS[ch];
      continue;
    }

    if (CONSONANTS[ch]) {
      const base = CONSONANTS[ch];
      const next = chars[i + 1];

      if (next === VIRAMA) {
        out += base;
        i += 1;
      } else if (next && VOWEL_SIGNS[next]) {
        const vowel = VOWEL_SIGNS[next];
        const afterNext = chars[i + 2];
        if (vowel === 'aa' && isWordBoundaryChar(afterNext)) {
          out += `${base}a`;
        } else {
          out += base + vowel;
        }
        i += 1;
      } else {
        out += `${base}a`;
      }
      continue;
    }

    if (ch === ANUSVARA) {
      const next = chars[i + 1];
      if (isWordBoundaryChar(next) || (next && LABIAL_CONSONANTS.has(next))) {
        out += 'm';
      } else {
        out += 'n';
      }
      continue;
    }

    if (ch === VISARGA) {
      out += 'ha';
      continue;
    }

    if (VOWEL_SIGNS[ch]) {
      out += VOWEL_SIGNS[ch];
      continue;
    }

    if (ch !== VIRAMA) {
      out += ch;
    }
  }

  return out.replace(/\s+/g, ' ').trim();
}
