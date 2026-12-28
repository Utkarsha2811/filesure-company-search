import { useCallback, useEffect, useState } from 'react';
import { loadCompanies } from '../data/loadCompanies';
import type { Company } from '../types/company';

interface UseCompaniesState {
  companies: Company[];
  loading: boolean;
  error: string | null;
  warnings: string[];
  skippedRows: number;
  reload: () => void;
}

/** Load and validate the CSV once on mount, with safe abort & retry handling. */
export function useCompanies(): UseCompaniesState {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [skippedRows, setSkippedRows] = useState(0);
  const [attempt, setAttempt] = useState(0);

  const reload = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(null);

    loadCompanies(controller.signal)
      .then((result) => {
        if (!active) return;
        setCompanies(result.companies);
        setWarnings(result.warnings);
        setSkippedRows(result.skippedRows);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message =
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred while loading company records.';
        setError(message);
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  return { companies, loading, error, warnings, skippedRows, reload };
}
