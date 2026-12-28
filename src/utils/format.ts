const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Format rupees in Indian compact notation (₹ Lakhs / ₹ Crores). */
export function formatInrCompact(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) return '—';
  if (amount >= 10_000_000) {
    return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  }
  if (amount >= 100_000) {
    return `₹${(amount / 100_000).toFixed(2)} L`;
  }
  return inrFormatter.format(amount);
}

/** Format rupees in full Indian digit grouping, e.g., `₹4,29,00,000`. */
export function formatInrFull(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) return '—';
  return inrFormatter.format(amount);
}

/** Format an ISO `YYYY-MM-DD` date safely in UTC so timezones never shift the day. */
export function formatDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(date.getTime())) return isoDate;
  return dateFormatter.format(date);
}

/** Extract incorporation year from ISO date string. */
export function getIncorporationYear(isoDate: string): string {
  if (!isoDate || isoDate.length < 4) return '—';
  return isoDate.slice(0, 4);
}

/** Infer Private vs Public entity type from the standard Indian CIN code at positions 12–15. */
export function inferEntityTypeFromCin(cin: string): 'Private' | 'Public' | 'Other' {
  const code = cin.toUpperCase().slice(12, 15);
  if (code === 'PTC') return 'Private';
  if (code === 'PLC') return 'Public';
  return 'Other';
}
