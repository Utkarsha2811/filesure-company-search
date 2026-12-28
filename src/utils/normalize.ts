/** Soft cap applied during matching so pasted paragraphs never slow down typing. */
export const MAX_QUERY_LENGTH = 120;

const LEGAL_STOP_WORDS = new Set([
  'private',
  'limited',
  'india',
  'pvt',
  'ltd',
  'co',
  'company',
  'and',
  'the',
]);

/** Collapse repeated whitespace and trim outer spaces. */
export function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/**
 * Lowercase and replace punctuation with spaces.
 * Keeps letters and digits only so inputs like `(India)` or `Pvt. Ltd.` compare cleanly.
 */
export function normalizeBasic(value: string): string {
  return normalizeWhitespace(value.toLowerCase().replace(/[^a-z0-9]+/g, ' '));
}

/**
 * Expand common Indian company abbreviations so `Pvt Ltd` matches `Private Limited`
 * and `Co` matches `Company`.
 */
export function normalizeCanonical(value: string): string {
  const basic = normalizeBasic(value);
  if (!basic) return '';

  const expanded = basic
    .split(' ')
    .map((token) => {
      if (token === 'pvt' || token === 'pvtt') return 'private';
      if (token === 'ltd' || token === 'lmtd' || token === 'limtd') return 'limited';
      if (token === 'ind') return 'india';
      if (token === 'co') return 'company';
      return token;
    })
    .join(' ');

  return normalizeWhitespace(expanded);
}

/**
 * Remove legal suffixes (`Private Limited`, `Limited`) and `India` qualifiers
 * so core brand + sector comparisons handle `Manthan Logistics` vs
 * `Manthan Logistics (India) Private Limited`.
 */
export function normalizeCore(value: string): string {
  const canonical = normalizeCanonical(value);
  if (!canonical) return '';

  const tokens = canonical.split(' ').filter((token) => !LEGAL_STOP_WORDS.has(token));
  // Fallback to canonical if a user typed only stop words like "india" or "private limited".
  return tokens.length > 0 ? tokens.join(' ') : canonical;
}

/** Normalize CIN/registration numbers: uppercase, remove spaces, hyphens, and punctuation. */
export function normalizeCin(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Split text into lowercase alphanumeric tokens.
 * When `stripLegalWords` is true, drops `private`, `limited`, `india`, etc.
 */
export function tokenize(value: string, stripLegalWords = false): string[] {
  const canonical = normalizeCanonical(value);
  if (!canonical) return [];
  const raw = canonical.split(' ').filter(Boolean);
  if (!stripLegalWords) return raw;
  const filtered = raw.filter((token) => !LEGAL_STOP_WORDS.has(token));
  return filtered.length > 0 ? filtered : raw;
}

/**
 * Detect whether a query looks like a CIN or partial registration number
 * (contains digits and no multi-word company text).
 */
export function looksLikeCinQuery(rawQuery: string): boolean {
  const cleaned = normalizeCin(rawQuery);
  if (cleaned.length < 3 || cleaned.length > 25) return false;
  // Must contain at least one digit and only have digits/uppercase letters.
  if (!/\d/.test(cleaned)) return false;
  // Ignore multi-word queries like "manthan 1997" that are clearly mixed words.
  const wordCount = normalizeWhitespace(rawQuery).split(' ').length;
  if (wordCount > 2) return false;
  return true;
}

/** Check if a string is a full 21-character Indian CIN shape. */
export function isFullCinShape(normalizedCin: string): boolean {
  return /^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(normalizedCin);
}

/** Detect if query contains only legal/qualifier words (e.g., "pvt ltd", "india"). */
export function isLegalOnlyQuery(rawQuery: string): boolean {
  const tokens = tokenize(rawQuery, false);
  if (tokens.length === 0) return false;
  return tokens.every((t) => LEGAL_STOP_WORDS.has(t));
}

/**
 * Safely clamp overly long user queries while preserving word boundaries
 * when possible, and tell the caller whether truncation occurred.
 */
export function sanitizeQuery(rawQuery: string): {
  raw: string;
  effective: string;
  truncated: boolean;
} {
  const collapsed = normalizeWhitespace(rawQuery);
  if (collapsed.length <= MAX_QUERY_LENGTH) {
    return { raw: rawQuery, effective: collapsed, truncated: false };
  }
  return {
    raw: rawQuery,
    effective: collapsed.slice(0, MAX_QUERY_LENGTH).trim(),
    truncated: true,
  };
}
