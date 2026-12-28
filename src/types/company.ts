export type CompanyStatus =
  | 'Active'
  | 'Amalgamated'
  | 'Under Liquidation'
  | 'Strike Off'
  | (string & {});

export interface Company {
  companyNumber: string;
  name: string;
  oldName: string | null;
  state: string;
  incorporated: string;
  status: CompanyStatus;
  paidUpCapitalInr: number;
  entityType: 'Private' | 'Public' | 'Other';
}

export interface IndexedCompany extends Company {
  cinNormalized: string;
  nameBasic: string;
  nameCanonical: string;
  nameCore: string;
  nameCoreTokens: string[];
  oldNameBasic: string | null;
  oldNameCanonical: string | null;
  oldNameCore: string | null;
  oldNameCoreTokens: string[];
}

export type MatchKind =
  | 'none'
  | 'exact_cin'
  | 'partial_cin'
  | 'fuzzy_cin'
  | 'exact_name'
  | 'exact_name_canonical'
  | 'exact_name_core'
  | 'exact_old_name'
  | 'exact_old_name_canonical'
  | 'exact_old_name_core'
  | 'prefix_name'
  | 'tokens_name'
  | 'prefix_old_name'
  | 'tokens_old_name'
  | 'fuzzy_name'
  | 'fuzzy_old_name';

export interface SearchMatch {
  kind: MatchKind;
  field: 'none' | 'cin' | 'name' | 'old_name';
  /** Higher is better. Exact tiers are strictly separated by numeric gaps. */
  score: number;
  label: string;
  detail?: string;
  /** Tokens or substrings matched, used for safe UI highlighting. */
  highlightTerms: string[];
  /** Present when a near-CIN typo was detected so UI can show a caution note. */
  isCaution?: boolean;
}

export interface SearchResult {
  company: IndexedCompany;
  match: SearchMatch;
}

export type SortOption = 'relevance' | 'name_asc' | 'incorporated_desc' | 'incorporated_asc' | 'capital_desc';

export interface FilterState {
  state: string;
  status: string;
}

export interface DidYouMeanSuggestion {
  text: string;
  reason: string;
}

export interface SearchResponse {
  query: string;
  effectiveQuery: string;
  isQueryTruncated: boolean;
  /** Matches after search ranking AND active filters. */
  results: SearchResult[];
  /** Matches before state/status filters (used to compute accurate facet counts). */
  unfilteredResults: SearchResult[];
  /** Total matches across the entire dataset before state/status filters. */
  totalBeforeFilters: number;
  /** True when the search itself had hits, but active filters hid them all. */
  hiddenByFiltersCount: number;
  /** Count of companies grouped by exact lowercased current name inside `results`. */
  duplicateNameCounts: Record<string, number>;
  /** Helpful query suggestions when there are zero results. */
  suggestions: DidYouMeanSuggestion[];
}

export interface LoadCompaniesResult {
  companies: Company[];
  skippedRows: number;
  warnings: string[];
}
