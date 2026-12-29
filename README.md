# Company Search — FileSure Take-Home Assignment

A fast, client-side Indian company search application built over FileSure's official dataset of **600 fictional company records**. Designed for Chartered Accountants, lawyers, and business owners who rarely know a company's exact registered name.

> **Disclaimer:** This is a take-home engineering submission using the fictional CSV dataset provided by FileSure. It is **not** an official production FileSure service.

**Live URL:** https://filesure-company-search-tau.vercel.app  
**GitHub Repository:** https://github.com/Utkarsha2811/filesure-company-search

---

## Features

- **Exact, partial, and multi-word search** over current registered names, previous (`old_name`) names, and 21-character CIN registration numbers.
- **Indian legal-name normalization**: handles `Pvt Ltd` ↔ `Private Limited`, `Ltd` ↔ `Limited`, `(India)` ↔ `India` ↔ omitted, punctuation, case, and extra whitespace.
- **Typo-tolerant fuzzy matching**: bounded Damerau-Levenshtein distance handles missing characters, extra characters, substitutions, adjacent transpositions (e.g. `manhtan logistcs`), and merged/split spacing (e.g. `blue peak`).
- **Clear match explanations & safe highlighting**: shows why each company matched (`Exact CIN match`, `Matched previous name`, `Similar spelling`, `Exact core name match`, etc.) using React `<mark>` segments with no HTML injection.
- **CIN lookup & caution guard**: supports full CIN, lowercase/spaced/hyphenated CIN, last-6-digit suffix lookup, one-click Copy, and an amber warning on 1–2 character CIN typos so a near-CIN is never mistaken for an exact entity.
- **Disambiguates near-twins**: surfaces CIN, entity type (`Private` / `Public` inferred from `PTC`/`PLC`), state, incorporation date, status badge, paid-up capital (₹ Lakhs/Cr with full INR tooltip), previous name, and a `"N share this name"` indicator when multiple entities share an exact registered name.
- **Dynamic filtering & sorting**: State dropdown and Status pills/dropdown generated directly from the CSV, with cross-filtered live counts, combined filtering, shareable URL query params, and sorting (`Active first` / `Relevance`, Name A–Z, Newest/Oldest incorporated, Highest paid-up capital).
- **Thoughtful edge states**: browse all 600 companies by default (25 per page, `Active` prioritized), empty-state next-step guidance, `"Did you mean?"` suggestions for near-misses, `"hidden by filters"` recovery, truncation warning for queries over 120 characters, loading skeleton, and retryable CSV error state.
- **Responsive & keyboard-friendly**: `/` focuses search, `Escape` clears, `aria-live` result counts, and clean single-column mobile layout tested down to 375px wide.

---

## Technology Stack

- **React 19 + TypeScript + Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **PapaParse** for spec-compliant CSV loading and schema validation
- **Lucide React** for minimal icons
- **Vitest + React Testing Library + jsdom** for automated unit and integration tests

No backend, database, or external API is used because the entire dataset is 600 static rows (61 KB), making client-side search instantaneous (~1–3 ms per query) and free to host anywhere.

---

## Dataset Analysis (`public/data/companies.csv`)

- **600 records**, 7 columns: `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`.
- **No duplicates in `company_number`**; all 600 match valid 21-char unlisted CIN format (`506 PTC`, `94 PLC`).
- **Missing values:** only `old_name` is empty (`510` empty, `90` populated).
- **10 states:** Delhi (70), Uttar Pradesh (70), Gujarat (67), Rajasthan (65), Karnataka (62), Maharashtra (60), West Bengal (57), Kerala (52), Tamil Nadu (52), Telangana (45).
- **4 statuses:** Active (339), Amalgamated (91), Strike Off (85), Under Liquidation (85).
- **Key matching challenges found in the CSV:**
  - `35/90` `old_name` values use `Pvt Ltd`, while `0/600` current names use `Pvt`.
  - `20` current names use `(India)` and `191` use `India`.
  - Only `424` unique current names exist across `600` rows, including `28` exact `(name, state)` duplicates (e.g. *Indrayani Chemicals Private Limited* appears 3 times in Rajasthan).
  - `30` `old_name` values exactly equal another company's current `name` (e.g. *Udayan Healthcare Limited*).
  - All brand words (`25`, length 6–10) are at least edit distance **3** apart (`aarohan` ↔ `manthan`), and all sector words (`12`, length 4–11) are at least edit distance **4** apart (`agro` ↔ `infra`).

---

## Search Architecture & Ranking

A custom hybrid search engine (`src/search/searchEngine.ts`) was chosen over a black-box fuzzy library so ranking tiers, abbreviation handling, CIN caution checks, and match explanations stay transparent and easy to modify during a live interview.

