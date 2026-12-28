export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

/**
 * Split `text` into plain and highlighted segments for safe React rendering.
 * Never uses HTML injection or unescaped RegExp.
 */
export function getHighlightSegments(text: string, terms: string[]): HighlightSegment[] {
  const cleanTerms = Array.from(
    new Set(
      terms
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length >= 2),
    ),
  ).sort((a, b) => b.length - a.length);

  if (!text || cleanTerms.length === 0) {
    return [{ text, highlighted: false }];
  }

  const lower = text.toLowerCase();
  const ranges: Array<[number, number]> = [];

  for (const term of cleanTerms) {
    let start = 0;
    while (start < lower.length) {
      const idx = lower.indexOf(term, start);
      if (idx === -1) break;
      ranges.push([idx, idx + term.length]);
      start = idx + term.length;
    }
  }

  if (ranges.length === 0) {
    return [{ text, highlighted: false }];
  }

  // Sort and merge overlapping match ranges.
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged: Array<[number, number]> = [];
  for (const [s, e] of ranges) {
    const prev = merged[merged.length - 1];
    if (!prev || s > prev[1]) {
      merged.push([s, e]);
    } else if (e > prev[1]) {
      prev[1] = e;
    }
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;
  for (const [s, e] of merged) {
    if (s > cursor) {
      segments.push({ text: text.slice(cursor, s), highlighted: false });
    }
    segments.push({ text: text.slice(s, e), highlighted: true });
    cursor = e;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlighted: false });
  }

  return segments;
}
