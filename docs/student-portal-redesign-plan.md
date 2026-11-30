# Student Portal Redesign Plan (sibaq.in style)

Date: 2026-11-30

## 1. Reverse-engineering of sibaq.in

### Stack
- TanStack Start / TanStack Router (SSR + hydration, `$_TSR` router manifest, `tsr-scroll-restoration`).
- React, TanStack Query (`useQuery`), bundled with Vite/Rolldown (`/assets/*-hash.js`).
- Tailwind CSS v4.3.3 plus a hand-written `site.css` for the brand layer.
- Media hosted on Festie (`files.festie.app`, `faces.festie.app/sibaq26`). Google Analytics (gtag).
- Internal APIs seen: `/api/gallery-scan`, `/api/chat-session/status`. Results load client-side ("Loading…" on SSR).

### Route map
| Route | Purpose |
|---|---|
| `/` | Hero "DARUL HUDA SIBĀQ 2026 — Make it your own", theme text, stats row (40+ institutions, 20+ states, 5k+ candidates, 520+ programs) |
| `/downloads` | PDF cards grouped by section (Official, Schedule, General, Banath, NIICS), scroll icon per card |
| `/updates` | Notice bullets + news cards (image, title, date) + "View More" |
| `/news`, `/news/$id` | News list and article |
| `/gallery`, `/gallery/$albumId` | Album cards + photo grid |
| `/result/soon` | Placeholder with stickers |
| `/result`, `/result/dashboard` | Pools / overall standings |
| `/result/$pool/dashboard`, `/result/$pool/$team` | Pool and team scoreboards |
| `/result/$pool/programmes`, `/result/$pool/programmes/$id` | Programme list and per-programme result |
| `/result/$pool/toppers`, `/result/$pool/team-toppers` | Individual and team leaderboards |
| `/result/candidate`, `/result/candidate/$chestNo` | Candidate lookup and candidate profile (closest analog to a student portal) |
| `/admin` | Admin (not public) |

Global nav: Home, Downloads, Updates, Gallery, Result, Candidate. Result section has its own nav: Home, Pools, Candidate, Programme.
Footer: brand image, address, social icons (FB, IG, phone, YouTube), Subscribe, decorative wave.

### Design tokens
| Token | Value |
|---|---|
| `--yellow` | `#f3b91a` (primary accent; also `#f8d62b`, `#f4ba17`) |
| `--red` | `#e64e24` (secondary accent; hover `#cf431b`, `#e8501f`) |
| orange | `#f7931e` |
| `--ink` | `#2b2b2b` (text, dark surfaces) |
| `--grey` | `#efefef`; borders `#d9d9d9`, `#dcdcdc` |
| status | green `#5cbf7b`, blue `#2b7de9` |
| Fonts | Display: Azurio (fallback Playfair Display, Georgia). Hand-drawn: Baby Doll, Permanent Marker, Caveat Brush. Serif body accents: Fraunces. UI: system sans. |

Visual language:
- Warm, festive, poster-like. Cream/white base, yellow + red-orange accents, charcoal ink.
- Hand-drawn stickers, sparkles, clouds, planets, wave dividers, "scroll" icons.
- Container-query fluid scaling (`--u: calc(100cqw / 830)`) so hero art scales as one unit.
- Big display headlines, marker-font labels, rounded cards with flat fills, minimal shadows.

Licensing note: Azurio and Baby Doll are commercial fonts. Sibaq logos, stickers and photos belong to the Sibaq Committee. Take inspiration and tokens only. Use free Google fonts (Playfair Display / Fraunces, Permanent Marker / Caveat Brush) and our own illustrations unless the institution approves reuse.

## 2. Current student portal (this repo)

Layout: `app/students-portal/layout.jsx` — `Sidebar` (desktop, 9 items), `Topbar`, mobile `SlidingDock` (Dashboard, Attendance, Leave, Zehnuth). Theme switch in `lib/uiTheme.mjs` (`usesCollegeTheme`), styles in `app/college-theme.css` (lavender/purple) and `app/globals.css` (sky blue). Pages use Tailwind slate/blue/indigo utilities directly.

| Page | File | Lines |
|---|---|---|
| Login | `app/students-login/page.jsx` | 142 |
| Dashboard | `app/students-portal/page.jsx` | 579 |
| Attendance | `app/students-portal/attendance/page.jsx` | 737 |
| Leave | `app/students-portal/leave/page.jsx` | 1051 |
| Daily Viva | `app/students-portal/daily-viva/page.jsx` | 302 |
| CEP | `app/students-portal/cep/page.jsx` | 569 |
| Zehnuth | `app/students-portal/zehnuth/page.jsx` | 309 |
| Lisan (+programs, zehnuth-report) | `app/students-portal/lisan/**` | 175 / 374 / 816 |
| Best Class | `app/students-portal/best-class/page.jsx` | 846 |
| Class Reports | `app/students-portal/class-reports/` | — |
| Program Reports | `app/students-portal/program-reports/page.jsx` | 639 |
| Controls (admin) | `app/students-portal/controls/page.jsx` | 1532 |
| Profile | `app/students-portal/profile/page.jsx` | 215 |
| Dead file | `app/students-portal/page.old.jsx` | 2685 |

