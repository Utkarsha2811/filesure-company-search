import { useMemo } from 'react';
import {
  computeFacetCounts,
  extractFilterFacets,
} from '../search/filterCompanies';
import { buildSearchIndex, runCompanySearch } from '../search/searchEngine';
import type { Company, FilterState, SortOption } from '../types/company';

/**
 * Memoized search & facet orchestration over the loaded company list.
 * Index building runs once when `companies` changes; keystroke queries run in ~1-3ms.
 */
export function useCompanySearch(
  companies: Company[],
  query: string,
  filters: FilterState,
  sort: SortOption,
) {
  const index = useMemo(() => buildSearchIndex(companies), [companies]);
  const facets = useMemo(() => extractFilterFacets(companies), [companies]);

  const response = useMemo(
    () => runCompanySearch(index, query, filters, sort),
    [index, query, filters, sort],
  );

  const facetCounts = useMemo(
    () => computeFacetCounts(response.unfilteredResults, facets, filters),
    [response.unfilteredResults, facets, filters],
  );

  return {
    facets,
    facetCounts,
    response,
  };
}
