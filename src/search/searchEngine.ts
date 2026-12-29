import type {
  Company,
  DidYouMeanSuggestion,
  FilterState,
  IndexedCompany,
  SearchMatch,
  SearchResponse,
  SearchResult,
  SortOption,
} from '../types/company';
import {
  isFullCinShape,
  isLegalOnlyQuery,
  looksLikeCinQuery,
  normalizeBasic,
  normalizeCanonical,
  normalizeCin,
  normalizeCore,
  sanitizeQuery,
  tokenize,
} from '../utils/normalize';
import { damerauLevenshtein, maxAllowedDistance } from './distance';
import { applyFilters } from './filterCompanies';

/** Status order used to show Active companies first when browsing or breaking ties. */
const STATUS_PRIORITY: Record<string, number> = {
  Active: 0,
  Amalgamated: 1,
  'Under Liquidation': 2,
  'Strike Off': 3,
};

export const SCORE_TIERS = {
  EXACT_CIN: 1000,
  EXACT_NAME: 900,
  EXACT_NAME_CANONICAL: 880,
  // An exact match on a company's former legal name beats a suffix-stripped core match
  // (e.g., searching "Udayan Healthcare Limited" puts formerly-named PLC above unrelated PTCs).
  EXACT_OLD_NAME: 865,
  EXACT_OLD_NAME_CANONICAL: 855,
  EXACT_NAME_CORE: 840,
  EXACT_OLD_NAME_CORE: 770,
  PARTIAL_CIN: 730,
  PREFIX_NAME: 650,
  TOKENS_NAME: 600,
  PREFIX_OLD_NAME: 560,
  TOKENS_OLD_NAME: 520,
  FUZZY_NAME: 420,
  FUZZY_OLD_NAME: 360,
  FUZZY_CIN: 260,
} as const;

export function getStatusPriority(status: string): number {
  return STATUS_PRIORITY[status] ?? 99;
}

/** Pre-compute normalized forms once after CSV load so keystroke search stays fast. */
export function buildSearchIndex(companies: Company[]): IndexedCompany[] {
  return companies.map((company) => {
    const oldNameBasic = company.oldName ? normalizeBasic(company.oldName) : null;
    const oldNameCanonical = company.oldName ? normalizeCanonical(company.oldName) : null;
    const oldNameCore = company.oldName ? normalizeCore(company.oldName) : null;

    return {
      ...company,
      cinNormalized: normalizeCin(company.companyNumber),
      nameBasic: normalizeBasic(company.name),
      nameCanonical: normalizeCanonical(company.name),
      nameCore: normalizeCore(company.name),
      nameCoreTokens: tokenize(company.name, true),
      oldNameBasic,
      oldNameCanonical,
      oldNameCore,
      oldNameCoreTokens: company.oldName ? tokenize(company.oldName, true) : [],
    };
  });
}

interface TokenMatchEvaluation {
  allMatched: boolean;
  exactOrPrefixOnly: boolean;
  totalDistance: number;
  matchedTerms: string[];
  typoPairs: Array<{ query: string; target: string; distance: number }>;
}

/**
 * Evaluate how well `queryTokens` match a target company's token list.
 * Each query token greedily binds to the best unused target token (exact > prefix > fuzzy).
 */
