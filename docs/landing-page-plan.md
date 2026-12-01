  # Landing Page + Navbar Plan (sibaq-style theme, original content and graphics)

Date: 2026-11-30

## 0. Ground rules
- Copy the **design theme only**: colour mood, layout rhythm, type style, motion, menu behaviour.
- **Do not copy** any sibaq.in text, logos, stickers, photos, PDFs, fonts files or image assets.
- All copy is ours (Darul Irfan student portal / attendance app).
- All graphics are created by us as inline SVG / React components in this repo. No raster downloads from sibaq.in.
- Fonts: free Google fonts only (`next/font/google`). Azurio and Baby Doll are not used.

## 1. Theme extracted from sibaq.in (what we reuse as *style*)

| Element | Their pattern | Our version |
|---|---|---|
| Sky | Vertical gradient blue → dusk violet → warm rose, orange sun-glow rising from the bottom | Same mood, own values (see tokens) |
| Accents | Warm yellow, red-orange, orange; lime for "active" | Same family, own hex values |
| Display type | Elegant serif headline | `Playfair Display` 700/900 |
| Hand type | Marker / brush font for nav and labels | `Permanent Marker` (nav), `Caveat Brush` (taglines) |
| Hero | Full-screen illustrated scene, everything scaled as one unit with container units | Same technique: `container-type: inline-size`, `--u: calc(100cqw / 830)` |
| Navbar | Only a logo (top-left) + round "orb" menu button (top-right); no link bar | Same layout, own orb graphic |
| Menu | Floating rounded panel (radius 30px) from top-right, blue gradient, big marker-font items numbered `01 02 03`, lime underline grows on hover, items fade in staggered, close button rotates 90° | Same behaviour, own colours and items |
| Loader | Full-screen sky gradient, spaced serif title, thin progress bar | Same pattern, our title |
| Motion | `twinkle`, `sway`, `rise`, `fade-up`, `pop` keyframes | Recreate with our own keyframes; respect `prefers-reduced-motion` |
| Footer | Wave divider, address, social icons | Our wave SVG, our address and links |

## 2. Design tokens (new file `app/landing/landing.css`)
```css
.lp {
  --sky-top: #3f68cf;
  --sky-mid: #5a6fc4;
  --sky-dusk: #8a7aa6;
  --sky-rose: #c48a7e;
  --sun: #f6a623;
  --sun-deep: #ee7a21;
  --accent: #f2b31c;      /* yellow */
  --accent-2: #e5532a;    /* red-orange */
  --lime: #b4e52a;        /* active / highlight */
  --menu-1: #3d66d6;
  --menu-2: #2a4fb2;
  --ink: #26262b;
  --paper: #fbf6ec;
  --u: calc(100cqw / 830); /* scene unit */
}
```
Final hex values get tuned during build. They are deliberately not identical to sibaq.in.

## 3. Graphics to create (all original SVG)

Folder: `components/landing/art/`. Each file is a React component that returns an SVG, so colours come from CSS variables and the art works offline in the PWA.

| # | Component | Description | Animation |
|---|---|---|---|
| 1 | `SkyBackdrop` | Gradient sky with radial sun-glow from the bottom and two soft pink haze patches | none |
| 2 | `Sun` | Large half-sun on the horizon with ray rings | slow `ring-spin` on rays |
| 3 | `Clouds` (3 variants) | Flat stylised clouds, cream with light shadow | `sway` left-right, different speeds |
| 4 | `Stars` / `Sparkles` | 4-point sparkles, small dots | `twinkle` |
| 5 | `CampusSkyline` | Silhouette of our campus: dome, minaret, arches, classroom block, trees | `rise` on load |
| 6 | `StudentsGroup` | 3–4 flat-style students (books, bag, raising hand) in front of the skyline | `rise` with delay |
| 7 | `FloatingIcons` | Calendar with tick, clipboard, star badge, open book, trophy — one per portal feature | `pop` then gentle bob |
| 8 | `HeroTitle` art | Wordmark of our portal name, serif + hand-lettered word with brush underline | `fade-up` |
| 9 | `MenuOrb` | Round glossy orange/yellow orb for the menu button, white burger lines inside | rotate 90° on open |
| 10 | `Wave` | Footer wave divider in `--paper` | none |
| 11 | `FeatureStickers` | Sticker-style badges for the feature section (Attendance, Leave, Zehnuth, Lisan, CEP, Reports) | hover tilt |
| 12 | `LoaderScene` | Mini sky + sun for the splash loader | progress bar glow |
| 13 | `Logo` | Use existing `public/logo.png` / `cirlced-logo.png`; add white variant if needed | — |

