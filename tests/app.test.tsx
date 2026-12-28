import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';

const REAL_CSV = readFileSync(resolve(process.cwd(), 'public/data/companies.csv'), 'utf-8');

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('App integration', () => {
  it('loads real CSV, renders 25 records per page, supports typo & old-name search and filter recovery', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(REAL_CSV, { status: 200, headers: { 'Content-Type': 'text/csv' } }),
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Showing/i)).toBeInTheDocument();
    });

    expect(screen.getAllByText('600').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('1–25')).toBeInTheDocument();

    // Typo search
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'manhtan' } });
    expect(await screen.findAllByText(/Similar spelling/i)).not.toHaveLength(0);

    // Example chip: previous name
    fireEvent.click(screen.getByRole('button', { name: /Everline Foods Pvt Ltd/i }));
    expect(await screen.findAllByText(/Matched previous name/i)).not.toHaveLength(0);

    // Apply impossible filter combination and verify recovery UI
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'U16488TG1997PTC100685' } });
    fireEvent.change(screen.getByLabelText(/Filter by state/i), { target: { value: 'Kerala' } });
    expect(await screen.findByText(/hidden by filters/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Clear filters to view 1/i }));
    expect(await screen.findByText('Manthan Logistics Private Limited')).toBeInTheDocument();
  });

  it('shows a friendly error state with working Retry when CSV loading fails', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('Not found', { status: 404 }))
      .mockResolvedValueOnce(
        new Response(REAL_CSV, { status: 200, headers: { 'Content-Type': 'text/csv' } }),
      );

    render(<App />);

    expect(await screen.findByText(/Unable to load company records/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Try again/i }));

    await waitFor(() => {
      expect(screen.getByText('1–25')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