function matchTokens(queryTokens: string[], targetTokens: string[]): TokenMatchEvaluation {
  const used = new Set<number>();
  let totalDistance = 0;
  let exactOrPrefixOnly = true;
  const matchedTerms: string[] = [];
  const typoPairs: Array<{ query: string; target: string; distance: number }> = [];

  for (const qt of queryTokens) {
    let bestIdx = -1;
    let bestRank = Infinity; // 0 = exact, 1 = prefix, 2.. = fuzzy distance
    let bestDist = Infinity;

    for (let i = 0; i < targetTokens.length; i += 1) {
      if (used.has(i)) continue;
      const tt = targetTokens[i];

      if (qt === tt) {
        bestIdx = i;
        bestRank = 0;
        bestDist = 0;
        break;
      }

      if (qt.length >= 2 && tt.startsWith(qt)) {
        if (bestRank > 1) {
          bestIdx = i;
          bestRank = 1;
          bestDist = 0;
        }
        continue;
      }

      // Guard fuzzy matching carefully so unrelated short tokens do not bleed in.
      const allowed = maxAllowedDistance(Math.min(qt.length, tt.length));
      if (allowed > 0) {
        const d = damerauLevenshtein(qt, tt, allowed);
        if (d <= allowed && d + 2 < bestRank) {
          // Also check that similarity ratio is reasonable (prevents e.g. 2 edits on 4 chars).
          const maxLen = Math.max(qt.length, tt.length);
          if (d / maxLen <= 0.4) {
            bestIdx = i;
            bestRank = d + 2;
            bestDist = d;
          }
        }
      }
    }

    if (bestIdx === -1) {
      return {
        allMatched: false,
        exactOrPrefixOnly: false,
        totalDistance: Infinity,
        matchedTerms: [],
        typoPairs: [],
      };
    }

    used.add(bestIdx);
    const matchedTarget = targetTokens[bestIdx];
    totalDistance += bestDist;

    if (bestDist === 0) {
      matchedTerms.push(qt);
    } else {
      exactOrPrefixOnly = false;
      matchedTerms.push(matchedTarget);
      typoPairs.push({ query: qt, target: matchedTarget, distance: bestDist });
    }
  }

  return {
    allMatched: true,
    exactOrPrefixOnly,
    totalDistance,
    matchedTerms,
    typoPairs,
  };
}

function formatTypoDetail(
  typoPairs: Array<{ query: string; target: string; distance: number }>,
): string | undefined {
  if (typoPairs.length === 0) return undefined;
  const formatted = typoPairs
    .slice(0, 2)
    .map((pair) => `"${pair.target}" for "${pair.query}"`)
    .join(', ');
  return `Matched ${formatted}`;
}

/**
 * Evaluate a single company against the pre-normalized query.
 * Returns the highest-scoring match reason, or `null` if no match qualifies.
 */
