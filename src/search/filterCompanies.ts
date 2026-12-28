import type { Company, FilterState, SearchResult } from '../types/company';

export interface FilterFacets {
  states: string[];
  statuses: string[];
}

export const INITIAL_FILTERS: FilterState = {
  state: '',
  status: '',
};

/** Extract unique, sorted filter options directly from the loaded CSV data. */
export function extractFilterFacets(companies: Company[]): FilterFacets {
  const stateSet = new Set<string>();
  const statusSet = new Set<string>();

  for (const company of companies) {
    if (company.state) stateSet.add(company.state);
    if (company.status) statusSet.add(company.status);
  }

  const statusOrder = ['Active', 'Amalgamated', 'Under Liquidation', 'Strike Off'];
  const statuses = Array.from(statusSet).sort((a, b) => {
    const ia = statusOrder.indexOf(a);
    const ib = statusOrder.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  return {
    states: Array.from(stateSet).sort((a, b) => a.localeCompare(b)),
    statuses,
  };
}

/** Apply active State and Status filters to a list of search results. */
export function applyFilters(results: SearchResult[], filters: FilterState): SearchResult[] {
  if (!filters.state && !filters.status) {
    return [...results];
  }

  return results.filter(({ company }) => {
    if (filters.state && company.state !== filters.state) return false;
    if (filters.status && company.status !== filters.status) return false;
    return true;
  });
}

/** Compute dynamic counts for each state/status option while respecting the *other* filter. */
export function computeFacetCounts(
  unfilteredSearchResults: SearchResult[],
  facets: FilterFacets,
  activeFilters: FilterState,
): {
  stateCounts: Record<string, number>;
  statusCounts: Record<string, number>;
} {
  const stateCounts: Record<string, number> = {};
  const statusCounts: Record<string, number> = {};

  for (const state of facets.states) stateCounts[state] = 0;
  for (const status of facets.statuses) statusCounts[status] = 0;

  for (const { company } of unfilteredSearchResults) {
    if (!activeFilters.status || company.status === activeFilters.status) {
      stateCounts[company.state] = (stateCounts[company.state] ?? 0) + 1;
    }
    if (!activeFilters.state || company.state === activeFilters.state) {
      statusCounts[company.status] = (statusCounts[company.status] ?? 0) + 1;
    }
  }

  return { stateCounts, statusCounts };
}

export function hasActiveFilters(filters: FilterState): boolean {
  return Boolean(filters.state || filters.status);
}
