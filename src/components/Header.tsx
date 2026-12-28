import { Building2 } from 'lucide-react';

interface HeaderProps {
  totalRecords: number;
  onReset: () => void;
}

export function Header({ totalRecords, onReset }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <button
          type="button"
          onClick={onReset}
          className="group flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          aria-label="Reset search and return to all companies"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white shadow-xs transition-colors group-hover:bg-blue-800">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="flex items-baseline gap-2">
            <span className="text-[15px] font-semibold tracking-tight text-slate-900">
              Company Search
            </span>
            <span className="hidden h-3.5 w-px bg-slate-200 sm:inline-block" aria-hidden="true" />
            <span className="hidden text-xs font-medium text-slate-500 sm:inline">
              FileSure Assignment
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2.5">
          {totalRecords > 0 && (
            <span className="hidden text-xs text-slate-500 tabular-nums sm:inline">
              {totalRecords.toLocaleString('en-IN')} fictional records
            </span>
          )}
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            Take-Home Demo
          </span>
        </div>
      </div>
    </header>
  );
}
