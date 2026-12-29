# Demo Video Preparation (No Script)

FileSure requires a **5-minute video (10 minutes maximum)** with your **face, screen, and voice** explaining the project in your own words.

> **Important rule from FileSure:** Do **not** read from an AI-written script. Keep only brief bullet points handy and speak naturally, like you are talking to an interviewer across the table.

---

## 1. Recording Checklist
- [ ] Camera on (your face clearly visible)
- [ ] Screen sharing the live deployed app: `https://filesure-company-search-tau.vercel.app`
- [ ] Clear microphone audio, quiet room
- [ ] Browser tab zoom readable (100–110%), clean bookmarks bar, notifications off
- [ ] Keep GitHub repo tab open (`https://github.com/Utkarsha2811/filesure-company-search`) and VS Code open only if you want to show the folder structure briefly
- [ ] Target length: **~5 to 6 minutes** (hard max: 10 minutes)

---

## 2. Suggested Flow & Approximate Timing

| Segment | Approx. Time | What to Show / Talk About (in your own words) |
|---|---|---|
| **1. Intro & Overview** | 0:30 | Who you are, what you built (company search over FileSure's 600 fictional Indian company records), who it's for (CAs, lawyers, founders) |
| **2. Live Product Demo** | 2:00 | Walk through real searches on the live URL (see list below) |
| **3. How Input Becomes Results** | 1:00 | Trace one query (e.g., `Everline Foods Pvt Ltd` or `manhtan logistcs`): input → `normalize.ts` → `searchEngine.ts` tiers → `applyFilters` → `ResultCard.tsx` |
| **4. Decisions & Trade-offs** | 0:45 | Why client-side (600 rows / 61 KB, instant, no backend needed), why custom hybrid engine instead of Fuse.js, how you'd scale to millions of MCA records (Postgres `pg_trgm` / OpenSearch / Typesense) |
| **5. Steering AI + Real Mistakes Fixed** | 1:00 | Mention starting with CSV inspection before coding, reviewing outputs, and show 1–2 genuine bugs caught & fixed (see Section 4 below) |
| **6. Wrap-up** | 0:15 | Briefly mention 32 automated tests passing & live URL + GitHub repo |

---

## 3. Real Features to Demonstrate Live

1. **Default browse:** Open the live site with an empty search — 600 companies, `Active` prioritized, 25/page pagination.
2. **Near-twin disambiguation:** Click `Manthan Logistics` (or search `Manthan Logistics Private Limited`) — point out `"5 share this name"` and how CIN, state, incorporation date, capital, and status separate them.
3. **Previous-name search:** Click `Everline Foods Pvt Ltd` — show `Quillon Agro India Private Limited` tagged `Matched previous name` with highlighted former name.
4. **Overlap case (great moment!):** Click `Udayan Healthcare Limited` — point out exact current PLCs first, then renamed PLC (`Vasundhra Packaging Limited`), then `Private Limited` (PTC) core matches below.
5. **Typo tolerance:** Type `manhtan logistcs` — show both transposed words highlighted and both corrections explained.
6. **CIN lookup + typo safety:** Search `U16488TG1997PTC100685`, click Copy (`Copied`), then change last digit to `6` (`U16488TG1997PTC100686`) to show the amber caution warning.
7. **Filters & recovery:** Combine State + Status (e.g., `Rajasthan` + `Strike Off`), then show a filter mismatch (`hidden by filters` + `Clear filters`).
8. **Empty states & short query:** Type `x` (shows 3-character guidance, NO unrelated suggestions), then `manthannnn` (shows relevant `Did you mean: Manthan`).
9. **Mobile resize (optional 10 sec):** Briefly show the responsive view or mention you verified at 375px width.

---

## 4. Genuine Bugs & Fixes From Actual Project History

Pick 1 or 2 you remember best and explain honestly how you noticed and fixed them:

- **Exact former name ranked below wrong entity type (`searchEngine.ts`):** Testing `Udayan Healthcare Limited` revealed two `Private Limited` (`PTC`) core matches (`840`) ranked *above* `Vasundhra Packaging Limited` (`PLC`, whose exact `old_name` matched, `820`). Raised `EXACT_OLD_NAME` (`865`) and `EXACT_OLD_NAME_CANONICAL` (`855`) above `EXACT_NAME_CORE` (`840`).
- **Irrelevant `"Did you mean?"` suggestions for `"x"` (commit `437027b`):** Searching `"x"` showed hardcoded unrelated example companies. You spotted it while testing the live site! Removed fallback suggestions for `< 3` char queries, added a 55% normalized similarity threshold, and added short-query guidance in `EmptyState.tsx`.
- **Visual QA fixes on mobile & desktop:**
  - `StatusBadge` stretched full-width on 375px mobile cards → fixed with `w-fit self-start`.
  - `<select>` dropdowns showed a duplicate native triangle + top-aligned text on macOS/WebKit → fixed with `.fs-select` CSS and a 2-column mobile grid.
  - Multi-typo badge on `manhtan logistcs` only cited the first word → updated `formatTypoDetail` to show up to two corrections.
  - Mobile search placeholder clipped slightly → shortened text and adjusted right padding.

---

## 5. Upload & Public-Link Checklist
- [ ] Upload to **Loom**, **YouTube (Unlisted)**, or **Google Drive**
- [ ] Set sharing permission to **"Anyone with the link can view"**
- [ ] Test opening the video URL in an **incognito/private window** to confirm no sign-in is required
- [ ] Verify audio, face, and screen are all clear throughout
- [ ] Paste the verified URL into the **Video** field on `https://careers.filesure.in/project/send`
