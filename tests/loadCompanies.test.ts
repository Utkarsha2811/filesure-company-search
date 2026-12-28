import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCompaniesCsv } from '../src/data/loadCompanies';

const REAL_CSV_PATH = resolve(process.cwd(), 'public/data/companies.csv');
const REAL_CSV = readFileSync(REAL_CSV_PATH, 'utf-8');

describe('parseCompaniesCsv', () => {
  it('loads all 600 official records with zero skipped rows', () => {
    const result = parseCompaniesCsv(REAL_CSV);

    expect(result.companies).toHaveLength(600);
    expect(result.skippedRows).toBe(0);
    expect(result.warnings).toHaveLength(0);

    const uniqueCins = new Set(result.companies.map((c) => c.companyNumber));
    expect(uniqueCins.size).toBe(600);

    const withOldName = result.companies.filter((c) => c.oldName !== null);
    expect(withOldName).toHaveLength(90);

    const privateCount = result.companies.filter((c) => c.entityType === 'Private').length;
    const publicCount = result.companies.filter((c) => c.entityType === 'Public').length;
    expect(privateCount).toBe(506);
    expect(publicCount).toBe(94);
  });

  it('throws a clear error on empty CSV content', () => {
    expect(() => parseCompaniesCsv('   \n  ')).toThrow(/empty/i);
  });

  it('throws a clear error when required columns are missing', () => {
    const badCsv = 'company_number,name,state\nU12345MH2020PTC100001,Test Private Limited,Maharashtra';
    expect(() => parseCompaniesCsv(badCsv)).toThrow(/missing required column/i);
  });

  it('reports skipped incomplete rows without crashing', () => {
    const csv = [
      'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr',
      'U12345MH2020PTC100001,Acme Private Limited,,Maharashtra,2020-01-01,Active,1000000',
      ',Missing Cin Private Limited,,Delhi,2021-01-01,Active,500000',
    ].join('\n');

    const result = parseCompaniesCsv(csv);
    expect(result.companies).toHaveLength(1);
    expect(result.skippedRows).toBe(1);
  });

  it('defaults invalid capital safely to 0 and records a warning', () => {
    const csv = [
      'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr',
      'U12345MH2020PTC100001,Acme Private Limited,,Maharashtra,2020-01-01,Active,not-a-number',
    ].join('\n');

    const result = parseCompaniesCsv(csv);
    expect(result.companies[0].paidUpCapitalInr).toBe(0);
    expect(result.warnings.length).toBeGreaterThan(0);
  });
});
