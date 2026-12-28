import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { EmptyState } from './components/EmptyState';
import { ErrorState } from './components/ErrorState';
import { FilterBar } from './components/FilterBar';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { Pagination } from './components/Pagination';
import { ResultCard } from './components/ResultCard';
import { SearchHero } from './components/SearchHero';
import { useCompanies } from './hooks/useCompanies';
import { useCompanySearch } from './hooks/useCompanySearch';
import { INITIAL_FILTERS } from './search/filterCompanies';
import type { FilterState, SortOption } from './types/company';

const PAGE_SIZE = 25;

function readInitialUrlState(): { query: string; filters: FilterState; sort: SortOption } {
  if (typeof window === 'undefined') {
    return { query: '', filters: INITIAL_FILTERS, sort: 'relevance' };
  }
  const params = new URLSearchParams(window.location.search);
  const sortParam = params.get('sort') as SortOption | null;
  const validSorts: SortOption[] = [
    'relevance',
    'name_asc',
    'incorporated_desc',
    'incorporated_asc',
    'capital_desc',
  ];

  return {
    query: params.get('q') ?? '',
    filters: {
      state: params.get('state') ?? '',
      status: params.get('status') ?? '',
    },
    sort: sortParam && validSorts.includes(sortParam) ? sortParam : 'relevance',
  };
}

export function App() {
  const initialState = useMemo(() => readInitialUrlState(), []);
  const { companies, loading, error, warnings, skippedRows, reload } = useCompanies();

  const [query, setQuery] = useState(initialState.query);
  const [filters, setFilters] = useState<FilterState>(initialState.filters);
  const [sort, setSort] = useState<SortOption>(initialState.sort);
  const [currentPage, setCurrentPage] = useState(1);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const resultsTopRef = useRef<HTMLDivElement | null>(null);

  const { facets, facetCounts, response } = useCompanySearch(companies, query, filters, sort);

  // Keep URL query params in sync so searches are shareable and survive refresh.
  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (filters.state) params.set('state', filters.state);
    if (filters.status) params.set('status', filters.status);
    if (sort !== 'relevance') params.set('sort', sort);

    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [query, filters, sort]);

  // Reset to page 1 whenever search criteria change.
  useEffect(() => {
    setCurrentPage(1);
  }, [query, filters.state, filters.status, sort]);

  // Keyboard shortcuts: `/` focuses search, `Escape` clears search when focused inside it.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (event.key === '/' && !isEditable && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key === 'Escape' && target === searchInputRef.current && query) {
        event.preventDefault();
        setQuery('');
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [query]);

  // Clear invalid URL filter values once facets load from the CSV.
  useEffect(() => {
    if (loading || companies.length === 0) return;
    if (filters.state && !facets.states.includes(filters.state)) {
      setFilters((prev) => ({ ...prev, state: '' }));
    }
    if (filters.status && !facets.statuses.includes(filters.status)) {
      setFilters((prev) => ({ ...prev, status: '' }));
    }
  }, [loading, companies.length, facets, filters.state, filters.status]);

  const totalMatching = response.results.length;
  const totalPages = Math.max(1, Math.ceil(totalMatching / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const pageResults = response.results.slice(startIndex, startIndex + PAGE_SIZE);
  const pageStart = totalMatching === 0 ? 0 : startIndex + 1;
  const pageEnd = Math.min(startIndex + PAGE_SIZE, totalMatching);

  function handlePageChange(nextPage: number) {
    const clamped = Math.max(1, Math.min(nextPage, totalPages));
    setCurrentPage(clamped);
    // Scroll reliably after React commits the new page slice (offset for sticky 56px header).
    window.requestAnimationFrame(() => {
      const target = resultsTopRef.current;
      if (target) {
        const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 64);
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  }

  function handleClearFilters() {
    setFilters(INITIAL_FILTERS);
  }

  function handleResetAll() {
    setQuery('');
    setFilters(INITIAL_FILTERS);
    setSort('relevance');
    setCurrentPage(1);
    searchInputRef.current?.focus();
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <a
        href="#results-region"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-blue-700 focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to search results
      </a>

      <Header totalRecords={companies.length} onReset={handleResetAll} />

      <main className="flex-1">
        <SearchHero
          query={query}
          isQueryTruncated={response.isQueryTruncated}
          onQueryChange={setQuery}
          onClear={() => setQuery('')}
          inputRef={searchInputRef}
        />

        <div
          id="results-region"
          ref={resultsTopRef}
          className="mx-auto max-w-5xl scroll-mt-16 px-4 py-6 sm:px-6 sm:py-7"
        >
          {loading ? (
            <LoadingSkeleton />
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : (
            <>
              {(skippedRows > 0 || warnings.length > 0) && (
                <div
                  role="status"
                  className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  <p>
                    Loaded {companies.length} records
                    {skippedRows > 0 ? ` (${skippedRows} incomplete row(s) skipped)` : ''}.
                    {warnings[0] ? ` ${warnings[0]}` : ''}
                  </p>
                </div>
              )}

              <FilterBar
                facets={facets}
                stateCounts={facetCounts.stateCounts}
                statusCounts={facetCounts.statusCounts}
                filters={filters}
                sort={sort}
                hasQuery={Boolean(response.effectiveQuery)}
                totalMatching={totalMatching}
                pageStart={pageStart}
                pageEnd={pageEnd}
                totalBeforeFilters={response.totalBeforeFilters}
                onStateChange={(state) => setFilters((prev) => ({ ...prev, state }))}
                onStatusChange={(status) => setFilters((prev) => ({ ...prev, status }))}
                onSortChange={setSort}
                onClearFilters={handleClearFilters}
              />

              {/* Subtle helper note when multiple results share the same exact registered name */}
              {response.effectiveQuery &&
                Object.values(response.duplicateNameCounts).some((count) => count > 1) && (
                  <p className="mt-4 rounded-lg border border-slate-200 bg-slate-100/70 px-3.5 py-2 text-xs text-slate-600">
                    Multiple companies in these results share the same registered name. Check the{' '}
                    <span className="font-medium text-slate-800">CIN</span>,{' '}
                    <span className="font-medium text-slate-800">State</span>,{' '}
                    <span className="font-medium text-slate-800">Incorporation Date</span>, and{' '}
                    <span className="font-medium text-slate-800">Status</span> to confirm the right entity.
                  </p>
                )}

              <div className="mt-4 space-y-3">
                {totalMatching === 0 ? (
                  <EmptyState
                    query={response.effectiveQuery}
                    filters={filters}
                    hiddenByFiltersCount={response.hiddenByFiltersCount}
                    suggestions={response.suggestions}
                    onClearFilters={handleClearFilters}
                    onClearAll={handleResetAll}
                    onSelectSuggestion={(text) => {
                      setQuery(text);
                      searchInputRef.current?.focus();
                    }}
                  />
                ) : (
                  pageResults.map((result) => (
                    <ResultCard
                      key={result.company.companyNumber}
                      result={result}
                      duplicateNameCount={
                        response.duplicateNameCounts[result.company.name.toLowerCase()] ?? 1
                      }
                    />
                  ))
                )}
              </div>

              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default App;
