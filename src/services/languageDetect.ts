export type DetectedLang = 'en' | 'hi' | 'ta' | 'tanglish' | 'hinglish';

const TAMIL_SCRIPT_RE = /[\u0B80-\u0BFF]/;
const HINDI_SCRIPT_RE = /[\u0900-\u097F]/;
const TANGLISH_RE =
  /\b(vanakkam|nandri|enna|epdi|eppadi|romba|venum|irukku|irukinga|sollunga|illai|seri|evlo|kaali|pannu|panna|engai)\b/i;
const HINGLISH_RE =
  /\b(namaste|namaskar|kaise|kya|haan|nahi|dhanyavad|shukriya|chahiye|kitna|kitne|bataiye|abhi|kiraya|kamra|kamre)\b/i;
const AMBIGUOUS_RE = /^(ok|okay|yes|no|201|202|203|207|208|401|402|403|501|\d+)$/i;

export function detectLanguage(
  text: string,
  fallback: DetectedLang = 'en'
): DetectedLang {
  const s = text.trim();
  if (!s) return fallback;
  if (TAMIL_SCRIPT_RE.test(s)) return 'ta';
  if (HINDI_SCRIPT_RE.test(s)) return 'hi';
  if (TANGLISH_RE.test(s)) return 'tanglish';
  if (HINGLISH_RE.test(s)) return 'hinglish';
  if (AMBIGUOUS_RE.test(s)) return fallback;
  return 'en';
}