function scoreCompany(
  company: IndexedCompany,
  qBasic: string,
  qCanonical: string,
  qCore: string,
  qCoreTokens: string[],
  qCin: string,
  isCinQuery: boolean,
  isLegalOnly: boolean,
  qRawCollapsed: string,
): SearchMatch | null {
  // 1. CIN exact match (highest possible priority)
  if (qCin.length >= 15 && company.cinNormalized === qCin) {
    return {
      kind: 'exact_cin',
      field: 'cin',
      score: SCORE_TIERS.EXACT_CIN,
      label: 'Exact CIN match',
      highlightTerms: [company.companyNumber],
    };
  }

  // 2. Partial / suffix / prefix CIN match
  if (isCinQuery && company.cinNormalized.includes(qCin)) {
    const isSuffix = company.cinNormalized.endsWith(qCin);
    const isPrefix = company.cinNormalized.startsWith(qCin);
    const bonus = isPrefix ? 25 : isSuffix ? 20 : Math.min(qCin.length, 15);
    return {
      kind: 'partial_cin',
      field: 'cin',
      score: SCORE_TIERS.PARTIAL_CIN + bonus,
      label: isSuffix ? 'CIN number ending match' : isPrefix ? 'CIN prefix match' : 'Partial CIN match',
      highlightTerms: [qCin],
    };
  }

  // 3. Guarded fuzzy CIN match (only when user typed a full 21-char CIN with 1–2 typos)
  if (isFullCinShape(qCin) || (isCinQuery && qCin.length >= 19 && qCin.length <= 22)) {
    const cinDist = damerauLevenshtein(qCin, company.cinNormalized, 2);
    if (cinDist <= 2) {
      return {
        kind: 'fuzzy_cin',
        field: 'cin',
        score: SCORE_TIERS.FUZZY_CIN - cinDist * 20,
        label: 'Similar CIN (verify carefully)',
        detail: `${cinDist} character${cinDist === 1 ? '' : 's'} different from your query`,
        highlightTerms: [],
        isCaution: true,
      };
    }
  }

  // Special case: user typed only legal/qualifier words like "pvt ltd", "limited", or "india".
  if (isLegalOnly) {
    if (company.nameCanonical.includes(qCanonical)) {
      return {
        kind: 'tokens_name',
        field: 'name',
        score: SCORE_TIERS.TOKENS_NAME,
        label: 'Legal name term match',
        highlightTerms: qRawCollapsed.split(' ').filter(Boolean),
      };
    }
    if (company.oldNameCanonical && company.oldNameCanonical.includes(qCanonical)) {
      return {
        kind: 'tokens_old_name',
        field: 'old_name',
        score: SCORE_TIERS.TOKENS_OLD_NAME,
        label: 'Matched previous name',
        detail: `Formerly ${company.oldName}`,
        highlightTerms: qRawCollapsed.split(' ').filter(Boolean),
      };
    }
    return null;
  }

  if (!qCore) return null;

  // 4. Exact current-name tiers (raw -> canonical abbreviation)
  if (company.nameBasic === qBasic) {
    return {
      kind: 'exact_name',
      field: 'name',
      score: SCORE_TIERS.EXACT_NAME,
      label: 'Exact name match',
      highlightTerms: qCoreTokens,
    };
  }
  if (company.nameCanonical === qCanonical) {
    return {
      kind: 'exact_name_canonical',
      field: 'name',
      score: SCORE_TIERS.EXACT_NAME_CANONICAL,
      label: 'Exact name match',
      detail: 'Matched abbreviation variation',
      highlightTerms: qCoreTokens,
    };
  }

  // 5. Exact previous-name tiers (checked above suffix-stripped core match on current name
  // so searching an exact former legal name puts the renamed entity above different entity types).
  if (company.oldName) {
    if (company.oldNameBasic === qBasic) {
      return {
        kind: 'exact_old_name',
        field: 'old_name',
        score: SCORE_TIERS.EXACT_OLD_NAME,
        label: 'Matched previous name',
        detail: `Formerly ${company.oldName}`,
        highlightTerms: qCoreTokens,
      };
    }
    if (company.oldNameCanonical === qCanonical) {
      return {
        kind: 'exact_old_name_canonical',
        field: 'old_name',
        score: SCORE_TIERS.EXACT_OLD_NAME_CANONICAL,
        label: 'Matched previous name',
        detail: `Formerly ${company.oldName} (abbreviation normalized)`,
        highlightTerms: qCoreTokens,
      };
    }
  }

  // 5b. Core current-name match (ignoring India/(India) and legal suffix)
  if (company.nameCore === qCore) {
    return {
      kind: 'exact_name_core',
      field: 'name',
      score: SCORE_TIERS.EXACT_NAME_CORE,
      label: 'Exact core name match',
      detail: company.name.toLowerCase().includes('india')
        ? 'Matched ignoring "(India)" / legal suffix'
        : 'Matched ignoring legal suffix',
      highlightTerms: qCoreTokens,
    };
  }

  // 5c. Core previous-name match
  if (company.oldName && company.oldNameCore === qCore) {
    return {
      kind: 'exact_old_name_core',
      field: 'old_name',
      score: SCORE_TIERS.EXACT_OLD_NAME_CORE,
      label: 'Matched previous name',
      detail: `Formerly ${company.oldName}`,
      highlightTerms: qCoreTokens,
    };
  }

  // 6. Prefix match on current name
  if (company.nameCore.startsWith(qCore) || company.nameCanonical.startsWith(qCanonical)) {
    const lengthBonus = Math.round((qCore.length / Math.max(company.nameCore.length, 1)) * 20);
    return {
      kind: 'prefix_name',
      field: 'name',
      score: SCORE_TIERS.PREFIX_NAME + lengthBonus,
      label: 'Name prefix match',
      highlightTerms: qCoreTokens,
    };
  }

  // 7. Token matching on current name (exact/prefix first, otherwise fuzzy)
  const nameEval = matchTokens(qCoreTokens, company.nameCoreTokens);
  if (nameEval.allMatched && nameEval.exactOrPrefixOnly) {
    const extraTokenPenalty = Math.max(0, company.nameCoreTokens.length - qCoreTokens.length) * 3;
    return {
      kind: 'tokens_name',
      field: 'name',
      score: SCORE_TIERS.TOKENS_NAME - extraTokenPenalty,
      label: 'Partial name match',
      highlightTerms: nameEval.matchedTerms,
    };
  }

  // 8. Prefix & exact/prefix token match on previous name (beats fuzzy current name!)
  if (company.oldName && company.oldNameCore && company.oldNameCanonical) {
    if (company.oldNameCore.startsWith(qCore) || company.oldNameCanonical.startsWith(qCanonical)) {
      return {
        kind: 'prefix_old_name',
        field: 'old_name',
        score: SCORE_TIERS.PREFIX_OLD_NAME,
        label: 'Matched previous name',
        detail: `Formerly ${company.oldName}`,
        highlightTerms: qCoreTokens,
      };
    }

    const oldEval = matchTokens(qCoreTokens, company.oldNameCoreTokens);
    if (oldEval.allMatched && oldEval.exactOrPrefixOnly) {
      return {
        kind: 'tokens_old_name',
        field: 'old_name',
        score: SCORE_TIERS.TOKENS_OLD_NAME,
        label: 'Matched previous name',
        detail: `Formerly ${company.oldName}`,
        highlightTerms: oldEval.matchedTerms,
      };
    }

    // Store fuzzy old-name candidate if better than nothing after checking fuzzy current name.
    if (nameEval.allMatched) {
      return {
        kind: 'fuzzy_name',
        field: 'name',
        score: SCORE_TIERS.FUZZY_NAME - nameEval.totalDistance * 25,
        label: 'Similar spelling',
        detail: formatTypoDetail(nameEval.typoPairs),
        highlightTerms: nameEval.matchedTerms,
      };
    }

    if (oldEval.allMatched) {
      const typoDetail = formatTypoDetail(oldEval.typoPairs);
      return {
        kind: 'fuzzy_old_name',
        field: 'old_name',
        score: SCORE_TIERS.FUZZY_OLD_NAME - oldEval.totalDistance * 25,
        label: 'Similar previous name',
        detail: typoDetail ?? `Formerly ${company.oldName}`,
        highlightTerms: oldEval.matchedTerms,
      };
    }
  } else if (nameEval.allMatched) {
    return {
      kind: 'fuzzy_name',
      field: 'name',
      score: SCORE_TIERS.FUZZY_NAME - nameEval.totalDistance * 25,
      label: 'Similar spelling',
      detail: formatTypoDetail(nameEval.typoPairs),
      highlightTerms: nameEval.matchedTerms,
    };
  }

  // 9. Handle merged/missing spaces (e.g., "blue peak" <-> "bluepeak")
  const qCompact = qCore.replace(/\s+/g, '');
  if (qCompact.length >= 5) {
    const nameCompact = company.nameCore.replace(/\s+/g, '');
    const maxCompactDist = qCompact.length >= 10 ? 2 : 1;
    if (nameCompact.startsWith(qCompact)) {
      return {
        kind: 'tokens_name',
        field: 'name',
        score: SCORE_TIERS.TOKENS_NAME - 10,
        label: 'Partial name match',
        detail: 'Matched ignoring spaces',
        highlightTerms: company.nameCoreTokens.slice(0, 1),
      };
    }
    const compactDist = damerauLevenshtein(qCompact, nameCompact, maxCompactDist);
    if (compactDist <= maxCompactDist) {
      return {
        kind: 'fuzzy_name',
        field: 'name',
        score: SCORE_TIERS.FUZZY_NAME - compactDist * 30 - 10,
        label: 'Similar spelling',
        detail: 'Matched ignoring spacing / typo',
        highlightTerms: company.nameCoreTokens,
      };
    }
    if (company.oldNameCore) {
      const oldCompact = company.oldNameCore.replace(/\s+/g, '');
      const oldCompactDist = damerauLevenshtein(qCompact, oldCompact, maxCompactDist);
      if (oldCompactDist <= maxCompactDist) {
        return {
          kind: 'fuzzy_old_name',
          field: 'old_name',
          score: SCORE_TIERS.FUZZY_OLD_NAME - oldCompactDist * 30 - 10,
          label: 'Similar previous name',
          detail: `Formerly ${company.oldName}`,
          highlightTerms: company.oldNameCoreTokens,
        };
      }
    }
  }

  return null;
}

