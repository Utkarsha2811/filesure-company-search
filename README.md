# FileSure — Smart Company Search Engine

A fast, client-side Indian company search application built for the **FileSure engineering take-home assignment** over the official dataset of **600 fictional Indian company records**.

> **Disclaimer:** This is a take-home engineering submission using the fictional CSV dataset provided by FileSure. It is **not** an official production FileSure service.

- **Live Demo:** https://filesure-company-search-tau.vercel.app
- **Public GitHub Repository:** https://github.com/Utkarsha2811/filesure-company-search

---

## 1. Problem Statement

People rarely type a company's exact registered legal name. They may remember a former name, abbreviate `Private Limited` as `Pvt Ltd`, omit `(India)`, make a spelling or transposition mistake, or know only part of the 21-character CIN. Worse, multiple legally distinct companies can share the exact same name—even inside the same state.

This app finds the right company reliably anyway and surfaces the fields needed to tell near-twin legal entities apart.

## 2. Target Users

- **Chartered Accountants (CAs)** verifying legal entity identity, CIN, and status before filings or audits.
- **Lawyers & compliance professionals** tracing renamed companies and checking status (`Active`, `Amalgamated`, `Under Liquidation`, `Strike Off`).
- **Business owners & finance teams** looking up counterparties quickly on desktop or mobile without needing exact registered spelling.

---

## 3. Main Features

- **Multi-field search:** current registered name, previous (`old_name`) name, and 21-character CIN registration number.
- **Indian legal-name normalization:** handles `Pvt Ltd` ↔ `Private Limited`, `Ltd` ↔ `Limited`, `(India)` ↔ `India` ↔ omitted, punctuation, casing, and repeated spaces.
- **Typo-tolerant fuzzy matching:** bounded Damerau-Levenshtein distance catches missing characters, extra characters, substitutions, adjacent transpositions (e.g., `manhtan logistcs`), and merged/split spacing (e.g., `blue peak`).
- **Transparent match explanations & safe highlighting:** explains why every result appeared (`Exact CIN match`, `Matched previous name`, `Similar spelling`, `Exact core name match`, etc.) with safe React `<mark>` segments (no HTML injection).
- **CIN lookup & typo safety:** accepts lowercase/spaced/hyphenated CINs and last-6-digit suffixes, includes one-click Copy with `"Copied"` feedback, and flags 1–2 character CIN typos with an amber caution banner so a wrong entity is never mistaken for an exact match.
- **Near-twin disambiguation:** displays CIN, inferred entity type (`Private` / `Public` from `PTC`/`PLC`), state, incorporation date, status badge, paid-up capital (₹ Lakhs/Cr with exact INR tooltip), former name, and a `"N share this name"` cue when multiple entities share an exact registered name.
- **Dynamic filtering & sorting:** State dropdown and Status pills/dropdown built directly from the CSV with cross-filtered live counts, combined filtering, URL query-param persistence (`?q=...&state=...&status=...`), and sorting (`Active first` / `Relevance`, Name A–Z, Newest/Oldest incorporated, Highest paid-up capital).
- **Honest empty & edge states:**
  - Browse all 600 companies by default (25 per page, `Active` prioritized).
  - Relevance-gated `"Did you mean?"` suggestions (≥ 3 chars, edit distance ≤ 3, normalized similarity ≥ 55%) with no unrelated fallback examples for short queries like `"x"`.
  - `"hidden by filters"` recovery showing how many matches are hidden with a one-click clear action.
  - Truncation notice for queries over 120 characters, loading skeleton, and retryable CSV error state.
- **Accessibility & responsiveness:** `/` focuses search, `Escape` clears, `aria-live` result count updates, skip link, and responsive layouts verified at `1280×800` desktop and `375×812` mobile.

---

## 4. Screenshots

### Desktop — Previous-name search (`Everline Foods Pvt Ltd`)
![Desktop view showing previous-name match for Everline Foods Pvt Ltd](docs/screenshots/desktop-old-name.png)

