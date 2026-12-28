import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { parseCompaniesCsv } from '../src/data/loadCompanies';
import {
  computeFacetCounts,
  extractFilterFacets,
  INITIAL_FILTERS,
} from '../src/search/filterCompanies';
import { buildSearchIndex, runCompanySearch } from '../src/search/searchEngine';
import type { Company, IndexedCompany } from '../src/types/company';

let companies: Company[];
let index: IndexedCompany[];

beforeAll(() => {
  const csv = readFileSync(resolve(process.cwd(), 'public/data/companies.csv'), 'utf-8');
  companies = parseCompaniesCsv(csv).companies;
  index = buildSearchIndex(companies);
});

describe('filterCompanies', () => {
  it('extracts all 10 sorted states and 4 statuses in priority order', () => {
    const facets = extractFilterFacets(companies);
    expect(facets.states).toHaveLength(10);
    expect(facets.states[0]).toBe('Delhi');
    expect(facets.statuses).toEqual([
      'Active',
      'Amalgamated',
      'Under Liquidation',
      'Strike Off',
    ]);
  });

  it('filters accurately by state, status, and combined filters', () => {
    const byState = runCompanySearch(index, '', { state: 'Kerala', status: '' });
    expect(byState.results).toHaveLength(52);
    expect(byState.results.every((r) => r.company.state === 'Kerala')).toBe(true);

    const byStatus = runCompanySearch(index, '', { state: '', status: 'Active' });
    expect(byStatus.results).toHaveLength(339);

    const combined = runCompanySearch(index, '', { state: 'Rajasthan', status: 'Strike Off' });
    expect(combined.results.length).toBeGreaterThan(0);
    expect(
      combined.results.every(
        (r) => r.company.state === 'Rajasthan' && r.company.status === 'Strike Off',
      ),
    ).toBe(true);
  });

  it('reports hiddenByFiltersCount when filters hide all search matches', () => {
    // U16488TG1997PTC100685 is in Telangana and Active
    const hidden = runCompanySearch(index, 'U16488TG1997PTC100685', {
      state: 'Kerala',
      status: 'Strike Off',
    });
    expect(hidden.results).toHaveLength(0);
    expect(hidden.totalBeforeFilters).toBe(1);
    expect(hidden.hiddenByFiltersCount).toBe(1);
  });

  it('computes dynamic facet counts respecting the other active filter', () => {
    const facets = extractFilterFacets(companies);
    const search = runCompanySearch(index, '', INITIAL_FILTERS);
    const counts = computeFacetCounts(search.unfilteredResults, facets, {
      state: 'Kerala',
      status: '',
    });

    const totalKeralaByStatus = Object.values(counts.statusCounts).reduce((a, b) => a + b, 0);
    expect(totalKeralaByStatus).toBe(52);
    expect(counts.stateCounts['Kerala']).toBe(52);
  });
});
