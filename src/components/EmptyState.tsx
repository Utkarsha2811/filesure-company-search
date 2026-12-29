import { FilterX, RotateCcw, SearchX, Sparkles } from 'lucide-react';
import type { DidYouMeanSuggestion, FilterState } from '../types/company';
import { hasActiveFilters } from '../search/filterCompanies';

interface EmptyStateProps {
  query: string;
  filters: FilterState;
  hiddenByFiltersCount: number;
  suggestions: DidYouMeanSuggestion[];
  onClearFilters: () => void;
  onClearAll: () => void;
  onSelectSuggestion: (text: string) => void;
}

export function EmptyState({
  query,
  filters,
  hiddenByFiltersCount,
  suggestions,
  onClearFilters,
  onClearAll,
  onSelectSuggestion,
}: EmptyStateProps) {
  const filtersActive = hasActiveFilters(filters);

  // Case 1: The query matched companies, but active state/status filters hid them all.
  if (hiddenByFiltersCount > 0 && filtersActive) {
    const activeParts = [
      filters.state ? `State: ${filters.state}` : null,
      filters.status ? `Status: ${filters.status}` : null,
    ].filter(Boolean);

    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-2xs">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-blue-700">
          <FilterX className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-900">
          {hiddenByFiltersCount} matching {hiddenByFiltersCount === 1 ? 'company is' : 'companies are'} hidden by filters
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
          {query ? (
            <>
              We found matches for <span className="font-medium text-slate-900">&ldquo;{query}&rdquo;</span>,
              but none match <span className="font-medium text-slate-800">{activeParts.join(' · ')}</span>.
            </>
          ) : (
            <>
              No companies match the combination{' '}
              <span className="font-medium text-slate-800">{activeParts.join(' · ')}</span>.
            </>
          )}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            Clear filters to view {hiddenByFiltersCount}
          </button>
          {query && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              Reset search
            </button>
          )}
        </div>
      </div>
    );
  }

  // Case 2: Zero matches anywhere in the dataset.
  const displayQuery = query.length > 60 ? `${query.slice(0, 60)}…` : query;
  const trimmedLength = query.trim().length;
  const isVeryShortQuery = trimmedLength > 0 && trimmedLength < 3;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-2xs">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <SearchX className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-slate-900">
        No companies found for &ldquo;{displayQuery}&rdquo;
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
        {isVeryShortQuery
          ? 'Please enter at least 3 characters of a company name, previous name, or CIN to get accurate matches and suggestions.'
          : 'We checked current names, previous names, registration numbers, and close spelling matches.'}
      </p>

      {suggestions.length > 0 && (
        <div className="mx-auto mt-5 max-w-lg">
          <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
            Did you mean:
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.text}
                type="button"
                onClick={() => onSelectSuggestion(suggestion.text)}
                title={suggestion.reason}
                className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800 transition-colors hover:border-blue-300 hover:bg-blue-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {suggestion.text}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mx-auto mt-6 max-w-md rounded-lg border border-slate-100 bg-slate-50 p-4 text-left">
        <p className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
          What to try next
        </p>
        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">
          <li>• Check the spelling or try just the first brand word (e.g., <span className="font-medium text-slate-800">Kaveriya</span> or <span className="font-medium text-slate-800">Manthan</span>).</li>
          <li>• Search using a previous company name if the entity was renamed.</li>
          <li>• Enter the 21-character CIN or its last 6 digits (e.g., <span className="font-mono text-slate-800">100685</span>).</li>
          <li>• Remove extra words like city names, and use the State filter instead.</li>
        </ul>
      </div>

      <button
        type="button"
        onClick={onClearAll}
        className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        Reset search &amp; browse all companies
      </button>
    </div>
  );
}
