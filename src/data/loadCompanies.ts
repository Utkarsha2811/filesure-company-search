import Papa from 'papaparse';
import type { Company, LoadCompaniesResult } from '../types/company';
import { inferEntityTypeFromCin } from '../utils/format';
import { normalizeCin, normalizeWhitespace } from '../utils/normalize';

const REQUIRED_COLUMNS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

type RawCsvRow = Record<(typeof REQUIRED_COLUMNS)[number], string | undefined>;

export const COMPANIES_CSV_PATH = '/data/companies.csv';

/**
 * Parse and validate CSV text into strongly typed `Company` records.
 * Exposed separately from `loadCompanies` so unit tests can verify edge cases
 * without mocking `fetch`.
 */
export function parseCompaniesCsv(csvText: string): LoadCompaniesResult {
  if (!csvText || !csvText.trim()) {
    throw new Error('The company dataset file is empty.');
  }

  const parsed = Papa.parse<RawCsvRow>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim().replace(/^\uFEFF/, ''),
  });

  const fields = parsed.meta.fields ?? [];
  const missingColumns = REQUIRED_COLUMNS.filter((col) => !fields.includes(col));
  if (missingColumns.length > 0) {
    throw new Error(
      `The company dataset is missing required column(s): ${missingColumns.join(', ')}.`,
    );
  }

  const warnings: string[] = [];
  if (parsed.errors.length > 0) {
    const first = parsed.errors[0];
    warnings.push(`CSV warning (row ${(first.row ?? 0) + 1}): ${first.message}`);
  }

  const companies: Company[] = [];
  let skippedRows = 0;

  for (const row of parsed.data) {
    const companyNumber = normalizeCin(row.company_number ?? '');
    const name = normalizeWhitespace(row.name ?? '');
    const oldNameRaw = normalizeWhitespace(row.old_name ?? '');
    const state = normalizeWhitespace(row.state ?? '');
    const incorporated = normalizeWhitespace(row.incorporated ?? '');
    const status = normalizeWhitespace(row.status ?? '');
    const capitalRaw = (row.paid_up_capital_inr ?? '').replace(/[,_\s]/g, '');
    const paidUpCapitalInr = Number(capitalRaw);

    // Keep records safe: only skip rows that lack the primary identity fields.
    if (!companyNumber || !name) {
      skippedRows += 1;
      continue;
    }

    if (!Number.isFinite(paidUpCapitalInr) || paidUpCapitalInr < 0) {
      warnings.push(`Invalid paid-up capital for ${companyNumber}; defaulted to 0.`);
    }

    companies.push({
      companyNumber,
      name,
      oldName: oldNameRaw.length > 0 ? oldNameRaw : null,
      state: state || 'Unknown',
      incorporated: incorporated || 'Unknown',
      status: status || 'Unknown',
      paidUpCapitalInr: Number.isFinite(paidUpCapitalInr) && paidUpCapitalInr >= 0 ? paidUpCapitalInr : 0,
      entityType: inferEntityTypeFromCin(companyNumber),
    });
  }

  if (companies.length === 0) {
    throw new Error('No valid company records were found in the dataset.');
  }

  return { companies, skippedRows, warnings };
}

/**
 * Fetch and parse the official `companies.csv` file from the public folder.
 */
export async function loadCompanies(signal?: AbortSignal): Promise<LoadCompaniesResult> {
  const response = await fetch(COMPANIES_CSV_PATH, {
    signal,
    headers: { Accept: 'text/csv,text/plain,*/*' },
  });

  if (!response.ok) {
    throw new Error(
      `Could not load company records (HTTP ${response.status}). Please check that the CSV file is available and try again.`,
    );
  }

  const csvText = await response.text();
  return parseCompaniesCsv(csvText);
}
