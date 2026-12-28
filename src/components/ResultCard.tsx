import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Copy,
  History,
  IndianRupee,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import type { SearchResult } from '../types/company';
import { formatDate, formatInrCompact, formatInrFull } from '../utils/format';
import { getHighlightSegments } from '../utils/highlight';
import { StatusBadge } from './StatusBadge';

interface HighlightedTextProps {
  text: string;
  terms: string[];
  className?: string;
}

function HighlightedText({ text, terms, className }: HighlightedTextProps) {
  const segments = getHighlightSegments(text, terms);
  return (
    <span className={className}>
      {segments.map((segment, index) =>
        segment.highlighted ? (
          <mark
            key={`${index}-${segment.text}`}
            className="rounded-xs bg-amber-100 px-0.5 font-semibold text-slate-900"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={`${index}-${segment.text}`}>{segment.text}</span>
        ),
      )}
    </span>
  );
}

interface ResultCardProps {
  result: SearchResult;
  duplicateNameCount: number;
}

export function ResultCard({ result, duplicateNameCount }: ResultCardProps) {
  const { company, match } = result;
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function handleCopyCin() {
    try {
      await navigator.clipboard.writeText(company.companyNumber);
      setCopied(true);
    } catch {
      // Fallback for non-HTTPS or restricted clipboard contexts.
      const input = document.createElement('textarea');
      input.value = company.companyNumber;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
    }
  }

  const isOldNameMatch = match.field === 'old_name';
  const isNameMatch = match.field === 'name';
  const isCinMatch = match.field === 'cin';
  const hasDuplicateName = duplicateNameCount > 1;

  return (
    <article
      className={`rounded-xl border bg-white p-4 shadow-2xs transition-colors sm:p-5 ${
        match.isCaution
          ? 'border-amber-300 bg-amber-50/20'
          : isOldNameMatch
            ? 'border-blue-200 hover:border-blue-300'
            : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Top header: name + status */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-snug text-slate-900 sm:text-base">
            {isNameMatch ? (
              <HighlightedText text={company.name} terms={match.highlightTerms} />
            ) : (
              company.name
            )}
          </h2>

          {/* Context tags: match reason + duplicate-name warning + entity type */}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {match.kind !== 'none' && (
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                  match.isCaution
                    ? 'bg-amber-100 text-amber-900'
                    : isOldNameMatch
                      ? 'bg-blue-50 text-blue-800'
                      : match.kind.startsWith('fuzzy')
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-emerald-50 text-emerald-800'
                }`}
              >
                {match.isCaution ? (
                  <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : isOldNameMatch ? (
                  <History className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : match.kind.startsWith('fuzzy') ? (
                  <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : null}
                <span>{match.label}</span>
                {match.detail && !isOldNameMatch && (
                  <span className="font-normal opacity-80">· {match.detail}</span>
                )}
              </span>
            )}

            <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {company.entityType}
            </span>

            {hasDuplicateName && (
              <span
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                title="Multiple companies in these results share this exact registered name. Compare CIN, state, date, and capital."
              >
                <Users className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                <span>{duplicateNameCount} share this name</span>
              </span>
            )}
          </div>
        </div>

        <StatusBadge status={company.status} />
      </div>

      {/* Previous name row when present */}
      {company.oldName && (
        <div
          className={`mt-3 flex items-start gap-2 rounded-lg px-3 py-2 text-xs ${
            isOldNameMatch
              ? 'border border-blue-200/80 bg-blue-50/70 text-blue-950'
              : 'bg-slate-50 text-slate-600'
          }`}
        >
          <History
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${isOldNameMatch ? 'text-blue-600' : 'text-slate-400'}`}
            aria-hidden="true"
          />
          <p className="min-w-0 leading-relaxed">
            <span className="font-medium text-slate-500">Formerly: </span>
            {isOldNameMatch ? (
              <HighlightedText
                text={company.oldName}
                terms={match.highlightTerms}
                className="font-medium text-slate-900"
              />
            ) : (
              <span className="font-medium text-slate-700">{company.oldName}</span>
            )}
          </p>
        </div>
      )}

      {/* Key identifying metadata grid */}
      <dl className="mt-3.5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3.5 sm:grid-cols-12 sm:gap-4">
        <div className="sm:col-span-5">
          <dt className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
            CIN (Registration Number)
          </dt>
          <dd className="mt-0.5 flex items-center gap-1.5">
            <span className="font-mono text-[13px] font-medium tracking-tight text-slate-900 select-all">
              {isCinMatch && match.highlightTerms.length > 0 ? (
                <HighlightedText text={company.companyNumber} terms={match.highlightTerms} />
              ) : (
                company.companyNumber
              )}
            </span>
            <button
              type="button"
              onClick={handleCopyCin}
              aria-label={`Copy CIN ${company.companyNumber}`}
              title={copied ? 'Copied!' : 'Copy CIN'}
              className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </dd>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:col-span-7 sm:gap-4">
          <div className="min-w-0">
            <dt className="flex items-center gap-1 text-[11px] font-medium tracking-wide text-slate-500 uppercase">
              <MapPin className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
              <span>State</span>
            </dt>
            <dd className="mt-0.5 truncate text-[13px] font-medium text-slate-800">
              {company.state}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="flex items-center gap-1 text-[11px] font-medium tracking-wide text-slate-500 uppercase">
              <Calendar className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
              <span>Inc.</span>
            </dt>
            <dd className="mt-0.5 text-[13px] font-medium text-slate-800 tabular-nums">
              {formatDate(company.incorporated)}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="flex items-center gap-1 text-[11px] font-medium tracking-wide text-slate-500 uppercase">
              <IndianRupee className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
              <span>Capital</span>
            </dt>
            <dd
              className="mt-0.5 text-[13px] font-medium text-slate-800 tabular-nums"
              title={`Paid-up capital: ${formatInrFull(company.paidUpCapitalInr)}`}
            >
              {formatInrCompact(company.paidUpCapitalInr)}
            </dd>
          </div>
        </div>
      </dl>
    </article>
  );
}