Process for each graphic:
1. Sketch the shape list (primitives + paths) in the component.
2. Build at a 830×410 artboard (hero) or 64×64 (icons), so `--u` scaling works.
3. Check at 320px, 390px, 768px, 1280px, 1920px.
4. Keep each SVG under ~15 KB; total hero art under ~80 KB.
5. Add `aria-hidden="true"` to decorative art; real text stays as HTML for SEO and screen readers.

## 4. Landing page structure (`/`)

Content is our own. Proposed sections:

1. **Loader** (`LoaderScene`): portal name in spaced serif + progress bar. Hide on hydration; skip if `sessionStorage` says already seen.
2. **Hero** (100svh, illustrated scene):
   - Layers back to front: `SkyBackdrop` → `Sun` → `Stars` → `Clouds` → `CampusSkyline` → `StudentsGroup` → `FloatingIcons`.
   - Centre text: portal name (e.g. "DARUL IRFAN STUDENT PORTAL"), our tagline (to be written by us), two buttons: **Student Login** (`/students-login`) and **Teacher Login** (`/login`).
3. **Stats strip**: our real numbers (students, classes, teachers, programmes), counted up on scroll. Pulled from existing APIs or a static config.
4. **Feature stickers**: 6 cards using `FeatureStickers` — Attendance, Leave, Zehnuth, Lisan, CEP, Reports — each one line of our own description, links into the portal.
5. **Announcements**: latest notices (off-days, leave dates) from existing `/api/off-days` / settings, card style with date chip.
6. **Footer**: `Wave`, logo, institution address, contact, social links, copyright line with our name.

## 5. Navbar (`components/landing/SiteNav.jsx`)

Layout:
- Fixed, transparent over the hero. Left: logo. Right: `MenuOrb` button (46–58px, `clamp`).
- No horizontal link bar on any screen size (same as the reference).

Menu panel (`components/landing/SiteMenu.jsx`):
- Full-screen overlay `rgba(18,34,96,.7)`; panel floats top-right, `border-radius: 30px`, min-width `min(300px, 100vw - 24px)`, gradient `--menu-1` → `--menu-2`.
- Items in `Permanent Marker`, `clamp(30px, 3vw, 40px)`, white, each prefixed by a CSS counter `01`, `02`… in lime.
- Hover / focus: shift 8px right, lime underline grows from 0 to 100%. Active route: lime text.
- Open: panel scales from top-right corner, items fade in with 70ms stagger (`--i` per item).
- Items (ours): Home, Student Portal, Teacher Login, Attendance, Leave, Zehnuth, Announcements, Contact.
- Accessibility: `button aria-expanded aria-controls`, focus trap inside panel, `Esc` closes, focus returns to orb, body scroll locked while open, `prefers-reduced-motion` disables stagger and rotation.

## 6. Routing change (decision needed)

`app/page.jsx` currently renders the teacher class list (`AllClass`). Options:
- **A (recommended):** landing page at `/`; move teacher home to `/classes`; update redirects, `SlidingDock`, `lib/uiTheme.mjs`, `public/manifest.json` `start_url`.
- **B:** landing page at `/welcome`; `/` unchanged.
- **C:** `/` shows landing when logged out, teacher home when logged in.

## 7. Files

```
app/page.jsx                         -> landing (option A)
app/classes/page.jsx                 -> old AllClass home (option A)
app/landing/landing.css              -> tokens, keyframes, scene scaling
components/landing/SiteNav.jsx
components/landing/SiteMenu.jsx
components/landing/Hero.jsx
components/landing/StatsStrip.jsx
components/landing/FeatureGrid.jsx
components/landing/Announcements.jsx
components/landing/SiteFooter.jsx
components/landing/Loader.jsx
components/landing/art/*.jsx         -> 13 SVG components from section 3
```

## 8. Phases

1. **Tokens + fonts + navbar/menu** (1 day). Ship menu first, test keyboard and mobile.
2. **Hero graphics** (2–3 days). Sky, sun, clouds, stars, skyline, students, floating icons. Scene scaling.
3. **Hero content + loader** (0.5 day).
4. **Stats, features, announcements, footer** (1–1.5 days), with feature stickers and wave.
5. **Routing switch** per section 6 (0.5 day).
6. **QA** (1 day): 320–1920px, Lighthouse (LCP < 2.5s, CLS < 0.1), reduced motion, contrast AA for text on sky, PWA offline page still works.

## 9. Open questions for the user
1. Routing option A, B or C?
2. Portal name and tagline to show in the hero.
3. Real stats to show (or hide the strip).
4. Campus details for the skyline (dome? minaret? main building shape?) — a photo reference helps.
5. Social links and contact details for the footer.