Problems:
- Three competing palettes (globals sky blue, college-theme lavender, page-level slate/indigo).
- Large page files mixing data fetching, math (`evaluateMultiplier`, `formatNum`) and UI.
- Duplicate component folders: `components/StudentPortal` and `components/Students-portal` (two `MetricCard`s).
- Sidebar has 9 flat items; mobile dock exposes only 4.

## 3. Target design

Concept: "Student Candidate Card". Model the portal on sibaq.in's `/result/candidate/$chestNo` page. The student sees a festive identity card, then score-style metrics, then leaderboards.

### Tokens (add to `app/student-theme.css`, scoped under `.student-theme`)
```css
.student-theme {
  --st-yellow: #f3b91a;
  --st-red: #e64e24;
  --st-orange: #f7931e;
  --st-ink: #2b2b2b;
  --st-paper: #fffaf0;
  --st-grey: #efefef;
  --st-line: #d9d9d9;
  --st-good: #5cbf7b;   /* present / approved */
  --st-info: #2b7de9;
  --st-bad: #e64e24;    /* absent / rejected */
  --st-font-display: 'Playfair Display', Georgia, serif;
  --st-font-hand: 'Permanent Marker', 'Caveat Brush', cursive;
}
```
Load fonts via `next/font/google` in the portal layout. Keep status meanings unchanged. Check contrast: yellow is for fills and borders, never for body text on white.

### Shared components (`components/student-ui/`)
- `PortalShell` — replaces Sidebar + Topbar. Charcoal top bar with logo and avatar. Desktop: slim left rail. Mobile: bottom dock with 5 items (Home, Attendance, Leave, Zehnuth, More).
- `HeroBanner` — yellow band, display-font greeting, marker-font tagline, wave divider at bottom.
- `CandidateCard` — photo, name, class, admission no. (styled like a chest-number badge), academic year.
- `StatTile` — big number + label, like the sibaq home stats row. Replaces both `MetricCard`s.
- `SectionHeader` — marker-font title with sparkle icon.
- `ScoreTable` / `Leaderboard` — rank, name, points; top 3 highlighted in yellow / orange / red.
- `DocCard` — scroll icon + title + type pill (for leave docs, program reports, downloads).
- `NoticeList` — dated bullets (for announcements, off-days).
- `EmptyState`, `Skeleton`, `StatusPill`.

### Page plans
| Page | Redesign |
|---|---|
| Login | Full-bleed yellow hero, display headline, centered white card with admission no. + password, wave footer. |
| Dashboard | `HeroBanner` + `CandidateCard`. Stats row: attendance %, leaves, minus points, Zehnuth points. "Updates" notice list. Quick links grid. Move metric math to `lib/studentMetrics.js`. |
| Attendance | Month calendar heat-grid (green / red / grey). Period-wise breakdown in `ScoreTable`. Filters as pill tabs. |
| Leave | Split: "Apply" card and "My leaves" timeline with `StatusPill`. Docs as `DocCard`s. Split 1051-line file into form, list and hooks. |
| Daily Viva / CEP / Lisan | Shared "programme" layout from sibaq `/result/$pool/programmes/$id`: header, my score, class ranking table. |
| Zehnuth | Points total as big stat; achievements as sticker-style badges; `Leaderboard`. |
| Best Class / Class Reports / Program Reports | Model on sibaq `/result/$pool/dashboard` and `toppers`: team standings, podium top 3, full table. |
| Profile | `CandidateCard` large, details in two-column definition list, change-password card. |
| Controls | Admin page. Keep admin theme (already excluded in `lib/uiTheme.mjs`). Out of scope. |

## 4. Implementation phases

1. **Foundation (1–2 days).** Add `student-theme.css`, fonts, and `components/student-ui/*`. Merge the two `MetricCard`s. Delete `page.old.jsx` after confirming nothing imports it.
2. **Shell (1 day).** Replace Sidebar/Topbar with `PortalShell` in `app/students-portal/layout.jsx`. Add the "More" sheet for the remaining nav items.
3. **Login + Dashboard + Profile (2 days).** Extract data hooks (`useStudent`, `useDashboardData`) and metric helpers out of the pages.
4. **Attendance + Leave (2–3 days).** Calendar grid, leave timeline, split large files.
5. **Programme pages (2 days).** Daily Viva, CEP, Lisan, Zehnuth on the shared programme layout.
6. **Leaderboards (1–2 days).** Best Class, Class Reports, Program Reports.
7. **QA (1 day).** 320px, 390px, 768px, 1280px viewports. Light theme contrast (WCAG AA). Keyboard focus states. Compare API calls before and after: no data or permission change.

## 5. Rules
- Presentation only. No API, model or permission changes.
- Keep existing status colour meanings.
- No Sibaq-owned fonts, logos or images without written approval.
- Each phase ships as its own PR, so it can be reviewed and reverted alone.