const MIN_SUGGESTION_TOKEN_LENGTH = 3;
const MIN_SUGGESTION_SIMILARITY = 0.55;
const MAX_SUGGESTION_DISTANCE = 3;

interface SuggestionCandidate {
  text: string;
  dist: number;
  similarity: number;
}

/**
 * Compute genuinely relevant suggestions ranked by normalized Damerau-Levenshtein similarity.
 * Never returns unrelated words or hardcoded fallback examples.
 */
function rankVocabCandidates(
  token: string,
  vocab: Map<string, string>,
  limit: number,
): SuggestionCandidate[] {
  if (token.length < MIN_SUGGESTION_TOKEN_LENGTH) return [];

  const scored: SuggestionCandidate[] = [];
  for (const [lower, display] of vocab.entries()) {
    if (lower === token) continue;
    const maxLen = Math.max(token.length, lower.length);
    const dist = damerauLevenshtein(token, lower, MAX_SUGGESTION_DISTANCE);
    if (dist > MAX_SUGGESTION_DISTANCE) continue;

    const similarity = 1 - dist / maxLen;
    if (similarity < MIN_SUGGESTION_SIMILARITY) continue;

    scored.push({ text: display, dist, similarity });
  }

  scored.sort(
    (a, b) =>
      b.similarity - a.similarity ||
      a.dist - b.dist ||
      a.text.localeCompare(b.text),
  );

  return scored.slice(0, limit);
}

