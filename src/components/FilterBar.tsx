import { ChevronDown, Filter, RotateCcw, X } from 'lucide-react';
import type { FilterFacets } from '../search/filterCompanies';
import { hasActiveFilters } from '../search/filterCompanies';
import type { FilterState, SortOption } from '../types/company';

interface FilterBarProps {
  facets: FilterFacets;
  stateCounts: Record<string, number>;
  statusCounts: Record<string, number>;
  filters: FilterState;
  sort: SortOption;
  hasQuery: boolean;
  totalMatching: number;
  pageStart: number;
  pageEnd: number;
  totalBeforeFilters: number;
  onStateChange: (state: string) => void;
  onStatusChange: (status: string) => void;
  onSortChange: (sort: SortOption) => void;
  onClearFilters: () => void;
}

export function FilterBar({
  facets,
  stateCounts,
  statusCounts,
  filters,
  sort,
  hasQuery,
  totalMatching,
  pageStart,
  pageEnd,
  totalBeforeFilters,
  onStateChange,
  onStatusChange,
  onSortChange,
  onClearFilters,
}: FilterBarProps) {
  const filtersActive = hasActiveFilters(filters);

  return (
    <div className="space-y-3">
      {/* Primary controls row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
          <div className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 sm:inline-flex">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filter</span>
          </div>

          <label className="sr-only" htmlFor="filter-state">
            Filter by state
          </label>
          <div className="relative">
            <select
              id="filter-state"
              value={filters.state}
              onChange={(e) => onStateChange(e.target.value)}
              className="fs-select w-full rounded-lg border border-slate-300 bg-white pr-8 pl-3 text-sm text-slate-800 shadow-xs transition-colors hover:border-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none sm:w-auto"
            >
              <option value="">All states ({totalBeforeFilters})</option>
              {facets.states.map((state) => (
                <option key={state} value={state}>
                  {state} ({stateCounts[state] ?? 0})
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

          <label className="sr-only" htmlFor="filter-status">
            Filter by company status
          </label>
          <div className="relative sm:hidden">
            <select
              id="filter-status"
              value={filters.status}
              onChange={(e) => onStatusChange(e.target.value)}
              className="fs-select w-full rounded-lg border border-slate-300 bg-white pr-8 pl-3 text-sm text-slate-800 shadow-xs transition-colors hover:border-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
            >
              <option value="">All statuses</option>
              {facets.statuses.map((status) => (
                <option key={status} value={status}>
                  {status} ({statusCounts[status] ?? 0})
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

          {filtersActive && (
            <button
              type="button"
              onClick={onClearFilters}
              className="col-span-2 inline-flex h-9 w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:col-span-1"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <p className="text-xs text-slate-600 tabular-nums" aria-live="polite" role="status">
            {totalMatching === 0 ? (
              <span>No companies matched</span>
            ) : (
              <span>
                Showing <span className="font-semibold text-slate-900">{pageStart}–{pageEnd}</span>{' '}
                of <span className="font-semibold text-slate-900">{totalMatching}</span>{' '}
                {totalMatching === 1 ? 'company' : 'companies'}
              </span>
            )}
          </p>

          <label className="sr-only" htmlFor="sort-order">
            Sort results
          </label>
          <div className="relative">
            <select
              id="sort-order"
              value={sort}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="fs-select rounded-lg border border-slate-300 bg-white pr-8 pl-2.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:border-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
            >
              <option value="relevance">{hasQuery ? 'Sort: Relevance' : 'Sort: Active first'}</option>
              <option value="name_asc">Name (A–Z)</option>
              <option value="incorporated_desc">Newest incorporated</option>
              <option value="incorporated_asc">Oldest incorporated</option>
              <option value="capital_desc">Highest paid-up capital</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Desktop quick status pills with live counts */}
      <div
        className="hidden flex-wrap items-center gap-1.5 sm:flex"
        role="group"
        aria-label="Filter by company status"
      >
        <button
          type="button"
          onClick={() => onStatusChange('')}
          aria-pressed={filters.status === ''}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            filters.status === ''
              ? 'border-slate-900 bg-slate-900 text-white'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
          }`}
        >
          <span>All statuses</span>
          <span
            className={`tabular-nums ${filters.status === '' ? 'text-slate-300' : 'text-slate-400'}`}
          >
            {Object.values(statusCounts).reduce((sum, n) => sum + n, 0)}
          </span>
        </button>

        {facets.statuses.map((status) => {
          const isSelected = filters.status === status;
          const count = statusCounts[status] ?? 0;
          return (
            <button
              key={status}
              type="button"
              onClick={() => onStatusChange(isSelected ? '' : status)}
              aria-pressed={isSelected}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isSelected
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : count === 0
                    ? 'border-slate-200 bg-slate-50 text-slate-400 hover:border-slate-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span>{status}</span>
              <span
                className={`tabular-nums ${
                  isSelected ? 'text-blue-200' : count === 0 ? 'text-slate-300' : 'text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Removable active filter chips (especially helpful on mobile) */}
      {filtersActive && (
        <div className="flex flex-wrap items-center gap-2 sm:hidden">
          {filters.state && (
            <button
              type="button"
              onClick={() => onStateChange('')}
              className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800"
            >
              State: {filters.state}
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
          {filters.status && (
            <button
              type="button"
              onClick={() => onStatusChange('')}
              className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800"
            >
              Status: {filters.status}
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