### Desktop — 1-character CIN typo caution (`U16488TG1997PTC100686`)
![Desktop view showing amber caution warning for a 1-character CIN typo](docs/screenshots/desktop-cin-caution.png)

### Mobile (`375×812`) — Browsing, side-by-side filters & compact badges
![Mobile view showing responsive filters and company cards](docs/screenshots/mobile-view.png)

---

## 5. Search Algorithm & How It Works

A transparent **custom hybrid search engine** (`src/search/searchEngine.ts`) is used instead of a black-box fuzzy library so ranking rules, abbreviation handling, CIN safety checks, and match explanations are exact, testable, and easy to modify during a live interview.

### Normalization (`src/utils/normalize.ts`)
- **Basic:** lowercase, punctuation replaced with spaces, repeated whitespace collapsed.
- **Canonical:** expands `pvt` → `private`, `ltd` → `limited`, `ind` → `india`, `co` → `company`.
- **Core:** strips legal words and `(India)` / `India` qualifiers for secondary matching.
- **CIN:** uppercase with spaces, hyphens, and punctuation removed.
- **Safety cap:** clamps queries longer than 120 characters and informs the user.

### Strict Ranking Priority Tiers
| Tier | Score | Example |
|---|---|---|
| Exact CIN | `1000` | `U16488TG1997PTC100685` |
| Exact current name | `900` | `Udayan Healthcare Limited` |
| Exact current name (abbreviation) | `880` | `Chandika Textiles Pvt. Ltd.` |
| Exact previous name | `865` | `Vasundhra Packaging Limited` (formerly `Udayan Healthcare Limited`) |
| Exact previous name (abbreviation) | `855` | `Everline Foods Pvt Ltd` |
| Exact core current name | `840` | `Manthan Logistics` / `Udayan Healthcare Private Limited` |
| Exact core previous name | `770` | `Everline Foods` |
| Partial / suffix CIN | `730+` | `100685` |
| Current-name prefix | `650+` | `manthan log` |
| Current-name all-token match | `600-` | `textiles chandika` |
| Previous-name prefix / token | `560` / `520` | `everline` |
| Fuzzy current name | `420-` | `manhtan logistcs` |
| Fuzzy previous name | `360-` | typo in `old_name` |
| Fuzzy CIN (caution flag) | `260-` | `U16488TG1997PTC100686` |

Ties break deterministically by status (`Active` → `Amalgamated` → `Under Liquidation` → `Strike Off`), alphabetical name, incorporation date, and CIN.

### Fuzzy Distance Calibration (`src/search/distance.ts`)
Uses restricted Damerau-Levenshtein (Optimal String Alignment) distance, treating adjacent transpositions (`manhtan` → `manthan`) as cost `1`:
- Token length ≤ 3: `maxDistance = 0`
- Token length 4–5: `maxDistance = 1`
- Token length ≥ 6: `maxDistance = 2` (and edit ratio `<= 0.4`)

This calibration matches the actual dataset vocabulary: distinct brand words (`25`, lengths 6–10) are at least edit distance **3** apart (`aarohan` ↔ `manthan`), and distinct sector words (`12`, lengths 4–11) are at least edit distance **4** apart (`agro` ↔ `infra`).

### No-Results Suggestions (`buildSuggestions`)
- Only runs when zero companies match globally.
- Returns **no suggestions** for 1–2 character or symbol-only queries (e.g., `"x"`, `"@@@"`) so the UI shows clear guidance instead of unrelated companies.
- Draws candidates exclusively from real CSV `name` and `old_name` tokens, requiring edit distance `<= 3` and normalized similarity `>= 55%` (`1 - dist / max(a.length, b.length)`), ranked by similarity descending.

### Complexity
- **Index build:** `O(N)` once on CSV load (`N = 600`).
- **Per query:** `O(N · T · L²)` where token count `T` is small (1–4) and token length `L` is short (≤ 15).

---

## 6. System Architecture