/** Generate helpful, genuinely relevant "Did you mean?" suggestions from real dataset tokens. */
function buildSuggestions(index: IndexedCompany[], queryCore: string): DidYouMeanSuggestion[] {
  const tokens = queryCore.split(' ').filter(Boolean);
  const firstToken = tokens[0] ?? '';

  // For very short (1-2 char) or empty/symbol-only queries, return no suggestions
  // so EmptyState shows clear search guidance instead of unrelated companies.
  if (firstToken.length < MIN_SUGGESTION_TOKEN_LENGTH) {
    return [];
  }

  const vocab = new Map<string, string>();
  for (const company of index) {
    if (company.nameCoreTokens[0]) {
      const word = company.nameCoreTokens[0];
      if (!vocab.has(word)) vocab.set(word, company.name.split(' ')[0]);
    }
    if (company.nameCoreTokens[1]) {
      const word = company.nameCoreTokens[1];
      if (!vocab.has(word)) vocab.set(word, company.name.split(' ')[1]);
    }
    if (company.oldName && company.oldNameCoreTokens[0]) {
      const word = company.oldNameCoreTokens[0];
      if (!vocab.has(word)) vocab.set(word, company.oldName.split(' ')[0]);
    }
    if (company.oldName && company.oldNameCoreTokens[1]) {
      const word = company.oldNameCoreTokens[1];
      if (!vocab.has(word)) vocab.set(word, company.oldName.split(' ')[1]);
    }
  }

  // If the first word is an exact real term in the dataset, suggest the shorter term
  // plus any genuinely close match for the second word (never unrelated terms).
  if (tokens.length > 1 && vocab.has(firstToken)) {
    const exactWord = vocab.get(firstToken)!;
    const suggestions: DidYouMeanSuggestion[] = [
      { text: exactWord, reason: 'Try searching a shorter company name' },
    ];
    const secondToken = tokens[1];
    if (secondToken && secondToken.length >= MIN_SUGGESTION_TOKEN_LENGTH) {
      for (const item of rankVocabCandidates(secondToken, vocab, 2)) {
        suggestions.push({
          text: `${exactWord} ${item.text}`,
          reason: `Similar to "${secondToken}" (${Math.round(item.similarity * 100)}% match)`,
        });
      }
    }
    return suggestions;
  }

  return rankVocabCandidates(firstToken, vocab, 3).map((item) => ({
    text: item.text,
    reason: `Similar to "${firstToken}" (${Math.round(item.similarity * 100)}% match)`,
  }));
}

