import type { RefObject } from 'react';
import { AlertCircle, Search, X } from 'lucide-react';
import { MAX_QUERY_LENGTH } from '../utils/normalize';

const EXAMPLE_QUERIES = [
  { label: 'Manthan Logistics', hint: 'Near-twins' },
  { label: 'Everline Foods Pvt Ltd', hint: 'Old name' },
  { label: 'Udayan Healthcare Limited', hint: 'Current + renamed' },
  { label: 'vasundahra', hint: 'Typo' },
  { label: 'U16488TG1997PTC100685', hint: 'CIN' },
];

interface SearchHeroProps {
  query: string;
  isQueryTruncated: boolean;
  onQueryChange: (value: string) => void;
  onClear: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
}

export function SearchHero({
  query,
  isQueryTruncated,
  onQueryChange,
  onClear,
  inputRef,
}: SearchHeroProps) {
  return (
    <section className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-9">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Find any registered company
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
            Search by current name, previous name, or CIN. Handles spelling mistakes,{' '}
            <span className="font-medium text-slate-700">Pvt Ltd</span> abbreviations, and{' '}
            <span className="font-medium text-slate-700">(India)</span> variations.
          </p>
        </div>

        <div className="mt-5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="company-search-input"
              type="text"
              role="searchbox"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search name, old name, or CIN..."
              aria-label="Search companies by name, previous name, or CIN"
              aria-describedby={isQueryTruncated ? 'query-truncated-note' : 'search-examples-label'}
              className="h-12 w-full rounded-xl border border-slate-300 bg-white pr-11 pl-11 text-[15px] text-slate-900 shadow-xs transition-all placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 focus:outline-none sm:h-13 sm:pr-14 sm:text-base"
            />
            <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1.5">
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <kbd
                  aria-hidden="true"
                  className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-400 sm:inline-block"
                >
                  /
                </kbd>
              )}
            </div>
          </div>

          {isQueryTruncated && (
            <p
              id="query-truncated-note"
              role="status"
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-amber-700"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Query is very long — matching on the first {MAX_QUERY_LENGTH} characters.
            </p>
          )}

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span id="search-examples-label" className="text-xs font-medium text-slate-500">
              Try:
            </span>
            {EXAMPLE_QUERIES.map((example) => (
              <button
                key={example.label}
                type="button"
                onClick={() => {
                  onQueryChange(example.label);
                  inputRef.current?.focus();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span className="font-medium">{example.label}</span>
                <span className="hidden text-[11px] text-slate-400 sm:inline">
                  {example.hint}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