### 1. Normalization (`src/utils/normalize.ts`)
- **Basic:** lowercase, punctuation stripped, whitespace collapsed.
- **Canonical:** expands `pvt` → `private`, `ltd` → `limited`, `ind` → `india`, `co` → `company`.
- **Core:** strips legal words and `(India)`/`India` qualifiers for secondary matching.
- **CIN:** uppercase, strips spaces, hyphens, and punctuation.
- **Query cap:** safely clamps queries above 120 characters with an inline user notice.

### 2. Ranking Priority Tiers
Strict numeric separation ensures a weaker match never outranks a stronger match:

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

Ties break deterministically by status (`Active` first), alphabetical name, incorporation date, and CIN.

### 3. Fuzzy Tuning (`src/search/distance.ts`)
Uses restricted Damerau-Levenshtein (Optimal String Alignment) distance, which treats adjacent transpositions (`manhtan` → `manthan`) as cost `1`:
- Length ≤ 3: `maxDistance = 0`
- Length 4–5: `maxDistance = 1`
- Length ≥ 6: `maxDistance = 2` (with edit ratio ≤ `0.4`)

Keeping `maxDistance <= 2` matches real typos while keeping distinct brand words (distance ≥ 3) from bleeding into unrelated results.

### 4. Complexity
With `N = 600` records, index building runs once in `O(N)` on load. Each query scores records in `O(N · T · L²)` where token count `T` is small (1–4) and token length `L` is short (≤ 15), running in ~1–3 ms in the browser.

---

## Real Issues Caught & Fixed During Review

1. **Exact former legal name ranked below wrong entity type:** Searching `Udayan Healthcare Limited` initially ranked two `Private Limited` (`PTC`) core matches (`840`) above `Vasundhra Packaging Limited` (`PLC`, whose exact `old_name` was `Udayan Healthcare Limited`, `820`). Fixed by raising `EXACT_OLD_NAME` (`865`) and `EXACT_OLD_NAME_CANONICAL` (`855`) above `EXACT_NAME_CORE` (`840`).
2. **Mobile status badge stretched full-width:** At 375px wide, the `StatusBadge` flex child expanded across the full card width. Fixed with `w-fit self-start`.
3. **Select dropdown arrow & vertical alignment:** Native `<select>` controls showed a duplicate arrow and top-aligned text on macOS/WebKit. Fixed via explicit `.fs-select` styling (`appearance: none`, `line-height: 2.25rem`) and a single positioned Lucide chevron icon.
4. **Pagination scroll & multi-typo badge detail:** Updated pagination scroll to use `requestAnimationFrame` with sticky-header offset, and updated fuzzy match details to list up to two corrected tokens instead of only the first.
5. **Mobile search placeholder clipping:** Reduced right padding on narrow viewports where the `/` keyboard hint is hidden and shortened the placeholder text.

---

## Folder Structure

```text
├── public/data/companies.csv    # Official 600-record dataset
├── src/
│   ├── components/              # Header, SearchHero, FilterBar, ResultCard, etc.
│   ├── data/loadCompanies.ts    # Fetch + PapaParse + schema validation
│   ├── hooks/                   # useCompanies, useCompanySearch
│   ├── search/                  # distance.ts, searchEngine.ts, filterCompanies.ts
│   ├── types/company.ts         # Shared TypeScript interfaces
│   ├── utils/                   # normalize.ts, format.ts, highlight.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── tests/                       # Unit + integration tests against real CSV
├── ai-chats/                    # Place unedited exported AI chat .md files here
├── vercel.json
├── vite.config.ts
└── tsconfig.json
```

---

## Local Setup & Commands

```bash
npm install
npm run dev        # Start local dev server
npm run typecheck  # Strict TypeScript check
npm run test       # Run Vitest unit & integration suite
npm run build      # Typecheck + production build into dist/
npm run preview    # Preview the built dist/ bundle locally
```

---

## Deployment (Vercel)

1. Push this repository to a **public GitHub repository**.
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Framework preset: **Vite** (build command `npm run build`, output directory `dist`).
4. Deploy and verify the public URL loads `data/companies.csv`, search, filters, URL refresh, and mobile layout without authentication.

---

## Known Limitations & Future Improvements

- **Client-side scaling:** Ideal for 600 to ~10,000 rows. For FileSure's full MCA scale (millions of entities), search would move to a backend engine (PostgreSQL `pg_trgm`, Typesense, Meilisearch, or OpenSearch) with server-side pagination.
- **No phonetic matching:** Sounds-like typos (e.g. `ph` vs `f`, `k` vs `c`) are handled only when within edit distance 2; Double Metaphone / Soundex could complement edit distance for Indian proper nouns.
- **Single previous name column:** The provided CSV stores one `old_name`; real MCA records can have multiple historical renames.
