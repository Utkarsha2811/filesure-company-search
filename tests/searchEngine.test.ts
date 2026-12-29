import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { parseCompaniesCsv } from '../src/data/loadCompanies';
import { INITIAL_FILTERS } from '../src/search/filterCompanies';
import {
  buildSearchIndex,
  runCompanySearch,
  SCORE_TIERS,
} from '../src/search/searchEngine';
import type { IndexedCompany } from '../src/types/company';
import { getHighlightSegments } from '../src/utils/highlight';

let index: IndexedCompany[];

beforeAll(() => {
  const csv = readFileSync(resolve(process.cwd(), 'public/data/companies.csv'), 'utf-8');
  index = buildSearchIndex(parseCompaniesCsv(csv).companies);
});

describe('searchEngine — exact, previous-name, CIN, fuzzy & edge cases', () => {
  it('returns all 600 companies on empty search with Active prioritized', () => {
    const res = runCompanySearch(index, '', INITIAL_FILTERS);
    expect(res.results).toHaveLength(600);
    expect(res.results[0].company.status).toBe('Active');
    expect(res.results[res.results.length - 1].company.status).toBe('Strike Off');
  });

  it('finds exact CIN match with highest score tier', () => {
    const res = runCompanySearch(index, 'U16488TG1997PTC100685', INITIAL_FILTERS);
    expect(res.results).toHaveLength(1);
    expect(res.results[0].company.name).toBe('Manthan Logistics Private Limited');
    expect(res.results[0].match.kind).toBe('exact_cin');
    expect(res.results[0].match.score).toBe(SCORE_TIERS.EXACT_CIN);
  });

  it('normalizes lowercase, spaces, and hyphens inside CIN queries', () => {
    const res = runCompanySearch(index, 'u16488 tg 1997-ptc-100685', INITIAL_FILTERS);
    expect(res.results).toHaveLength(1);
    expect(res.results[0].company.companyNumber).toBe('U16488TG1997PTC100685');
  });

  it('supports partial CIN suffix lookup (last 6 digits)', () => {
    const res = runCompanySearch(index, '100685', INITIAL_FILTERS);
    expect(res.results.length).toBeGreaterThanOrEqual(1);
    expect(res.results[0].company.companyNumber).toBe('U16488TG1997PTC100685');
    expect(res.results[0].match.kind).toBe('partial_cin');
  });

  it('flags a 1-character CIN typo with a caution warning instead of exact match', () => {
    const res = runCompanySearch(index, 'U16488TG1997PTC100686', INITIAL_FILTERS);
    expect(res.results.length).toBeGreaterThanOrEqual(1);
    expect(res.results[0].company.companyNumber).toBe('U16488TG1997PTC100685');
    expect(res.results[0].match.kind).toBe('fuzzy_cin');
    expect(res.results[0].match.isCaution).toBe(true);
  });

  it('ranks exact current name matches above exact previous-name matches, and both above core-only suffix matches', () => {
    const res = runCompanySearch(index, 'Udayan Healthcare Limited', INITIAL_FILTERS);
    expect(res.results.length).toBe(5);

    // First two are exact current matches (PLC)
    expect(res.results[0].company.name).toBe('Udayan Healthcare Limited');
    expect(res.results[0].match.field).toBe('name');
    expect(res.results[1].company.name).toBe('Udayan Healthcare Limited');
    expect(res.results[1].match.field).toBe('name');

    // Third is the renamed PLC whose exact old_name is Udayan Healthcare Limited
    expect(res.results[2].company.companyNumber).toBe('U86586MH2014PLC102740');
    expect(res.results[2].company.name).toBe('Vasundhra Packaging Limited');
    expect(res.results[2].match.field).toBe('old_name');
    expect(res.results[2].match.label).toBe('Matched previous name');

    // Last two are core-only matches (Private Limited / PTC)
    expect(res.results[3].company.name).toBe('Udayan Healthcare Private Limited');
    expect(res.results[3].match.kind).toBe('exact_name_core');
    expect(res.results[4].company.name).toBe('Udayan Healthcare Private Limited');
    expect(res.results[4].match.kind).toBe('exact_name_core');
  });

  it('finds renamed company by exact previous name using Pvt Ltd abbreviation', () => {
    const res = runCompanySearch(index, 'Everline Foods Pvt Ltd', INITIAL_FILTERS);
    expect(res.results.some((r) => r.company.companyNumber === 'U91543WB1991PTC100411')).toBe(true);
    const match = res.results.find((r) => r.company.companyNumber === 'U91543WB1991PTC100411')!;
    expect(match.match.field).toBe('old_name');
  });

  it('finds duplicate previous names across multiple renamed companies', () => {
    const res = runCompanySearch(index, 'Lotusfield Healthcare Pvt Ltd', INITIAL_FILTERS);
    const cins = res.results.map((r) => r.company.companyNumber);
    expect(cins).toContain('U95186RJ1992PTC115207');
    expect(cins).toContain('U60065GJ2012PTC149868');
  });

  it('normalizes Pvt Ltd vs Private Limited on current company names', () => {
    const res = runCompanySearch(index, 'Chandika Textiles Pvt. Ltd.', INITIAL_FILTERS);
    expect(res.results.some((r) => r.company.name === 'Chandika Textiles Private Limited')).toBe(true);
    expect(res.results[0].match.kind).toBe('exact_name_canonical');
  });

  it('handles (India) vs India vs omitted variations', () => {
    const res = runCompanySearch(index, 'Girnar Infra India Limited', INITIAL_FILTERS);
    expect(res.results.some((r) => r.company.name === 'Girnar Infra (India) Limited')).toBe(true);

    const coreRes = runCompanySearch(index, 'Manthan Logistics', INITIAL_FILTERS);
    expect(coreRes.results.length).toBeGreaterThanOrEqual(7);
    expect(coreRes.results[0].match.kind).toBe('exact_name_core');
  });

  it('handles partial and reordered multi-word searches', () => {
    const partial = runCompanySearch(index, 'everline foods', INITIAL_FILTERS);
    expect(partial.results.some((r) => r.company.companyNumber === 'U91543WB1991PTC100411')).toBe(true);

    const reordered = runCompanySearch(index, 'textiles chandika', INITIAL_FILTERS);
    expect(reordered.results.length).toBeGreaterThanOrEqual(5);
    expect(reordered.results[0].match.kind).toBe('tokens_name');
  });

  it('handles missing, extra, substituted, and transposed characters', () => {
    // Missing character: "vasundra" -> Vasundhra
    const missing = runCompanySearch(index, 'vasundra', INITIAL_FILTERS);
    expect(missing.results.length).toBeGreaterThan(0);
    expect(missing.results.every((r) => r.company.name.includes('Vasundhra') || r.company.oldName?.includes('Vasundhra'))).toBe(true);

    // Extra character: "bluepeakk" -> Bluepeak
    const extra = runCompanySearch(index, 'bluepeakk', INITIAL_FILTERS);
    expect(extra.results.length).toBeGreaterThan(0);
    expect(extra.results[0].company.name).toContain('Bluepeak');

    // Substituted character: "kaveriia" -> Kaveriya
    const substituted = runCompanySearch(index, 'kaveriia', INITIAL_FILTERS);
    expect(substituted.results.length).toBeGreaterThan(0);
    expect(substituted.results[0].company.name).toContain('Kaveriya');

    // Adjacent transposition: "manhtan logistcs" -> Manthan Logistics
    const transposed = runCompanySearch(index, 'manhtan logistcs', INITIAL_FILTERS);
    expect(transposed.results.length).toBeGreaterThanOrEqual(7);
    expect(transposed.results[0].company.name).toContain('Manthan Logistics');
    expect(transposed.results[0].match.kind).toBe('fuzzy_name');
    expect(transposed.results[0].match.detail).toBe(
      'Matched "manthan" for "manhtan", "logistics" for "logistcs"',
    );
  });

  it('handles missing/extra spaces such as "blue peak"', () => {
    const res = runCompanySearch(index, 'blue peak', INITIAL_FILTERS);
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results[0].company.name).toContain('Bluepeak');
  });

  it('prevents unrelated brand words from leaking into fuzzy results', () => {
    const res = runCompanySearch(index, 'manthan', INITIAL_FILTERS);
    const hasAarohan = res.results.some((r) => r.company.name.includes('Aarohan') && !r.company.oldName?.includes('Manthan'));
    expect(hasAarohan).toBe(false);
  });

  it('tracks duplicate exact names so near-twins are highlighted clearly', () => {
    const res = runCompanySearch(index, 'Indrayani Chemicals Private Limited', {
      state: 'Rajasthan',
      status: '',
    });
    // 3 exact Private Limited entities + 1 Indrayani Chemicals India Limited (core match below them)
    expect(res.results).toHaveLength(4);
    expect(res.results[0].company.name).toBe('Indrayani Chemicals Private Limited');
    expect(res.results[2].company.name).toBe('Indrayani Chemicals Private Limited');
    expect(res.results[3].company.name).toBe('Indrayani Chemicals India Limited');
    expect(res.duplicateNameCounts['indrayani chemicals private limited']).toBe(3);
  });

  it('handles very long, nonsense, legal-only, and special-character inputs safely', () => {
    const longQuery = 'Manthan '.repeat(50);
    const longRes = runCompanySearch(index, longQuery, INITIAL_FILTERS);
    expect(longRes.isQueryTruncated).toBe(true);

    const nonsense = runCompanySearch(index, 'zzzzxxxyyy', INITIAL_FILTERS);
    expect(nonsense.results).toHaveLength(0);

    const xss = runCompanySearch(index, '<script>alert(1)</script>', INITIAL_FILTERS);
    expect(xss.results).toHaveLength(0);

    const symbols = runCompanySearch(index, '@@@###$$$', INITIAL_FILTERS);
    expect(symbols.results).toHaveLength(0);
    expect(symbols.suggestions).toHaveLength(0);

    const partialBad = runCompanySearch(index, 'manthan zzzxxx', INITIAL_FILTERS);
    expect(partialBad.results).toHaveLength(0);
    expect(partialBad.suggestions.some((s) => s.text === 'Manthan')).toBe(true);

    const legalOnly = runCompanySearch(index, 'pvt ltd', INITIAL_FILTERS);
    expect(legalOnly.results.length).toBe(506);
  });

  it('shows no unrelated "Did you mean" suggestions for very short or unrelated queries', () => {
    for (const query of ['x', 'xx', 'qz', 'jk', 'xxxx', 'qqqqq', 'google', 'zzzzxxxyyy']) {
      const res = runCompanySearch(index, query, INITIAL_FILTERS);
      expect(res.results).toHaveLength(0);
      expect(res.suggestions).toHaveLength(0);
    }
  });

  it('returns relevant, similarity-ranked suggestions for close near-miss queries', () => {
    const manthanMiss = runCompanySearch(index, 'manthannnn', INITIAL_FILTERS);
    expect(manthanMiss.results).toHaveLength(0);
    expect(manthanMiss.suggestions.map((s) => s.text)).toContain('Manthan');
    expect(manthanMiss.suggestions[0].text).toBe('Manthan');

    const vasundhraMiss = runCompanySearch(index, 'vasundhraxyz', INITIAL_FILTERS);
    expect(vasundhraMiss.results).toHaveLength(0);
    expect(vasundhraMiss.suggestions[0].text).toBe('Vasundhra');

    const bluepeakMiss = runCompanySearch(index, 'bluepeekxx', INITIAL_FILTERS);
    expect(bluepeakMiss.results).toHaveLength(0);
    expect(bluepeakMiss.suggestions[0].text).toBe('Bluepeak');

    const udayanMiss = runCompanySearch(index, 'udaynnzz', INITIAL_FILTERS);
    expect(udayanMiss.results).toHaveLength(0);
    expect(udayanMiss.suggestions[0].text).toBe('Udayan');

    // Multi-word: unrelated second word should suggest only the real first word
    const partialUnrelated = runCompanySearch(index, 'manthan xxxx', INITIAL_FILTERS);
    expect(partialUnrelated.results).toHaveLength(0);
    expect(partialUnrelated.suggestions.map((s) => s.text)).toEqual(['Manthan']);

    // Multi-word: close second word typo should suggest shorter word + corrected phrase
    const partialClose = runCompanySearch(index, 'manthan logistixxx', INITIAL_FILTERS);
    expect(partialClose.results).toHaveLength(0);
    expect(partialClose.suggestions.map((s) => s.text)).toEqual([
      'Manthan',
      'Manthan Logistics',
    ]);
  });

  it('splits highlight segments safely without dropping characters', () => {
    const segments = getHighlightSegments('Manthan Logistics Private Limited', ['manthan', 'log']);
    expect(segments.map((s) => s.text).join('')).toBe('Manthan Logistics Private Limited');
    expect(segments.filter((s) => s.highlighted).map((s) => s.text)).toEqual(['Manthan', 'Log']);
  });
});