function compareResults(a: SearchResult, b: SearchResult, sort: SortOption, hasQuery: boolean): number {
  if (sort === 'name_asc') {
    return (
      a.company.name.localeCompare(b.company.name) ||
      a.company.companyNumber.localeCompare(b.company.companyNumber)
    );
  }
  if (sort === 'incorporated_desc') {
    return (
      b.company.incorporated.localeCompare(a.company.incorporated) ||
      a.company.name.localeCompare(b.company.name)
    );
  }
  if (sort === 'incorporated_asc') {
    return (
      a.company.incorporated.localeCompare(b.company.incorporated) ||
      a.company.name.localeCompare(b.company.name)
    );
  }
  if (sort === 'capital_desc') {
    return (
      b.company.paidUpCapitalInr - a.company.paidUpCapitalInr ||
      a.company.name.localeCompare(b.company.name)
    );
  }

  // Default: relevance (with score tiers first when searching, Active first on ties or empty browse)
  if (hasQuery && a.match.score !== b.match.score) {
    return b.match.score - a.match.score;
  }

  const statusDiff = getStatusPriority(a.company.status) - getStatusPriority(b.company.status);
  if (statusDiff !== 0) return statusDiff;

  return (
    a.company.name.localeCompare(b.company.name) ||
    a.company.incorporated.localeCompare(b.company.incorporated) ||
    a.company.companyNumber.localeCompare(b.company.companyNumber)
  );
}

/** Count duplicate exact current names inside a result set so UI can highlight near-twins. */
function computeDuplicateNameCounts(results: SearchResult[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { company } of results) {
    const key = company.name.toLowerCase();
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

/**
 * Main search + filter + sort pipeline.
 * Pure function — easy to reason about, unit test, and explain in an interview.
 */
export function runCompanySearch(
  index: IndexedCompany[],
  rawQuery: string,
  filters: FilterState,
  sort: SortOption = 'relevance',
): SearchResponse {
  const sanitized = sanitizeQuery(rawQuery);
  const effectiveQuery = sanitized.effective;

  // Empty search -> return the full browsable registry with Active companies first.
  if (!effectiveQuery) {
    const allResults: SearchResult[] = index.map((company) => ({
      company,
      match: {
        kind: 'none',
        field: 'none',
        score: 0,
        label: '',
        highlightTerms: [],
      },
    }));

    const filtered = applyFilters(allResults, filters);
    filtered.sort((a, b) => compareResults(a, b, sort, false));

    return {
      query: rawQuery,
      effectiveQuery: '',
      isQueryTruncated: sanitized.truncated,
      results: filtered,
      unfilteredResults: allResults,
      totalBeforeFilters: allResults.length,
      hiddenByFiltersCount: allResults.length - filtered.length,
      duplicateNameCounts: computeDuplicateNameCounts(filtered),
      suggestions: [],
    };
  }

  const qBasic = normalizeBasic(effectiveQuery);
  const qCanonical = normalizeCanonical(effectiveQuery);
  const qCore = normalizeCore(effectiveQuery);
  const qCoreTokens = tokenize(effectiveQuery, true);
  const qCin = normalizeCin(effectiveQuery);
  const isCinQuery = looksLikeCinQuery(effectiveQuery);
  const isLegalOnly = isLegalOnlyQuery(effectiveQuery);

  // If the user typed only symbols (e.g., "@@@###!!!"), return zero matches cleanly.
  if (!qBasic && !qCin) {
    return {
      query: rawQuery,
      effectiveQuery,
      isQueryTruncated: sanitized.truncated,
      results: [],
      unfilteredResults: [],
      totalBeforeFilters: 0,
      hiddenByFiltersCount: 0,
      duplicateNameCounts: {},
      suggestions: buildSuggestions(index, ''),
    };
  }

  const unmatchedFiltered: SearchResult[] = [];
  for (const company of index) {
    const match = scoreCompany(
      company,
      qBasic,
      qCanonical,
      qCore,
      qCoreTokens,
      qCin,
      isCinQuery,
      isLegalOnly,
      qBasic,
    );
    if (match) {
      unmatchedFiltered.push({ company, match });
    }
  }

  const filtered = applyFilters(unmatchedFiltered, filters);
  filtered.sort((a, b) => compareResults(a, b, sort, true));

  const hiddenByFiltersCount = unmatchedFiltered.length - filtered.length;
  const suggestions =
    filtered.length === 0 && unmatchedFiltered.length === 0
      ? buildSuggestions(index, qCore)
      : [];

  return {
    query: rawQuery,
    effectiveQuery,
    isQueryTruncated: sanitized.truncated,
    results: filtered,
    unfilteredResults: unmatchedFiltered,
    totalBeforeFilters: unmatchedFiltered.length,
    hiddenByFiltersCount,
    duplicateNameCounts: computeDuplicateNameCounts(filtered),
    suggestions,
  };
}
