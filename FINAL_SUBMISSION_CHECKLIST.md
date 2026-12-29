# Final Submission Checklist — FileSure Company Search

**Deadline:** Thursday, 31 December 2026 at 11:59 pm IST  
**Submission portal:** https://careers.filesure.in/project/send  
*(You can submit **only once**, and every link must open without signing in.)*

---

## 1. The Four Required Submission Links

| # | Field on Portal | Status | URL |
|---|---|---|---|
| 1 | **Live page** | ✅ Ready & verified | https://filesure-company-search-tau.vercel.app |
| 2 | **GitHub repository** | ✅ Public & verified | https://github.com/Utkarsha2811/filesure-company-search |
| 3 | **Your AI chats** (`.md` exports in `ai-chats/` + share links up to 10) | ⚠️ Main Antigravity export added; external share links manual | Exported: `ai-chats/01-antigravity-main-development.md` *(local Antigravity has no web share link; add ChatGPT/Claude share links manually if used)* |
| 4 | **Video** (5–10 min, screen + face + voice) | ⚠️ Record & upload | `[ADD_YOUR_PUBLIC_VIDEO_URL_HERE]` |

---

## 2. Verification Summary

### Automated Checks (latest run)
- `npm run typecheck` (`tsc --noEmit`): **PASS** (0 errors)
- `npm run test` (`vitest run`): **PASS — 32/32 tests** across 4 files (`loadCompanies`: 5, `filterCompanies`: 4, `searchEngine`: 19, `app`: 4)
- `npm run build`: **PASS** (`dist/index.html`, CSS `30.02 kB` / `6.55 kB` gzip, JS `292.98 kB` / `90.97 kB` gzip)
- Secret scan (`git grep` on tracked files): **PASS** (no secret/token patterns found; `.env.local` and `.vercel/` remain gitignored)

### Live Production Checks (`https://filesure-company-search-tau.vercel.app`)
- Public unauthenticated access (`HTTP 200`, no Vercel login screen): **PASS**
- Official dataset served (`/data/companies.csv`, `HTTP 200`, 61,117 bytes): **PASS**
- Exact, previous-name (`Everline Foods Pvt Ltd`, `Udayan Healthcare Limited`), typo (`manhtan logistcs`), CIN & 1-char typo caution (`U16488TG1997PTC100686`): **PASS**
- State & status combined filters + `hidden by filters` recovery: **PASS**
- No-results fix (`437027b`): `"x"` shows 3-char guidance with **no** unrelated suggestions; `"manthannnn"` shows relevant **`Manthan`** suggestion (`70% match`): **PASS**
- Pagination + scroll-to-top + URL refresh persistence: **PASS**
- Mobile responsiveness (`375×812`, 0 horizontal overflow, single-chevron dropdowns, compact status badges, unclipped placeholder): **PASS**
- Console errors & failed network requests: **0**

---

## 3. Remaining Manual Tasks Before Pressing Send

- [x] Export the genuine main **Antigravity (Gemini)** development conversation verbatim into `ai-chats/01-antigravity-main-development.md` and index it in `ai-chats/README.md`.
- [ ] If you used **any other AI tool** (ChatGPT, Claude.ai, Cursor, etc.), export those unedited `.md` files into `ai-chats/` and collect their public **Share** links (up to 10) for the submission form.
- [ ] Review `ai-chats/01-antigravity-main-development.md` once yourself before submitting (if anything personal appears, handle it before submitting; remember local Antigravity desktop chats do not generate public share links).
- [ ] Record your natural, unscripted **5–10 min video** (screen + face + voice) using [video-preparation/README.md](video-preparation/README.md).
- [ ] Upload the video (Loom / YouTube Unlisted / Google Drive) with **"Anyone with the link can view"**.
- [ ] Open **all 4 links** in an incognito window to verify they load without signing in.
- [ ] Check both confirmation checkboxes on the submission form and click **Send**.

---

## 4. Optional Note for Submission Form (under 600 characters)

> I built a client-side Company Search over the 600 fictional Indian company records using React, TypeScript, Vite, Tailwind CSS, PapaParse, and a custom hybrid engine (exact/normalized/old-name/CIN + bounded Damerau-Levenshtein). It handles Pvt Ltd and (India) variations, flags 1–2 char CIN typos, disambiguates duplicate names, and has 32 passing Vitest tests. Two real issues caught and fixed during review: exact old-name matches ranking below PTC core matches on "Udayan Healthcare Limited", and unrelated fallback suggestions showing for "x" (commit 437027b).