Because the dataset is 600 static rows (61,117 bytes), a **client-side SPA** provides instant search, zero server cost, trivial free hosting, and clean refresh support without adding an unnecessary backend or database.

```text
public/data/companies.csv
        │
        ▼
loadCompanies.ts (fetch + PapaParse + required-column validation)
        │
        ▼
useCompanies.ts (loading / error / retry state)
        │
        ▼
useCompanySearch.ts (memoized index build once + facets)
        │
        ├──▶ runCompanySearch() [normalize → scoreCompany → applyFilters → sort → suggestions]
        └──▶ computeFacetCounts() [cross-filtered State & Status counts]
        │
        ▼
App.tsx (URL query sync, pagination 25/page, keyboard shortcuts)
        └──▶ SearchHero · FilterBar · ResultCard · StatusBadge · EmptyState · Pagination · ErrorState
```

---

## 7. Technology Stack

- **React 19 + TypeScript + Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **PapaParse** for spec-compliant CSV parsing and validation
- **Lucide React** for UI icons
- **Vitest + React Testing Library + jsdom** for unit and integration testing
- **Vercel** for static production hosting

---

## 8. Dataset Structure & Data Handling

Source file: `public/data/companies.csv` (61,117 bytes, UTF-8, LF endings, 1 header + 600 records).

- **Columns (7):** `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`.
- **Uniqueness:** 600 unique `company_number` values; all match 21-char unlisted CIN format (`506 PTC`, `94 PLC`).
- **Missing values:** only `old_name` is empty (`510` empty, `90` populated).
- **States (10):** Delhi (70), Uttar Pradesh (70), Gujarat (67), Rajasthan (65), Karnataka (62), Maharashtra (60), West Bengal (57), Kerala (52), Tamil Nadu (52), Telangana (45).
- **Statuses (4):** Active (339), Amalgamated (91), Strike Off (85), Under Liquidation (85).
- **Date & capital range:** Incorporated `1985-01-05` to `2024-12-17`; paid-up capital `₹2,00,000` to `₹4,99,00,000` (median `₹2,33,00,000`).
- **Notable matching challenges in the real CSV:**
  - `35/90` `old_name` values use `Pvt Ltd`, while `0/600` current names use `Pvt`.
  - `20` current names use `(India)` and `191` use `India`.
  - Only `424` unique current names exist across `600` rows, including `28` exact `(name, state)` duplicates (e.g., *Indrayani Chemicals Private Limited* appears 3 times in Rajasthan).
  - `30` `old_name` values exactly equal another company's current `name` (e.g., *Udayan Healthcare Limited*).
- **Validation:** `parseCompaniesCsv()` verifies required columns, skips only rows missing primary identity (`company_number` or `name`) while reporting counts, and defaults invalid numeric capital safely to `0` with a warning.

---

## 9. Local Installation & Development

```bash
git clone https://github.com/Utkarsha2811/filesure-company-search.git
cd filesure-company-search
npm install
npm run dev        # Start local dev server
```

Available scripts:

```bash
npm run typecheck  # Strict TypeScript check (tsc --noEmit)
npm run test       # Run Vitest unit & integration tests
npm run build      # Typecheck + production build into dist/
npm run preview    # Preview built dist/ bundle locally
```

---

## 10. Testing

Automated suite runs **32 tests across 4 files** against the real `public/data/companies.csv`:

- `tests/loadCompanies.test.ts` (5 tests): 600-row integrity, 90 `old_name`, `PTC`/`PLC` counts, empty/missing-column/incomplete/invalid-capital handling.
- `tests/searchEngine.test.ts` (19 tests): exact/normalized/partial/caution CIN, exact current & old names, overlap ranking (`Udayan Healthcare Limited`), `Pvt Ltd` & `(India)` normalization, partial/reordered tokens, missing/extra/substituted/transposed typos, space errors, unrelated-brand guard, duplicate-name counts, long/symbol/nonsense/short queries, similarity-ranked suggestions, and safe highlighting.
- `tests/filterCompanies.test.ts` (4 tests): dynamic facets, state/status/combined filtering, `hiddenByFiltersCount`, and cross-filtered counts.
- `tests/app.test.tsx` (4 tests): full React integration for pagination, typo & old-name search, filter recovery, short-query guidance (`"x"`), relevant suggestion (`"manthannnn"`), and retryable error state.

