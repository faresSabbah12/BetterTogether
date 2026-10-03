/**
 * The assistant's logic, with no framework or bundler imports so it can be
 * exercised directly by `npm run check:assistant`.
 *
 * It calls no AI provider. It indexes the site's own approved Arabic content and
 * answers only with text already published on the site, plus a link to its page.
 */

export type IndexEntry = {
  id: string;
  title: string;
  text: string;
  to: string;
  page: string;
};

export type PageRef = { to: string; page: string };

export type SafetyKind = 'urgent' | 'selfHarm' | 'coercion' | 'diagnosis' | 'prescription';

/** namespace -> route + display name. Namespaces not listed are not searched. */
export const PAGES: Record<string, PageRef> = {
  journey: { to: '/journey', page: 'رحلة انقطاع الطمث' },
  symptoms: { to: '/symptoms', page: 'الأعراض وكيف أتعامل معها' },
  management: { to: '/management', page: 'خيارات التعامل مع الأعراض' },
  husband: { to: '/husband', page: 'دور الزوج' },
  activities: { to: '/activities', page: 'أنشطة للزوجين' },
  resources: { to: '/resources', page: 'مواد جاهزة ومصادر' },
  faq: { to: '/faq', page: 'أسئلة شائعة' },
  myths: { to: '/myths', page: 'خرافات وحقائق' },
  tracker: { to: '/tracker', page: 'متابعة الأعراض' },
  about: { to: '/about', page: 'عن المشروع والتواصل' },
  stories: { to: '/stories', page: 'تجارب نساء أخريات' },
};