---

## 11. Real Issues Caught & Fixed During Development

1. **Exact former legal name ranked below wrong entity type** (`searchEngine.ts`): Searching `Udayan Healthcare Limited` initially ranked two `Private Limited` (`PTC`) core matches (`840`) above `Vasundhra Packaging Limited` (`PLC`, formerly `Udayan Healthcare Limited`, `820`). Fixed by raising `EXACT_OLD_NAME` (`865`) and `EXACT_OLD_NAME_CANONICAL` (`855`) above `EXACT_NAME_CORE` (`840`).
2. **Mobile status badge stretched full-width** (`StatusBadge.tsx`): On 375px viewports, badges stretched across the entire card. Fixed with `w-fit self-start`.
3. **Duplicate arrow & top-aligned `<select>` text** (`index.css`, `FilterBar.tsx`): Fixed cross-browser arrow/alignment with explicit `.fs-select` rules and a 2-column mobile filter row.
4. **Pagination scroll & multi-typo badge detail** (`App.tsx`, `searchEngine.ts`): Used `requestAnimationFrame` + sticky-header offset for reliable scroll-to-top, and updated `formatTypoDetail` to show up to two corrected tokens (`Matched "manthan" for "manhtan", "logistics" for "logistcs"`).
5. **Mobile search placeholder clipping** (`SearchHero.tsx`): Shortened placeholder text and adjusted mobile right padding so the full prompt fits cleanly on 375px screens.
6. **Irrelevant `"Did you mean?"` fallback suggestions on `"x"`** (`437027b`): Removed hardcoded example fallback chips for `< 3` char queries, added a 55% normalized similarity gate, and added short-query guidance in `EmptyState.tsx`.

---

## 12. Deployment

Hosted on **Vercel** (`vercel.json` configures SPA rewrites and explicit `text/csv` headers for `/data/companies.csv`):

- **Production URL:** https://filesure-company-search-tau.vercel.app
- **Project settings:** Framework `Vite`, Install `npm ci`, Build `npm run build`, Output `dist`, SSO/password protection disabled for public access.

---

## 13. Project Structure

```text
├── public/data/companies.csv      # Official 600-record dataset
├── docs/screenshots/              # Verified desktop & mobile screenshots
├── src/
│   ├── components/                # UI components (Header, SearchHero, FilterBar, ResultCard, ...)
│   ├── data/loadCompanies.ts      # Fetch + PapaParse + schema validation
│   ├── hooks/                     # useCompanies, useCompanySearch
│   ├── search/                    # distance.ts, searchEngine.ts, filterCompanies.ts
│   ├── types/company.ts           # Shared TypeScript interfaces
│   ├── utils/                     # normalize.ts, format.ts, highlight.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── tests/                         # 32 unit & integration tests against real CSV
├── ai-chats/                      # Place unedited exported AI chat .md files here
├── video-preparation/             # Non-scripted demo video outline & checklists
├── FINAL_SUBMISSION_CHECKLIST.md  # Complete submission tracker & form summary
├── vercel.json
├── vite.config.ts
└── tsconfig.json
```

---

## 14. Known Limitations & Future Improvements

- **Client-side scale:** Ideal for 600 to ~10,000 rows. At FileSure's full MCA scale (millions of entities), search would move to a backend engine (PostgreSQL `pg_trgm`, Typesense, Meilisearch, or OpenSearch) with server-side pagination.
- **No phonetic matching:** Sounds-like variations (e.g., `ph` vs `f`, `c` vs `k`) match only when within edit distance 2; Double Metaphone/Soundex could complement edit distance for Indian proper nouns.
- **Single `old_name` column:** The assignment CSV stores one previous name; real MCA records can have multiple historical renames.