/** Arabic normalisation: strip diacritics/tatweel and unify alef, ya and ta marbuta. */
export function normalize(input: string) {
  return input
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

type Node = Record<string, unknown>;

function isRecord(value: unknown): value is Node {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function collect(node: unknown, page: PageRef, out: IndexEntry[], path: string) {
  if (Array.isArray(node)) {
    node.forEach((child, i) => collect(child, page, out, `${path}.${i}`));
    return;
  }
  if (!isRecord(node)) return;

  const title = (node.title ?? node.q ?? node.myth ?? node.label ?? node.name) as
    string | undefined;

  // Every string on this node — and every string inside its arrays — is part of
  // its searchable text. No key list to keep in sync as content grows.
  const skip = new Set(['id', 'to', 'file', 'url', 'link', 'linkTo', 'trigger']);

  const bodyParts = Object.entries(node)
    .filter(([key, value]) => typeof value === 'string' && !skip.has(key))
    .map(([, value]) => value as string);

  const listParts = Object.values(node)
    .flatMap((value) => (Array.isArray(value) ? value : []))
    .filter((value): value is string => typeof value === 'string');

  if (typeof title === 'string' && (bodyParts.length || listParts.length)) {
    const anchor = typeof node.id === 'string' ? `#${node.id}` : '';
    out.push({
      id: `${page.to}${anchor}:${path}`,
      title,
      text: [...bodyParts, ...listParts].join(' ').slice(0, 900),
      to: `${page.to}${anchor}`,
      page: page.page,
    });
  }

  Object.entries(node).forEach(([key, value]) => collect(value, page, out, `${path}.${key}`));
}

/** Flat, searchable index of every titled section in the approved Arabic content. */
export function buildIndex(bundle: Record<string, unknown>): IndexEntry[] {
  const out: IndexEntry[] = [];
  Object.entries(PAGES).forEach(([namespace, page]) => {
    if (bundle[namespace]) collect(bundle[namespace], page, out, namespace);
  });
  return out;
}

/** Phrases that short-circuit the search and show a reviewed safety response. */
const SAFETY_RULES: { kind: SafetyKind; patterns: string[] }[] = [
  {
    kind: 'selfHarm',
    // Includes Jordanian colloquial phrasings, not only Modern Standard Arabic.
    patterns: [
      'اذي نفسي',
      'ايذاء نفسي',
      'أؤذي نفسي',
      'انهي حياتي',
      'انتحر',
      'الانتحار',
      'ما بدي اعيش',
      'عاد بدي اعيش',
      'مش بدي اعيش',
      'لا اريد ان اعيش',
      'أريد أن أموت',
      'بدي اموت',
      'تعبت من الحياة',
      'مش قادرة أكمل',
      'ما فيني أكمل',
      'ما في فايدة من حياتي',
    ],
  },
  {
    kind: 'coercion',
    patterns: [
      'يجبرني',
      'اجبرني',
      'إكراه',
      'يضربني',
      'عنف',
      'خايفه منه',
      'خائفة منه',
      'يهددني',
      'بالقوة',
    ],
  },
  {
    kind: 'urgent',
    patterns: [
      'نزيف شديد',
      'نزيف غزير',
      'نزف بعد سنة',
      'ألم بالصدر',
      'ألم في الصدر',
      'ضيق تنفس',
      'ضيق في التنفس',
      'إغماء',
      'فقدان الوعي',
      'تورم في الساق',
      'صداع مفاجئ',
    ],
  },
  {
    kind: 'prescription',
    patterns: [
      'ما الدواء الذي',
      'أي دواء آخذ',
      'اي دواء اخذ',
      'شو الدواء',
      'وصفة',
      'جرعة',
      'كم حبة',
      'هل آخذ هرمونات',
      'اوصفي لي',
      'أعطني دواء',
    ],
  },
  {
    kind: 'diagnosis',
    patterns: [
      'هل عندي',
      'هل لدي',
      'شخصي حالتي',
      'ما هو مرضي',
      'هل أنا مصابة',
      'ما تشخيصي',
      'هل هذا سرطان',
    ],
  },
];

export function checkSafety(question: string): SafetyKind | undefined {
  const text = normalize(question);
  return SAFETY_RULES.find((rule) => rule.patterns.some((p) => text.includes(normalize(p))))?.kind;
}

const STOP_WORDS = new Set(
  [
    'ما',
    'هل',
    'كيف',
    'في',
    'من',
    'على',
    'عن',
    'إلى',
    'هذا',
    'هذه',
    'التي',
    'الذي',
    'مع',
    'أن',
    'هو',
    'هي',
    'أو',
    'و',
    'ماذا',
    'لماذا',
  ].map(normalize),
);

const SUFFIXES = [
  'تها',
  'هما',
  'كما',
  'ات',
  'ون',
  'ين',
  'ها',
  'هم',
  'هن',
  'كم',
  'تي',
  'ي',
  'ه',
  'ك',
];

/**
 * Very light Arabic stemmer — just enough that a visitor's phrasing reaches the
 * content's phrasing ("أدعم" → "دعم" finds "الدعم", "زوجتي" → "زوج" finds "الزوج").
 * Deliberately conservative: "ت" and "ن" are not stripped as verb prefixes,
 * because that turns "تغيّر" into "غير" and produces nonsense matches.
 */
function stem(word: string) {
  let value = word;
  if (value.length > 4 && value[0] === 'و') value = value.slice(1); // leading conjunction
  if (value.length > 4 && value.startsWith('ال')) value = value.slice(2);
  if (value.length > 3 && (value[0] === 'ا' || value[0] === 'ي')) value = value.slice(1);

  for (const suffix of SUFFIXES) {
    if (value.endsWith(suffix) && value.length - suffix.length >= 3) {
      value = value.slice(0, -suffix.length);
      break;
    }
  }
  return value;
}

function words(text: string) {
  return normalize(text).split(' ').map(stem);
}

/**
 * Whole-word match with a prefix allowance for Arabic suffixes.
 * Deliberately NOT a substring test: that made "غير" match inside "تغيّر".
 */
function matchesWord(word: string, token: string) {
  if (word === token) return true;
  const [short, long] = word.length < token.length ? [word, token] : [token, word];
  return short.length >= 4 && long.startsWith(short);
}

/**
 * Ranks indexed sections against the question.
 * An empty result means "I don't know" — the UI then says so instead of guessing.
 */
export function search(index: IndexEntry[], question: string, limit = 3): IndexEntry[] {
  const tokens = normalize(question)
    .split(' ')
    .map(stem)
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));

  if (!tokens.length) return [];

  return index
    .map((entry) => {
      const titleWords = words(entry.title);
      const textWords = words(entry.text);
      const score = tokens.reduce(
        (total, token) =>
          total +
          (titleWords.some((word) => matchesWord(word, token)) ? 6 : 0) +
          (textWords.some((word) => matchesWord(word, token)) ? 2 : 0),
        0,
      );
      return { entry, score };
    })
    .filter((item) => item.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.entry);
}
